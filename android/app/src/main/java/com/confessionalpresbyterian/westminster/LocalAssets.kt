package com.confessionalpresbyterian.westminster

import android.content.res.AssetManager
import android.webkit.WebResourceResponse
import java.io.ByteArrayInputStream
import java.io.IOException

/**
 * Serves the site from the app's assets (the Web folder) at https://appassets.androidplatform.net/…
 * Any address that is not a file gets index.html, and the page shows the right view itself.
 * (The same rule as LocalScheme.swift in the iPhone app.)
 */
class LocalAssets(private val assets: AssetManager) {
    companion object {
        const val HOST = "appassets.androidplatform.net"
        const val BASE = "https://$HOST"
    }

    fun serve(rawPath: String?): WebResourceResponse {
        var path = rawPath ?: "/"
        if (path.isEmpty() || path.endsWith("/")) path += "index.html"
        val rel = "Web/" + path.trimStart('/')
        val ext = path.substringAfterLast('/').substringAfterLast('.', "").lowercase()
        val stream = try {
            assets.open(rel)
        } catch (e: IOException) {
            if (ext.isEmpty() || ext == "html") {
                return response("index.html", assets.open("Web/index.html"))
            }
            return WebResourceResponse("text/plain", "utf-8", 404, "Not Found", headers(), ByteArrayInputStream(ByteArray(0)))
        }
        return response(path, stream)
    }

    private fun response(path: String, stream: java.io.InputStream): WebResourceResponse {
        val ext = path.substringAfterLast('.', "").lowercase()
        val (mime, enc) = when (ext) {
            "html" -> "text/html" to "utf-8"
            "js" -> "text/javascript" to "utf-8"
            "css" -> "text/css" to "utf-8"
            "json", "webmanifest" -> "application/json" to "utf-8"
            "svg" -> "image/svg+xml" to "utf-8"
            "txt" -> "text/plain" to "utf-8"
            "woff2" -> "font/woff2" to null
            "mp3" -> "audio/mpeg" to null
            "png" -> "image/png" to null
            "jpg", "jpeg" -> "image/jpeg" to null
            "ico" -> "image/x-icon" to null
            else -> "application/octet-stream" to null
        }
        return WebResourceResponse(mime, enc, 200, "OK", headers(), stream)
    }

    private fun headers() = mapOf("Access-Control-Allow-Origin" to "*", "Cache-Control" to "no-cache")
}
