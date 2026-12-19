package com.confessionalpresbyterian.westminster

import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.print.PageRange
import android.print.PrintAttributes
import android.print.PrintDocumentAdapter
import android.print.PrintManager
import android.os.Bundle
import android.os.CancellationSignal
import android.os.ParcelFileDescriptor
import android.webkit.JavascriptInterface
import android.webkit.JsResult
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.core.content.FileProvider
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import org.json.JSONObject
import java.io.File

/** What a tab asks of the screen around it (MainActivity). */
interface TabHost {
    fun tabChanged(tab: WebTab)
    fun fullscreenChanged(tab: WebTab, on: Boolean)
    fun tabsShownChanged(tab: WebTab, shown: Boolean)
    fun themeRead(theme: String)
}

/**
 * One of the three tabs (or the settings page): a WebView showing the bundled site,
 * and the answers to the page's requests: full screen, the tab bar, print and share.
 * The page sends these as it does in the iPhone app, through window.webkit.messageHandlers.app,
 * which a small script at the start of each page passes on to Android.
 */
@SuppressLint("SetJavaScriptEnabled")
class WebTab(private val context: Context, private val host: TabHost, start: String) {
    val webView = WebView(context)
    var title = ""; private set
    var canGoBack = false; private set
    var isFullscreen = false; private set
    var tabsShown = true; private set

    private val assets = LocalAssets(context.assets)
    private val main = Handler(Looper.getMainLooper())

