package com.remoteinside.app

import com.sun.net.httpserver.HttpServer
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.net.HttpURLConnection
import java.net.InetSocketAddress
import java.net.URL

class PortalRedirectPolicyTest {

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

        val server2 = HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0)
        server2.createContext("/target") { exchange ->
            hop2Method = exchange.requestMethod
            hop2AuthHeader = exchange.requestHeaders.getFirst("Authorization")
            hop2GrantHeader = exchange.requestHeaders.getFirst("x-resource-grant")
            val okBytes = "ok".toByteArray(Charsets.UTF_8)
            exchange.sendResponseHeaders(200, okBytes.size.toLong())
            exchange.responseBody.use { it.write(okBytes) }
        }
        server2.start()

        val server1 = HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0)
        server1.createContext("/start") { exchange ->
            exchange.responseHeaders.add("Location", "http://127.0.0.1:${server2.address.port}/target")
            exchange.sendResponseHeaders(302, -1)
            exchange.close()
        }
        server1.start()

        try {
            val startUrl = "http://127.0.0.1:${server1.address.port}/start"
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

            assertEquals("GET", hop2Method)
            assertNull(hop2AuthHeader)
            assertNull(hop2GrantHeader)
        } finally {
            server1.stop(0)
            server2.stop(0)
        }
    }
}
