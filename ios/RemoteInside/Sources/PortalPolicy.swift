import Foundation

enum PortalPolicy {
    private static let authHostPrefixRegex = try! NSRegularExpression(
        pattern: "^(iam|sso|login|auth|signin|oauth|cas|sts)[.-]",
        options: [.caseInsensitive]
    )
    private static let loginPathRegex = try! NSRegularExpression(
        pattern: "/(loginpage\\.aspx|account/login|auth/login|login(?:/|$))",
        options: [.caseInsensitive]
    )
    private static let loginTitleRegex = try! NSRegularExpression(
        pattern: "\\b(iam|sign\\s*in|đăng\\s*nhập|login)\\b",
        options: [.caseInsensitive, .useUnicodeWordBoundaries]
    )
    private static let explicitAuthHosts: Set<String> = [
        "iam.fpt.net",
        "login.microsoftonline.com",
        "login.microsoft.com",
        "login.live.com",
        "sts.windows.net"
    ]
    private static let sensitiveHeaderNames: Set<String> = [
        "authorization",
        "proxy-authorization",
        "cookie",
        "cookie2",
        "x-resource-grant",
        "x-csrf-token",
        "x-xsrf-token",
        "x-auth-token",
        "x-api-key",
        "api-key",
        "x-amz-security-token",
        "x-session-token"
    ]
    private static let alwaysSkippedHeaderNames: Set<String> = [
        "cookie",
        "cookie2",
        "content-length",
        "host"
    ]
    private static let ipv4Regex = try! NSRegularExpression(
        pattern: "^\\d{1,3}(?:\\.\\d{1,3}){3}$",
        options: []
    )

    struct RedirectDecision {
        let allowed: Bool
        let resolvedUrl: String
        let nextMethod: String
        let keepBody: Bool
        let crossOrigin: Bool
        let errorCode: String
    }

