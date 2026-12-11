package com.remoteinside.app

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.BufferedReader
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.InetAddress
import java.net.ServerSocket
import java.net.URL
import java.util.Locale
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import kotlin.concurrent.thread

class PortalRedirectPolicyTest {

    private fun startSingleShotHttpServer(
        buildResponse: (method: String, headers: Map<String, String>) -> String
    ): ServerSocket {
        val server = ServerSocket(0, 4, InetAddress.getByName("127.0.0.1"))
        thread(isDaemon = true) {
            try {
                server.accept().use { socket ->
                    socket.soTimeout = 5000
                    val reader = BufferedReader(InputStreamReader(socket.getInputStream(), Charsets.UTF_8))
                    val requestLine = reader.readLine().orEmpty()
                    val method = requestLine.substringBefore(' ', "").trim()
                    val headers = LinkedHashMap<String, String>()
                    while (true) {
                        val line = reader.readLine() ?: break
                        if (line.isEmpty()) break
                        val colonIdx = line.indexOf(':')
                        if (colonIdx > 0) {
                            val name = line.substring(0, colonIdx).trim().lowercase(Locale.US)
                            val value = line.substring(colonIdx + 1).trim()
                            headers[name] = value
                        }
                    }
                    val rawResponse = buildResponse(method, headers)
                    socket.getOutputStream().apply {
                        write(rawResponse.toByteArray(Charsets.UTF_8))
                        flush()
                    }
                }
            } catch (_: Exception) {
                // Socket closed during teardown.
            }
        }
        return server
    }

    @Test
    fun allowedHostsOnlyMatchFirstPartyAndExplicitIdpDomains() {
        assertTrue(PortalRedirectPolicy.isFirstPartyPortalHost("inside.fpt.net"))
        assertTrue(PortalRedirectPolicy.isFirstPartyPortalHost("fox-erp.fpt.net"))
        assertTrue(PortalRedirectPolicy.isFirstPartyPortalHost("portal.fcam.vn"))
        assertTrue(PortalRedirectPolicy.isAllowedRedirectHost("iam.fpt.net"))
        assertTrue(PortalRedirectPolicy.isAllowedRedirectHost("login.microsoftonline.com"))

        assertFalse(PortalRedirectPolicy.isAllowedRedirectHost("evil.example"))
        assertFalse(PortalRedirectPolicy.isAllowedRedirectHost("fpt.net.evil.com"))
        assertFalse(PortalRedirectPolicy.isAllowedRedirectHost("evilfpt.net"))
        assertFalse(PortalRedirectPolicy.isAllowedRedirectHost("169.254.169.254"))
        assertFalse(PortalRedirectPolicy.isAllowedRedirectHost("127.0.0.1"))
        assertFalse(PortalRedirectPolicy.isAllowedRedirectHost("localhost"))
    }

    @Test
    fun blocksDisallowedHostAndUnsupportedSchemeOnRedirect() {
        val evilRedirect = PortalRedirectPolicy.evaluateRedirect(
            currentUrl = "https://fox-erp.fpt.net/app/tkbt/bt/ticket",
            locationHeader = "https://evil.example/steal",
            statusCode = 302,
            currentMethod = "GET",
            hasBody = false
        )
        assertFalse(evilRedirect.allowed)
        assertEquals("REDIRECT_HOST_BLOCKED", evilRedirect.errorCode)

        val fileSchemeRedirect = PortalRedirectPolicy.evaluateRedirect(
            currentUrl = "https://fox-erp.fpt.net/app/tkbt/bt/ticket",
            locationHeader = "file:///etc/passwd",
            statusCode = 302,
            currentMethod = "GET",
            hasBody = false
        )
        assertFalse(fileSchemeRedirect.allowed)
        assertEquals("UNSUPPORTED_REDIRECT_SCHEME", fileSchemeRedirect.errorCode)
    }

