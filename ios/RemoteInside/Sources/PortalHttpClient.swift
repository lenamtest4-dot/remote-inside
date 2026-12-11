import Foundation
import WebKit

private final class NoRedirectDelegate: NSObject, URLSessionTaskDelegate {
    func urlSession(
        _ session: URLSession,
        task: URLSessionTask,
        willPerformHTTPRedirection response: HTTPURLResponse,
        newRequest request: URLRequest,
        completionHandler: @escaping (URLRequest?) -> Void
    ) {
        completionHandler(nil)
    }
}

final class PortalHttpClient {
    private static let maxRedirects = 10
    private static let maxResponseBytes = 8 * 1024 * 1024
    private static let redirectStatusCodes: Set<Int> = [301, 302, 303, 307, 308]
    private static let charsetRegex = try! NSRegularExpression(
        pattern: "charset\\s*=\\s*[\"']?([A-Za-z0-9._-]+)",
        options: [.caseInsensitive]
    )

    private let redirectDelegate = NoRedirectDelegate()
    private let session: URLSession
    private let allowLoopbackForTest: Bool
    private let cookieFetcher: (() async -> [HTTPCookie])?
    private let cookiePersister: (([HTTPCookie]) async -> Void)?

    init(
        sessionConfiguration: URLSessionConfiguration? = nil,
        allowLoopbackForTest: Bool = false,
        cookieFetcher: (() async -> [HTTPCookie])? = nil,
        cookiePersister: (([HTTPCookie]) async -> Void)? = nil
    ) {
        let config = sessionConfiguration ?? {
            let ephemeral = URLSessionConfiguration.ephemeral
            ephemeral.httpCookieStorage = nil
            ephemeral.httpShouldSetCookies = false
            ephemeral.requestCachePolicy = .reloadIgnoringLocalCacheData
            ephemeral.urlCache = nil
            return ephemeral
        }()
        self.allowLoopbackForTest = allowLoopbackForTest
        self.cookieFetcher = cookieFetcher
        self.cookiePersister = cookiePersister
        session = URLSession(configuration: config, delegate: redirectDelegate, delegateQueue: nil)
    }

    deinit {
        session.invalidateAndCancel()
    }

