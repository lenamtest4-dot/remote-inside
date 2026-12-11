import XCTest
@testable import RemoteInside

private final class MockRedirectURLProtocol: URLProtocol {
    static var requestLog: [URLRequest] = []
    static var handler: ((URLRequest) throws -> (HTTPURLResponse, Data))?

    override class func canInit(with request: URLRequest) -> Bool {
        true
    }

    override class func canonicalRequest(for request: URLRequest) -> URLRequest {
        request
    }

    override func startLoading() {
        Self.requestLog.append(request)
        guard let handler = Self.handler else {
            client?.urlProtocol(self, didFailWithError: URLError(.badServerResponse))
            return
        }
        do {
            let (response, data) = try handler(request)
            client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
            client?.urlProtocol(self, didLoad: data)
            client?.urlProtocolDidFinishLoading(self)
        } catch {
            client?.urlProtocol(self, didFailWithError: error)
        }
    }

    override func stopLoading() {}
}

final class PortalHttpClientRedirectTests: XCTestCase {
    override func tearDown() {
        MockRedirectURLProtocol.requestLog = []
        MockRedirectURLProtocol.handler = nil
        super.tearDown()
    }

    func testBlocksDisallowedRedirectHostBeforeSecondRequest() async {
        let cfg = URLSessionConfiguration.ephemeral
        cfg.protocolClasses = [MockRedirectURLProtocol.self]
        let client = PortalHttpClient(
            sessionConfiguration: cfg,
            allowLoopbackForTest: false,
            cookieFetcher: { [] },
            cookiePersister: { _ in }
        )

        MockRedirectURLProtocol.handler = { req in
            let url = req.url!
            let res = HTTPURLResponse(
                url: url,
                statusCode: 302,
                httpVersion: "HTTP/1.1",
                headerFields: ["Location": "https://evil.example/steal"]
            )!
            return (res, Data())
        }

        let result = await client.executeHttpRequest(
            payload: [
                "url": "https://fox-erp.fpt.net/app/tkbt/bt/ticket",
                "method": "GET",
                "headers": [
                    "Authorization": "Bearer TOP_SECRET",
                    "x-resource-grant": "GRANT_SECRET"
                ]
            ],
            userAgent: "RemoteInsideTest/1.0"
        )

        XCTAssertEqual(result["ok"] as? Bool, false)
        XCTAssertEqual(result["error"] as? String, "REDIRECT_HOST_BLOCKED")
        XCTAssertEqual(MockRedirectURLProtocol.requestLog.count, 1)
    }

    func testStripsSensitiveHeadersOnCrossOriginAllowedHopAndBlocks307Body() async {
        let cfg = URLSessionConfiguration.ephemeral
        cfg.protocolClasses = [MockRedirectURLProtocol.self]
        let client = PortalHttpClient(
            sessionConfiguration: cfg,
            allowLoopbackForTest: false,
            cookieFetcher: { [] },
            cookiePersister: { _ in }
        )

        MockRedirectURLProtocol.handler = { req in
            let url = req.url!
            if url.host == "fox-erp.fpt.net" {
                let res = HTTPURLResponse(
                    url: url,
                    statusCode: 302,
                    httpVersion: "HTTP/1.1",
                    headerFields: ["Location": "https://iam.fpt.net/auth/realms/fpt/login"]
                )!
                return (res, Data())
            }
            let res = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: nil)!
            return (res, "ok".data(using: .utf8)!)
        }

        let res1 = await client.executeHttpRequest(
            payload: [
                "url": "https://fox-erp.fpt.net/app/tkbt/bt/ticket",
                "method": "GET",
                "headers": [
                    "Authorization": "Bearer SECRET_JWT",
                    "x-resource-grant": "SECRET_GRANT",
                    "Accept": "application/json"
                ]
            ],
            userAgent: "RemoteInsideTest/1.0"
        )

        XCTAssertEqual(res1["ok"] as? Bool, true)
        XCTAssertEqual(MockRedirectURLProtocol.requestLog.count, 2)
        let secondReq = MockRedirectURLProtocol.requestLog[1]
        XCTAssertEqual(secondReq.url?.host, "iam.fpt.net")
        XCTAssertNil(secondReq.value(forHTTPHeaderField: "Authorization"))
        XCTAssertNil(secondReq.value(forHTTPHeaderField: "x-resource-grant"))
        XCTAssertEqual(secondReq.value(forHTTPHeaderField: "Accept"), "application/json")

        MockRedirectURLProtocol.requestLog = []
        MockRedirectURLProtocol.handler = { req in
            let url = req.url!
            let res = HTTPURLResponse(
                url: url,
                statusCode: 307,
                httpVersion: "HTTP/1.1",
                headerFields: ["Location": "https://partner.fpt.net/api/write"]
            )!
            return (res, Data())
        }

        let res307 = await client.executeHttpRequest(
            payload: [
                "url": "https://fox-erp.fpt.net/api/write",
                "method": "POST",
                "data": "{\"secret\":true}"
            ],
            userAgent: "RemoteInsideTest/1.0"
        )
        XCTAssertEqual(res307["ok"] as? Bool, false)
        XCTAssertEqual(res307["error"] as? String, "CROSS_ORIGIN_REDIRECT_BODY_BLOCKED")
        XCTAssertEqual(MockRedirectURLProtocol.requestLog.count, 1)
    }
}