    init {
        val s = webView.settings
        s.javaScriptEnabled = true
        s.domStorageEnabled = true
        s.mediaPlaybackRequiresUserGesture = false
        s.setSupportMultipleWindows(false)
        s.allowFileAccess = false
        s.allowContentAccess = false
        s.textZoom = 100
        s.cacheMode = WebSettings.LOAD_NO_CACHE
        s.userAgentString = s.userAgentString + " WestminsterApp/1.0 Android"
        webView.setBackgroundColor(context.getColor(R.color.paper))
        webView.isVerticalScrollBarEnabled = false
        webView.overScrollMode = WebView.OVER_SCROLL_NEVER

        webView.addJavascriptInterface(Bridge(), "AndroidApp")
        val shim = "window.webkit={messageHandlers:{app:{postMessage:function(m){AndroidApp.post(JSON.stringify(m))}}}};"
        val documentStart = WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)
        if (documentStart) WebViewCompat.addDocumentStartJavaScript(webView, shim, setOf(LocalAssets.BASE))

        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
                if (request.url.host == LocalAssets.HOST) assets.serve(request.url.path) else null

            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val url = request.url
                if (url.host == LocalAssets.HOST) return false
                // Links to other websites open in the browser.
                if (url.scheme == "http" || url.scheme == "https" || url.scheme == "mailto") {
                    try { context.startActivity(Intent(Intent.ACTION_VIEW, url)) } catch (_: Exception) {}
                }
                return true
            }

            override fun onPageStarted(view: WebView, url: String?, favicon: Bitmap?) {
                if (!documentStart) view.evaluateJavascript(shim, null)
            }

            override fun onPageFinished(view: WebView, url: String?) {
                readTheme()
                sendOrientation()
                update()
            }

            override fun doUpdateVisitedHistory(view: WebView, url: String?, isReload: Boolean) = update()

            override fun onRenderProcessGone(view: WebView, detail: android.webkit.RenderProcessGoneDetail): Boolean {
                view.reload(); return true
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onReceivedTitle(view: WebView, t: String?) = update()

            override fun onJsAlert(view: WebView, url: String?, message: String?, result: JsResult): Boolean {
                MaterialAlertDialogBuilder(context).setMessage(message)
                    .setPositiveButton(android.R.string.ok) { _, _ -> result.confirm() }
                    .setOnCancelListener { result.cancel() }.show()
                return true
            }

            override fun onJsConfirm(view: WebView, url: String?, message: String?, result: JsResult): Boolean {
                MaterialAlertDialogBuilder(context).setMessage(message)
                    .setNegativeButton(android.R.string.cancel) { _, _ -> result.cancel() }
                    .setPositiveButton(android.R.string.ok) { _, _ -> result.confirm() }
                    .setOnCancelListener { result.cancel() }.show()
                return true
            }
        }

        webView.loadUrl(LocalAssets.BASE + start)
    }

    private fun update() {
        title = (webView.title ?: "").split(" — ").first()
        canGoBack = webView.canGoBack()
        host.tabChanged(this)
    }

    /** On a tablet (or an unfolded phone) the tab bar always stays. */
    fun keepTabs() { tabsShown = true }

    fun goBack() { if (webView.canGoBack()) webView.goBack() }

    /** Leaves full screen as the page's own exit button does. */
    fun exitFullscreen() = webView.evaluateJavascript("var b=document.querySelector('.full-host .m-exit'); if (b) b.click();", null)

    fun reapplyLook() = webView.evaluateJavascript("window.__applyLook && window.__applyLook()", null)

    fun readTheme() = webView.evaluateJavascript("localStorage.getItem('wh.theme')") { raw ->
        val theme = (raw ?: "").replace("\\\"", "").trim('"').ifEmpty { "light" }.let { if (it == "null") "light" else it }
        host.themeRead(theme)
    }

    /** The page decides on full screen from how the phone is held; a tablet never goes full screen by turning. */
    fun sendOrientation() {
        val c = context.resources.configuration
        val tablet = c.smallestScreenWidthDp >= 600
        val land = !tablet && c.orientation == android.content.res.Configuration.ORIENTATION_LANDSCAPE
        webView.evaluateJavascript("window.__orient && window.__orient($land, $tablet)", null)
    }

    private fun receive(msg: JSONObject) {
        when (msg.optString("type")) {
            "fullscreen" -> {
                isFullscreen = msg.optBoolean("on")
                host.fullscreenChanged(this, isFullscreen)
            }
            "tabs" -> {
                if (context.resources.configuration.smallestScreenWidthDp >= 600) return
                tabsShown = msg.optBoolean("show", true)
                host.tabsShownChanged(this, tabsShown)
            }
            "print" -> print(msg.optString("title", "Psalm"))
            "share" -> share(msg.optString("name", "backup.json"), msg.optString("text"))
        }
    }

    private fun print(jobName: String) {
        val pm = context.getSystemService(Context.PRINT_SERVICE) as PrintManager
        val inner = webView.createPrintDocumentAdapter(jobName)
        // Tell the page when printing is over, so it can put the psalm back as it was.
        val adapter = object : PrintDocumentAdapter() {
            override fun onStart() = inner.onStart()
            override fun onLayout(old: PrintAttributes?, new: PrintAttributes, cancel: CancellationSignal?, cb: LayoutResultCallback, extras: Bundle?) =
                inner.onLayout(old, new, cancel, cb, extras)
            override fun onWrite(pages: Array<out PageRange>, dest: ParcelFileDescriptor, cancel: CancellationSignal?, cb: WriteResultCallback) =
                inner.onWrite(pages, dest, cancel, cb)
            override fun onFinish() {
                inner.onFinish()
                webView.evaluateJavascript("window.__afterPrint && window.__afterPrint()", null)
            }
        }
        pm.print(jobName, adapter, PrintAttributes.Builder().build())
    }

    private fun share(name: String, text: String) {
        val dir = File(context.cacheDir, "share").apply { mkdirs() }
        val file = File(dir, name.replace(Regex("[^\\w.-]"), "_"))
        file.writeText(text)
        val uri: Uri = FileProvider.getUriForFile(context, context.packageName + ".files", file)
        val send = Intent(Intent.ACTION_SEND).apply {
            type = "application/json"
            putExtra(Intent.EXTRA_STREAM, uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        context.startActivity(Intent.createChooser(send, null))
    }

    private inner class Bridge {
        @JavascriptInterface
        fun post(json: String) {
            val msg = try { JSONObject(json) } catch (_: Exception) { return }
            main.post { receive(msg) }
        }
    }
}