    static func normalizeHost(_ rawHost: String?) -> String {
        var host = (rawHost ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        while host.hasSuffix(".") {
            host.removeLast()
        }
        return host.lowercased()
    }

    private static func isDisallowedIpOrInternalHost(_ host: String) -> Bool {
        guard !host.isEmpty else { return true }
        guard host.contains(".") else { return true }
        if host.hasSuffix(".local") || host.hasSuffix(".internal") || host.hasSuffix(".localhost") {
            return true
        }
        if host.hasPrefix("[") || host.contains(":") { return true }
        let range = NSRange(host.startIndex..<host.endIndex, in: host)
        if ipv4Regex.firstMatch(in: host, options: [], range: range) != nil {
            return true
        }
        return false
    }

    static func isAllowedPortalHost(_ rawHost: String?, allowLoopbackForTest: Bool = false) -> Bool {
        let host = normalizeHost(rawHost)
        guard !host.isEmpty else { return false }
        if allowLoopbackForTest && (host == "127.0.0.1" || host == "localhost" || host == "::1") {
            return true
        }
        guard !isDisallowedIpOrInternalHost(host) else { return false }
        return host == "fpt.net" ||
            host.hasSuffix(".fpt.net") ||
            host == "fcam.vn" ||
            host.hasSuffix(".fcam.vn")
    }

    static func isAllowedRedirectHost(_ rawHost: String?, allowLoopbackForTest: Bool = false) -> Bool {
        let host = normalizeHost(rawHost)
        if isAllowedPortalHost(host, allowLoopbackForTest: allowLoopbackForTest) {
            return true
        }
        guard !host.isEmpty, !isDisallowedIpOrInternalHost(host) else { return false }
        return explicitAuthHosts.contains(host) ||
            host.hasSuffix(".iam.fpt.net") ||
            host.hasSuffix(".microsoftonline.com")
    }

    private static func effectivePort(for url: URL) -> Int {
        if let port = url.port { return port }
        switch url.scheme?.lowercased() {
        case "https": return 443
        case "http": return 80
        default: return -1
        }
    }

    static func isSameOrigin(from fromUrl: URL, to toUrl: URL) -> Bool {
        let schemeA = (fromUrl.scheme ?? "").lowercased()
        let schemeB = (toUrl.scheme ?? "").lowercased()
        let hostA = normalizeHost(fromUrl.host)
        let hostB = normalizeHost(toUrl.host)
        return !schemeA.isEmpty &&
            schemeA == schemeB &&
            !hostA.isEmpty &&
            hostA == hostB &&
            effectivePort(for: fromUrl) == effectivePort(for: toUrl)
    }

    static func filterRequestHeaders(_ rawHeaders: [String: Any], crossOrigin: Bool) -> [String: String] {
        var out: [String: String] = [:]
        for (k, rawVal) in rawHeaders {
            let lower = k.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
            if lower.isEmpty || alwaysSkippedHeaderNames.contains(lower) {
                continue
            }
            if crossOrigin && sensitiveHeaderNames.contains(lower) {
                continue
            }
            out[k] = String(describing: rawVal)
        }
        return out
    }

    static func evaluateRedirect(
        currentUrl: URL,
        locationHeader: String?,
        statusCode: Int,
        currentMethod: String,
        hasBody: Bool,
        allowLoopbackForTest: Bool = false
    ) -> RedirectDecision {
        let loc = (locationHeader ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        guard !loc.isEmpty,
              let resolved = URL(string: loc, relativeTo: currentUrl)?.absoluteURL
        else {
            return RedirectDecision(
                allowed: false,
                resolvedUrl: "",
                nextMethod: "GET",
                keepBody: false,
                crossOrigin: false,
                errorCode: "INVALID_REDIRECT_LOCATION"
            )
        }

        let scheme = (resolved.scheme ?? "").lowercased()
        guard scheme == "http" || scheme == "https" else {
            return RedirectDecision(
                allowed: false,
                resolvedUrl: "",
                nextMethod: "GET",
                keepBody: false,
                crossOrigin: false,
                errorCode: "UNSUPPORTED_REDIRECT_SCHEME"
            )
        }

        if let user = resolved.user, !user.isEmpty {
            return RedirectDecision(
                allowed: false,
                resolvedUrl: "",
                nextMethod: "GET",
                keepBody: false,
                crossOrigin: false,
                errorCode: "REDIRECT_USERINFO_BLOCKED"
            )
        }

        let resolvedHost = normalizeHost(resolved.host)
        guard isAllowedRedirectHost(resolvedHost, allowLoopbackForTest: allowLoopbackForTest) else {
            return RedirectDecision(
                allowed: false,
                resolvedUrl: resolved.absoluteString,
                nextMethod: "GET",
                keepBody: false,
                crossOrigin: true,
                errorCode: "REDIRECT_HOST_BLOCKED"
            )
        }

        let crossOrigin = !isSameOrigin(from: currentUrl, to: resolved)
        let trimmedMethod = currentMethod.trimmingCharacters(in: .whitespacesAndNewlines).uppercased()
        let upperMethod = trimmedMethod.isEmpty ? "GET" : trimmedMethod

        if (statusCode == 307 || statusCode == 308) && crossOrigin &&
            hasBody && (upperMethod == "POST" || upperMethod == "PUT" || upperMethod == "PATCH")
        {
            return RedirectDecision(
                allowed: false,
                resolvedUrl: resolved.absoluteString,
                nextMethod: upperMethod,
                keepBody: false,
                crossOrigin: true,
                errorCode: "CROSS_ORIGIN_REDIRECT_BODY_BLOCKED"
            )
        }

        let downgradeToGet = (statusCode == 301 || statusCode == 302 || statusCode == 303) &&
            upperMethod != "GET" &&
            upperMethod != "HEAD"

        return RedirectDecision(
            allowed: true,
            resolvedUrl: resolved.absoluteString,
            nextMethod: downgradeToGet ? "GET" : upperMethod,
            keepBody: !downgradeToGet && !crossOrigin,
            crossOrigin: crossOrigin,
            errorCode: ""
        )
    }

    static func isAuthHost(_ rawHost: String?) -> Bool {
        let host = (rawHost ?? "")
            .trimmingCharacters(in: .whitespacesAndNewlines)
            .lowercased()
        guard !host.isEmpty else { return false }
        if explicitAuthHosts.contains(host) ||
            host.hasSuffix(".iam.fpt.net") ||
            host.hasSuffix(".microsoftonline.com")
        {
            return true
        }
        let range = NSRange(host.startIndex..<host.endIndex, in: host)
        return authHostPrefixRegex.firstMatch(in: host, options: [], range: range) != nil
    }

    static func isLoginPath(_ rawPath: String?) -> Bool {
        let path = rawPath ?? ""
        guard !path.isEmpty else { return false }
        let range = NSRange(path.startIndex..<path.endIndex, in: path)
        return loginPathRegex.firstMatch(in: path, options: [], range: range) != nil
    }

    static func isAuthUrl(_ rawUrl: String?) -> Bool {
        guard let rawUrl = rawUrl?.trimmingCharacters(in: .whitespacesAndNewlines),
              !rawUrl.isEmpty,
              let url = URL(string: rawUrl)
        else {
            return false
        }
        return isAuthHost(url.host) || isLoginPath(url.path)
    }

    static func isTargetPortalUrl(_ rawUrl: String?, targetHost: String) -> Bool {
        let expected = targetHost.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard let rawUrl = rawUrl?.trimmingCharacters(in: .whitespacesAndNewlines),
              !rawUrl.isEmpty,
              !expected.isEmpty,
              let url = URL(string: rawUrl),
              let host = url.host?.trimmingCharacters(in: .whitespacesAndNewlines).lowercased(),
              !host.isEmpty
        else {
            return false
        }
        let hostMatches = host == expected || host.hasSuffix("." + expected)
        return hostMatches && !isAuthHost(host) && !isLoginPath(url.path)
    }

    static func matchesLoginTitle(_ title: String) -> Bool {
        guard !title.isEmpty else { return false }
        let range = NSRange(title.startIndex..<title.endIndex, in: title)
        return loginTitleRegex.firstMatch(in: title, options: [], range: range) != nil
    }

    static func extractRadiusAccessToken(from cookies: [HTTPCookie]) -> String {
        let now = Date()
        for cookie in cookies where cookie.name == "accesstoken_iam_radius" {
            if let expires = cookie.expiresDate, expires <= now {
                continue
            }
            let dom = cookie.domain.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
            let domOk = dom == "radius-portal.fpt.net" ||
                dom == ".radius-portal.fpt.net" ||
                dom == ".fpt.net" ||
                dom == "fpt.net"
            guard domOk else { continue }
            let raw = cookie.value
                .trimmingCharacters(in: .whitespacesAndNewlines)
                .trimmingCharacters(in: CharacterSet(charactersIn: "\""))
            guard !raw.isEmpty else { continue }
            return (raw.removingPercentEncoding ?? raw)
                .trimmingCharacters(in: .whitespacesAndNewlines)
        }
        return ""
    }

    static func cookieHeader(for url: URL, from cookies: [HTTPCookie]) -> String {
        let host = (url.host ?? "").trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !host.isEmpty else { return "" }
        let path = url.path.isEmpty ? "/" : url.path
        let isHttps = url.scheme?.lowercased() == "https"
        let now = Date()

        let matched = cookies.filter { cookie in
            if let expires = cookie.expiresDate, expires <= now {
                return false
            }
            if cookie.isSecure && !isHttps {
                return false
            }
            let dom = cookie.domain.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
            guard !dom.isEmpty else { return false }
            let domainMatches: Bool
            if dom.hasPrefix(".") {
                let bare = String(dom.dropFirst())
                domainMatches = (host == bare || host.hasSuffix(dom))
            } else {
                domainMatches = (host == dom)
            }
            guard domainMatches else { return false }

            let cPath = cookie.path.isEmpty ? "/" : cookie.path
            if cPath != "/" {
                let normalizedPrefix = cPath.hasSuffix("/") ? cPath : cPath + "/"
                guard path == cPath || path.hasPrefix(normalizedPrefix) else {
                    return false
                }
            }
            return true
        }.sorted { lhs, rhs in
            lhs.path.count > rhs.path.count
        }

        return matched
            .map { "\($0.name)=\($0.value)" }
            .joined(separator: "; ")
    }

    static func jsQuote(_ value: String) -> String {
        guard let data = try? JSONSerialization.data(withJSONObject: [value], options: []),
              let raw = String(data: data, encoding: .utf8),
              raw.count >= 2
        else {
            return "\"\""
        }
        var inner = String(raw.dropFirst().dropLast())
        inner = inner
            .replacingOccurrences(of: "\u{2028}", with: "\\u2028")
            .replacingOccurrences(of: "\u{2029}", with: "\\u2029")
        return inner
    }
}