    func executeHttpRequest(
        payload: [String: Any],
        userAgent: String
    ) async -> [String: Any] {
        let initialUrl = (payload["url"] as? String) ?? ""
        var currentUrl = initialUrl
        let rawMethod = ((payload["method"] as? String) ?? "GET")
            .trimmingCharacters(in: .whitespacesAndNewlines)
            .uppercased()
        var currentMethod = rawMethod.isEmpty ? "GET" : rawMethod
        var currentBody: String? = (payload["data"] as? String)
        let rawTimeout = (payload["timeout"] as? NSNumber)?.intValue ?? 15000
        let timeoutMs = min(60000, max(1000, rawTimeout))
        let headerDict = (payload["headers"] as? [String: Any]) ?? [:]
        let useRadiusBearer = (payload["useRadiusBearer"] as? Bool) ?? false

        guard let initialUri = URL(string: initialUrl),
              let initialScheme = initialUri.scheme?.lowercased(),
              initialScheme == "http" || initialScheme == "https",
              PortalPolicy.isAllowedPortalHost(initialUri.host, allowLoopbackForTest: allowLoopbackForTest)
        else {
            return [
                "ok": false,
                "status": 0,
                "finalUrl": initialUrl,
                "responseText": "",
                "responseHeaders": "",
                "error": "INVALID_OR_DISALLOWED_URL"
            ]
        }

        var workingCookies = await fetchAllCookies()
        var crossedOrigin = false

        do {
            var hop = 0
            while hop <= Self.maxRedirects {
                guard let hopUrl = URL(string: currentUrl),
                      let hopScheme = hopUrl.scheme?.lowercased(),
                      hopScheme == "http" || hopScheme == "https",
                      PortalPolicy.isAllowedRedirectHost(hopUrl.host, allowLoopbackForTest: allowLoopbackForTest)
                else {
                    return [
                        "ok": false,
                        "status": 0,
                        "finalUrl": currentUrl,
                        "responseText": "",
                        "responseHeaders": "",
                        "error": "REDIRECT_HOST_BLOCKED"
                    ]
                }

                var req = URLRequest(
                    url: hopUrl,
                    cachePolicy: .reloadIgnoringLocalCacheData,
                    timeoutInterval: TimeInterval(timeoutMs) / 1000.0
                )
                req.httpMethod = currentMethod
                req.httpShouldHandleCookies = false

                let safeHeaders = PortalPolicy.filterRequestHeaders(headerDict, crossOrigin: crossedOrigin)
                var hasUserAgent = false
                for (key, valStr) in safeHeaders {
                    if key.lowercased() == "user-agent" {
                        hasUserAgent = true
                    }
                    req.setValue(valStr, forHTTPHeaderField: key)
                }

                if !hasUserAgent && !userAgent.isEmpty {
                    req.setValue(userAgent, forHTTPHeaderField: "User-Agent")
                }

                let cookieHeader = PortalPolicy.cookieHeader(for: hopUrl, from: workingCookies)
                if !cookieHeader.isEmpty {
                    req.setValue(cookieHeader, forHTTPHeaderField: "Cookie")
                }

                if !crossedOrigin,
                   useRadiusBearer,
                   let hostLower = hopUrl.host?.lowercased(),
                   hostLower == "radius-apigateway.fpt.net"
                {
                    let radiusToken = PortalPolicy.extractRadiusAccessToken(from: workingCookies)
                    if radiusToken.isEmpty {
                        return [
                            "ok": false,
                            "status": 401,
                            "finalUrl": currentUrl,
                            "responseText": "",
                            "responseHeaders": "",
                            "error": "RADIUS_TOKEN_MISSING"
                        ]
                    }
                    req.setValue("Bearer \(radiusToken)", forHTTPHeaderField: "Authorization")
                }

                let sendsBody = currentMethod == "POST" ||
                    currentMethod == "PUT" ||
                    currentMethod == "PATCH"
                if sendsBody, let bodyText = currentBody {
                    req.httpBody = bodyText.data(using: .utf8) ?? Data()
                } else if sendsBody {
                    req.httpBody = Data()
                }

                let (data, httpRes) = try await performSingleRequest(req)
                let statusCode = httpRes.statusCode

                var stringHeaders: [String: String] = [:]
                var rawHeadersBuilder = ""
                for (k, v) in httpRes.allHeaderFields {
                    let kStr = String(describing: k)
                    let vStr = String(describing: v)
                    stringHeaders[kStr] = vStr
                    rawHeadersBuilder += "\(kStr): \(vStr)\r\n"
                }

                let newCookies = HTTPCookie.cookies(withResponseHeaderFields: stringHeaders, for: hopUrl)
                if !newCookies.isEmpty {
                    mergeCookies(newCookies, into: &workingCookies)
                    await persistCookies(newCookies)
                }

                if Self.redirectStatusCodes.contains(statusCode),
                   let location = httpRes.value(forHTTPHeaderField: "Location")?
                       .trimmingCharacters(in: .whitespacesAndNewlines),
                   !location.isEmpty,
                   hop < Self.maxRedirects
                {
                    let decision = PortalPolicy.evaluateRedirect(
                        currentUrl: hopUrl,
                        locationHeader: location,
                        statusCode: statusCode,
                        currentMethod: currentMethod,
                        hasBody: !(currentBody ?? "").isEmpty,
                        allowLoopbackForTest: allowLoopbackForTest
                    )
                    if !decision.allowed {
                        return [
                            "ok": false,
                            "status": 0,
                            "finalUrl": decision.resolvedUrl.isEmpty ? currentUrl : decision.resolvedUrl,
                            "responseText": "",
                            "responseHeaders": "",
                            "error": decision.errorCode.isEmpty ? "REDIRECT_BLOCKED" : decision.errorCode
                        ]
                    }
                    if decision.crossOrigin {
                        crossedOrigin = true
                    }
                    currentUrl = decision.resolvedUrl
                    currentMethod = decision.nextMethod
                    if !decision.keepBody {
                        currentBody = nil
                    }
                    hop += 1
                    continue
                }

                let cappedData = data.count > Self.maxResponseBytes
                    ? data.prefix(Self.maxResponseBytes)
                    : Data(data)
                let contentType = httpRes.value(forHTTPHeaderField: "Content-Type")
                let bodyText = decodeBody(Data(cappedData), contentType: contentType)

                return [
                    "ok": (200...399).contains(statusCode),
                    "status": statusCode,
                    "finalUrl": httpRes.url?.absoluteString ?? currentUrl,
                    "responseText": bodyText,
                    "responseHeaders": rawHeadersBuilder
                ]
            }

            return [
                "ok": false,
                "status": 0,
                "finalUrl": currentUrl,
                "responseText": "",
                "responseHeaders": "",
                "error": "TOO_MANY_REDIRECTS"
            ]
        } catch let urlErr as URLError where urlErr.code == .timedOut {
            return [
                "ok": false,
                "status": 0,
                "finalUrl": currentUrl,
                "responseText": "",
                "responseHeaders": "",
                "error": "TIMEOUT"
            ]
        } catch {
            return [
                "ok": false,
                "status": 0,
                "finalUrl": currentUrl,
                "responseText": "",
                "responseHeaders": "",
                "error": "NETWORK_ERROR"
            ]
        }
    }