    @Test
    fun stripsSensitiveHeadersOnCrossOriginHopAndBlocks307BodyForwarding() {
        val ssoHop = PortalRedirectPolicy.evaluateRedirect(
            currentUrl = "https://fox-erp.fpt.net/app/tkbt/bt/ticket",
            locationHeader = "https://iam.fpt.net/auth/realms/fpt/protocol/openid-connect/auth",
            statusCode = 302,
            currentMethod = "POST",
            hasBody = true
        )
        assertTrue(ssoHop.allowed)
        assertTrue(ssoHop.crossOrigin)
        assertEquals("GET", ssoHop.nextMethod)
        assertFalse(ssoHop.keepBody)

        val filteredCrossHeaders = PortalRedirectPolicy.filterRequestHeaders(
            mapOf(
                "Authorization" to "Bearer SECRET_TOKEN",
                "x-resource-grant" to "GRANT_VALUE",
                "Cookie" to "sid=123",
                "Accept" to "application/json",
                "X-Requested-With" to "XMLHttpRequest"
            ),
            crossOrigin = true
        )
        assertFalse(filteredCrossHeaders.containsKey("Authorization"))
        assertFalse(filteredCrossHeaders.containsKey("x-resource-grant"))
        assertFalse(filteredCrossHeaders.containsKey("Cookie"))
        assertEquals("application/json", filteredCrossHeaders["Accept"])

        val blocked307 = PortalRedirectPolicy.evaluateRedirect(
            currentUrl = "https://fox-erp.fpt.net/api/write",
            locationHeader = "https://partner.fpt.net/api/write",
            statusCode = 307,
            currentMethod = "POST",
            hasBody = true
        )
        assertFalse(blocked307.allowed)
        assertEquals("CROSS_ORIGIN_REDIRECT_BODY_BLOCKED", blocked307.errorCode)
    }

    @Test
    fun localHttpServerCapturesSameOriginRedirectWithoutLeakingCredentialsCrossOrigin() {
        var hop2AuthHeader: String? = null
        var hop2GrantHeader: String? = null
        var hop2Method: String? = null
        val hop2Handled = CountDownLatch(1)

        val server2 = startSingleShotHttpServer { method, headers ->
            hop2Method = method
            hop2AuthHeader = headers["authorization"]
            hop2GrantHeader = headers["x-resource-grant"]
            hop2Handled.countDown()
            "HTTP/1.1 200 OK\r\nContent-Length: 2\r\nConnection: close\r\n\r\nok"
        }

        val server1 = startSingleShotHttpServer { _, _ ->
            "HTTP/1.1 302 Found\r\nLocation: http://127.0.0.1:${server2.localPort}/target\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"
        }

        try {
            val startUrl = "http://127.0.0.1:${server1.localPort}/start"
            val initialHeaders = mapOf(
                "Authorization" to "Bearer SECRET_TOKEN",
                "x-resource-grant" to "SECRET_GRANT",
                "X-Custom-Safe" to "yes"
            )

            val conn1 = (URL(startUrl).openConnection() as HttpURLConnection).apply {
                instanceFollowRedirects = false
                requestMethod = "GET"
            }
            for ((k, v) in PortalRedirectPolicy.filterRequestHeaders(initialHeaders, crossOrigin = false)) {
                conn1.setRequestProperty(k, v)
            }
            val code = conn1.responseCode
            val loc = conn1.getHeaderField("Location")
            conn1.disconnect()

            val decision = PortalRedirectPolicy.evaluateRedirect(
                currentUrl = startUrl,
                locationHeader = loc,
                statusCode = code,
                currentMethod = "GET",
                hasBody = false,
                allowLoopbackForTest = true
            )
            assertTrue(decision.allowed)
            assertTrue(decision.crossOrigin)

            val conn2 = (URL(decision.resolvedUrl).openConnection() as HttpURLConnection).apply {
                instanceFollowRedirects = false
                requestMethod = decision.nextMethod
            }
            for ((k, v) in PortalRedirectPolicy.filterRequestHeaders(initialHeaders, crossOrigin = decision.crossOrigin)) {
                conn2.setRequestProperty(k, v)
            }
            assertEquals(200, conn2.responseCode)
            conn2.disconnect()

            assertTrue(hop2Handled.await(5, TimeUnit.SECONDS))
            assertEquals("GET", hop2Method)
            assertNull(hop2AuthHeader)
            assertNull(hop2GrantHeader)
        } finally {
            runCatching { server1.close() }
            runCatching { server2.close() }
        }
    }
}
