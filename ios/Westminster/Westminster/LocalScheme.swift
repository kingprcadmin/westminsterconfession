import Foundation
import WebKit
import UniformTypeIdentifiers

/// Serves the site from the app bundle (the Web folder) at westminster://app/…
/// Any address that is not a file gets index.html, and the page shows the right view itself.
final class LocalScheme: NSObject, WKURLSchemeHandler {
    static let scheme = "westminster"
    static let base = "westminster://app"
    private let root = Bundle.main.resourceURL!.appendingPathComponent("Web", isDirectory: true)

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        var path = url.path
        if path.isEmpty || path.hasSuffix("/") { path += "index.html" }
        var file = root.appendingPathComponent(String(path.drop(while: { $0 == "/" })))
        var isDir: ObjCBool = false
        if !FileManager.default.fileExists(atPath: file.path, isDirectory: &isDir) || isDir.boolValue {
            if (path as NSString).pathExtension.isEmpty || path.hasSuffix("index.html") {
                file = root.appendingPathComponent("index.html")
            } else {
                let resp = HTTPURLResponse(url: url, statusCode: 404, httpVersion: "HTTP/1.1", headerFields: [:])!
                task.didReceive(resp); task.didReceive(Data()); task.didFinish()
                return
            }
        }
        guard let data = try? Data(contentsOf: file) else {
            task.didFailWithError(URLError(.fileDoesNotExist)); return
        }
        let ext = file.pathExtension.lowercased()
        let mime: String
        switch ext {
        case "html": mime = "text/html; charset=utf-8"
        case "js": mime = "text/javascript; charset=utf-8"
        case "css": mime = "text/css; charset=utf-8"
        case "json", "webmanifest": mime = "application/json; charset=utf-8"
        case "svg": mime = "image/svg+xml"
        case "woff2": mime = "font/woff2"
        case "mp3": mime = "audio/mpeg"
        default: mime = UTType(filenameExtension: ext)?.preferredMIMEType ?? "application/octet-stream"
        }
        let resp = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: [
            "Content-Type": mime, "Content-Length": String(data.count),
            "Access-Control-Allow-Origin": "*", "Cache-Control": "no-cache"
        ])!
        task.didReceive(resp)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}
