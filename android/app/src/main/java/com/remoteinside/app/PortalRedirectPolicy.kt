package com.remoteinside.app

import java.net.URI
import java.net.URL
import java.util.Locale

data class RedirectDecision(
    val allowed: Boolean,
    val resolvedUrl: String = "",
    val nextMethod: String = "GET",
    val keepBody: Boolean = false,
    val crossOrigin: Boolean = false,
    val errorCode: String = ""
)

object PortalRedirectPolicy {
    val REDIRECT_STATUS_CODES: Set<Int> = setOf(301, 302, 303, 307, 308)

    private val SENSITIVE_HEADER_NAMES: Set<String> = setOf(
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
    )

    private val ALWAYS_SKIPPED_HEADER_NAMES: Set<String> = setOf(
        "cookie",
        "cookie2",
        "content-length",
        "host"
    )

    private val EXPLICIT_AUTH_HOSTS: Set<String> = setOf(
        "iam.fpt.net",
        "login.microsoftonline.com",
        "login.microsoft.com",
        "login.live.com",
        "sts.windows.net"
    )

    private val IPV4_LITERAL_RE = Regex("""^\d{1,3}(?:\.\d{1,3}){3}$""")
    private val HEX_OR_DEC_IP_RE = Regex("""^(?:0x[0-9a-f]+|\d+)$""")

    fun normalizeHost(rawHost: String?): String {
        return rawHost
            ?.trim()
            ?.trimEnd('.')
            ?.lowercase(Locale.US)
            .orEmpty()
    }

    private fun isDisallowedIpOrInternalHost(host: String): Boolean {
        if (host.isEmpty()) return true
        if (!host.contains('.')) return true
        if (host.endsWith(".local") || host.endsWith(".internal") || host.endsWith(".localhost")) {
            return true
        }
        if (host.startsWith("[") || host.contains(':')) return true
        if (IPV4_LITERAL_RE.matches(host) || HEX_OR_DEC_IP_RE.matches(host)) return true
        return false
    }

    fun isFirstPartyPortalHost(rawHost: String?, allowLoopbackForTest: Boolean = false): Boolean {
        val host = normalizeHost(rawHost)
        if (host.isEmpty()) return false
        if (allowLoopbackForTest && (host == "127.0.0.1" || host == "localhost" || host == "::1")) {
            return true
        }
        if (isDisallowedIpOrInternalHost(host)) return false
        return host == "fpt.net" ||
            host.endsWith(".fpt.net") ||
            host == "fcam.vn" ||
            host.endsWith(".fcam.vn")
    }

    fun isAllowedRedirectHost(rawHost: String?, allowLoopbackForTest: Boolean = false): Boolean {
        val host = normalizeHost(rawHost)
        if (isFirstPartyPortalHost(host, allowLoopbackForTest)) return true
        if (host.isEmpty() || isDisallowedIpOrInternalHost(host)) return false
        return EXPLICIT_AUTH_HOSTS.contains(host) ||
            host.endsWith(".iam.fpt.net") ||
            host.endsWith(".microsoftonline.com")
    }

    private fun effectivePort(uri: URI): Int {
        if (uri.port > 0) return uri.port
        return when (uri.scheme?.lowercase(Locale.US)) {
            "https" -> 443
            "http" -> 80
            else -> -1
        }
    }

    fun isSameOrigin(fromUrl: String, toUrl: String): Boolean {
        val a = runCatching { URI(fromUrl) }.getOrNull() ?: return false
        val b = runCatching { URI(toUrl) }.getOrNull() ?: return false
        val schemeA = a.scheme?.lowercase(Locale.US).orEmpty()
        val schemeB = b.scheme?.lowercase(Locale.US).orEmpty()
        val hostA = normalizeHost(a.host)
        val hostB = normalizeHost(b.host)
        return schemeA.isNotEmpty() &&
            schemeA == schemeB &&
            hostA.isNotEmpty() &&
            hostA == hostB &&
            effectivePort(a) == effectivePort(b)
    }

    fun isSensitiveHeaderName(name: String?): Boolean {
        val key = name?.trim()?.lowercase(Locale.US).orEmpty()
        return SENSITIVE_HEADER_NAMES.contains(key)
    }

    fun filterRequestHeaders(
        rawHeaders: Map<String, String>,
        crossOrigin: Boolean
    ): Map<String, String> {
        val out = LinkedHashMap<String, String>()
        for ((k, v) in rawHeaders) {
            val lower = k.trim().lowercase(Locale.US)
            if (lower.isEmpty() || ALWAYS_SKIPPED_HEADER_NAMES.contains(lower)) {
                continue
            }
            if (crossOrigin && SENSITIVE_HEADER_NAMES.contains(lower)) {
                continue
            }
            out[k] = v
        }
        return out
    }

    fun evaluateRedirect(
        currentUrl: String,
        locationHeader: String?,
        statusCode: Int,
        currentMethod: String,
        hasBody: Boolean,
        allowLoopbackForTest: Boolean = false
    ): RedirectDecision {
        val loc = locationHeader?.trim().orEmpty()
        if (loc.isEmpty()) {
            return RedirectDecision(allowed = false, errorCode = "INVALID_REDIRECT_LOCATION")
        }

        val resolved = runCatching { URL(URL(currentUrl), loc).toURI().normalize() }.getOrNull()
            ?: return RedirectDecision(allowed = false, errorCode = "INVALID_REDIRECT_LOCATION")

        val scheme = resolved.scheme?.lowercase(Locale.US).orEmpty()
        if (scheme != "http" && scheme != "https") {
            return RedirectDecision(allowed = false, errorCode = "UNSUPPORTED_REDIRECT_SCHEME")
        }

        if (!resolved.rawUserInfo.isNullOrEmpty()) {
            return RedirectDecision(allowed = false, errorCode = "REDIRECT_USERINFO_BLOCKED")
        }

        val resolvedHost = normalizeHost(resolved.host)
        if (!isAllowedRedirectHost(resolvedHost, allowLoopbackForTest)) {
            return RedirectDecision(allowed = false, errorCode = "REDIRECT_HOST_BLOCKED")
        }

        val resolvedUrlStr = resolved.toString()
        val crossOrigin = !isSameOrigin(currentUrl, resolvedUrlStr)
        val upperMethod = currentMethod.trim().uppercase(Locale.US).ifEmpty { "GET" }

        if ((statusCode == 307 || statusCode == 308) && crossOrigin &&
            hasBody && (upperMethod == "POST" || upperMethod == "PUT" || upperMethod == "PATCH")
        ) {
            return RedirectDecision(
                allowed = false,
                resolvedUrl = resolvedUrlStr,
                crossOrigin = true,
                errorCode = "CROSS_ORIGIN_REDIRECT_BODY_BLOCKED"
            )
        }

        val downgradeToGet = (statusCode == 301 || statusCode == 302 || statusCode == 303) &&
            upperMethod != "GET" &&
            upperMethod != "HEAD"

        return RedirectDecision(
            allowed = true,
            resolvedUrl = resolvedUrlStr,
            nextMethod = if (downgradeToGet) "GET" else upperMethod,
            keepBody = !downgradeToGet && !crossOrigin,
            crossOrigin = crossOrigin,
            errorCode = ""
        )
    }
}
