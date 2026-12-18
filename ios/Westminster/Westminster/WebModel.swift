import SwiftUI
import WebKit
import Combine

/// One page view (one per tab). It loads the bundled site, follows the page's title and
/// history for the navigation bar, and answers the page's requests to print, share and go full screen.
@MainActor
final class WebModel: NSObject, ObservableObject {
    @Published var title = ""
    @Published var canGoBack = false
    @Published var isFullscreen = false
    /// The page hides the tab bar while reading down a page (iPhone only).
    @Published var tabsHidden = false
    var onTheme: ((String) -> Void)?

    let webView: WKWebView
    private let startURL: URL
    private var watchers: [NSKeyValueObservation] = []

    /// The window's real orientation, reported by the scene; the page uses it to decide on full screen.
    static var isLandscape: Bool?
    static let orientationChanged = Notification.Name("WestminsterOrientationChanged")
    private var orientObserver: NSObjectProtocol?

    private static let pool = WKProcessPool()
    private static let scheme = LocalScheme()

    init(start: String) {
        let config = WKWebViewConfiguration()
        config.processPool = WebModel.pool
        config.websiteDataStore = .default()
        config.setURLSchemeHandler(WebModel.scheme, forURLScheme: LocalScheme.scheme)
        config.applicationNameForUserAgent = "Mobile/15E148 Safari/604.1 WestminsterApp/1.0"
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        let controller = WKUserContentController()
        config.userContentController = controller
        webView = WKWebView(frame: .zero, configuration: config)
        startURL = URL(string: LocalScheme.base + start)!
        super.init()

        controller.add(WeakHandler(self), name: "app")
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.allowsBackForwardNavigationGestures = true
        webView.isOpaque = false
        webView.backgroundColor = UIColor(named: "Paper")
        webView.scrollView.backgroundColor = UIColor(named: "Paper")
        #if DEBUG
        webView.isInspectable = true
        #endif
        watchers = [
            webView.observe(\.title, options: [.new]) { [weak self] wv, _ in
                let t = (wv.title ?? "").components(separatedBy: " — ").first ?? ""
                Task { @MainActor in self?.title = t }
            },
            webView.observe(\.canGoBack, options: [.new]) { [weak self] wv, _ in
                let back = wv.canGoBack
                Task { @MainActor in self?.canGoBack = back }
            }
        ]
        orientObserver = NotificationCenter.default.addObserver(forName: WebModel.orientationChanged, object: nil, queue: .main) { [weak self] _ in
            MainActor.assumeIsolated { self?.sendOrientation() }
        }
        webView.load(URLRequest(url: startURL))
    }

    func sendOrientation() {
        guard let land = WebModel.isLandscape else { return }
        let pad = UIDevice.current.userInterfaceIdiom == .pad
        webView.evaluateJavaScript("window.__orient && window.__orient(\(land), \(pad))")
    }

    func goBack() { if webView.canGoBack { webView.goBack() } }

    func reapplyLook() {
        webView.evaluateJavaScript("window.__applyLook && window.__applyLook()")
    }

    func readTheme() {
        webView.evaluateJavaScript("localStorage.getItem('wh.theme')") { [weak self] result, _ in
            let raw = (result as? String) ?? "\"light\""
            let theme = raw.trimmingCharacters(in: CharacterSet(charactersIn: "\""))
            Task { @MainActor in self?.onTheme?(theme) }
        }
    }

    fileprivate func receive(_ body: Any) {
        guard let msg = body as? [String: Any], let type = msg["type"] as? String else { return }
        switch type {
        case "fullscreen":
            let on = (msg["on"] as? Bool) ?? false
            // Full screen follows the phone: the page enters it when turned sideways and leaves it when upright,
            // so the orientation is not locked here.
            withAnimation { isFullscreen = on }
            UIApplication.shared.isIdleTimerDisabled = on
        case "tabs":
            let show = (msg["show"] as? Bool) ?? true
            guard UIDevice.current.userInterfaceIdiom == .phone else { return }
            withAnimation(.easeInOut(duration: 0.25)) { tabsHidden = !show }
        case "print":
            let printer = UIPrintInteractionController.shared
            let info = UIPrintInfo(dictionary: nil)
            info.outputType = .general
            info.jobName = (msg["title"] as? String) ?? "Psalm"
            printer.printInfo = info
            printer.printFormatter = webView.viewPrintFormatter()
            printer.present(animated: true) { [weak self] _, _, _ in
                self?.webView.evaluateJavaScript("window.__afterPrint && window.__afterPrint()")
            }
        case "share":
            let name = (msg["name"] as? String) ?? "backup.json"
            let text = (msg["text"] as? String) ?? ""
            let file = FileManager.default.temporaryDirectory.appendingPathComponent(name)
            try? text.data(using: .utf8)?.write(to: file)
            let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
            sheet.popoverPresentationController?.sourceView = webView
            sheet.popoverPresentationController?.sourceRect = CGRect(x: webView.bounds.midX, y: webView.bounds.midY, width: 1, height: 1)
            topController()?.present(sheet, animated: true)
        default: break
        }
    }

    private func topController() -> UIViewController? {
        var vc = UIApplication.shared.connectedScenes.compactMap { ($0 as? UIWindowScene)?.keyWindow }.first?.rootViewController
        while let next = vc?.presentedViewController { vc = next }
        return vc
    }
}

extension WebModel: WKNavigationDelegate {
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { decisionHandler(.cancel); return }
        if url.scheme == LocalScheme.scheme || url.scheme == "about" || url.scheme == "blob" || url.scheme == "data" {
            decisionHandler(.allow); return
        }
        // Links to other websites open in Safari; scripts and frames they load are allowed.
        if action.targetFrame?.isMainFrame ?? true, action.navigationType == .linkActivated || action.targetFrame == nil {
            UIApplication.shared.open(url)
            decisionHandler(.cancel); return
        }
        decisionHandler(action.targetFrame?.isMainFrame == true ? .cancel : .allow)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        readTheme()
        sendOrientation()
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }
}

extension WebModel: WKUIDelegate {
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url { UIApplication.shared.open(url) }
        return nil
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping @MainActor () -> Void) {
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        guard let top = topController() else { completionHandler(); return }
        top.present(alert, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping @MainActor (Bool) -> Void) {
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(false) })
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) })
        guard let top = topController() else { completionHandler(false); return }
        top.present(alert, animated: true)
    }
}

/// Holds the page's message channel without keeping the model alive.
private final class WeakHandler: NSObject, WKScriptMessageHandler {
    weak var target: WebModel?
    init(_ target: WebModel) { self.target = target }
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        let body = message.body
        MainActor.assumeIsolated { target?.receive(body) }
    }
}