    private func performSingleRequest(_ request: URLRequest) async throws -> (Data, HTTPURLResponse) {
        try await withCheckedThrowingContinuation { continuation in
            let task = session.dataTask(with: request) { data, response, error in
                if let error = error {
                    continuation.resume(throwing: error)
                    return
                }
                guard let httpResponse = response as? HTTPURLResponse else {
                    continuation.resume(throwing: URLError(.badServerResponse))
                    return
                }
                continuation.resume(returning: (data ?? Data(), httpResponse))
            }
            task.resume()
        }
    }

    private func fetchAllCookies() async -> [HTTPCookie] {
        if let cookieFetcher = cookieFetcher {
            return await cookieFetcher()
        }
        return await fetchCookiesFromWebKit()
    }

    @MainActor
    private func fetchCookiesFromWebKit() async -> [HTTPCookie] {
        let cookieStore = WKWebsiteDataStore.default().httpCookieStore
        return await withCheckedContinuation { continuation in
            cookieStore.getAllCookies { cookies in
                continuation.resume(returning: cookies)
            }
        }
    }

    private func persistCookies(_ cookies: [HTTPCookie]) async {
        if let cookiePersister = cookiePersister {
            await cookiePersister(cookies)
            return
        }
        await persistCookiesToWebKit(cookies)
    }

    @MainActor
    private func persistCookiesToWebKit(_ cookies: [HTTPCookie]) async {
        let cookieStore = WKWebsiteDataStore.default().httpCookieStore
        for cookie in cookies {
            await withCheckedContinuation { continuation in
                cookieStore.setCookie(cookie) {
                    continuation.resume()
                }
            }
        }
    }

    private func mergeCookies(_ newCookies: [HTTPCookie], into existing: inout [HTTPCookie]) {
        for incoming in newCookies {
            existing.removeAll { cur in
                cur.name == incoming.name &&
                    cur.domain.lowercased() == incoming.domain.lowercased() &&
                    cur.path == incoming.path
            }
            existing.append(incoming)
        }
    }

    private func decodeBody(_ data: Data, contentType: String?) -> String {
        guard !data.isEmpty else { return "" }
        if let contentType = contentType, !contentType.isEmpty {
            let range = NSRange(contentType.startIndex..<contentType.endIndex, in: contentType)
            if let match = Self.charsetRegex.firstMatch(in: contentType, options: [], range: range),
               match.numberOfRanges > 1,
               let csRange = Range(match.range(at: 1), in: contentType)
            {
                let ianaName = String(contentType[csRange]) as CFString
                let cfEnc = CFStringConvertIANACharSetNameToEncoding(ianaName)
                if cfEnc != kCFStringEncodingInvalidId {
                    let nsEnc = CFStringConvertEncodingToNSStringEncoding(cfEnc)
                    let strEnc = String.Encoding(rawValue: nsEnc)
                    if let decoded = String(data: data, encoding: strEnc) {
                        return decoded
                    }
                }
            }
        }
        return String(data: data, encoding: .utf8)
            ?? String(data: data, encoding: .isoLatin1)
            ?? ""
    }
}
