package com.carriez.flutter_hbb

import android.content.Context
import android.net.Uri
import android.view.View
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import io.flutter.plugin.common.StandardMessageCodec
import io.flutter.plugin.platform.PlatformView
import io.flutter.plugin.platform.PlatformViewFactory
import java.lang.ref.WeakReference

internal class TikTokShopPlatformViewFactory : PlatformViewFactory(StandardMessageCodec.INSTANCE) {
    override fun create(context: Context, viewId: Int, args: Any?): PlatformView {
        val url = (args as? Map<*, *>)?.get("url") as? String
            ?: "https://tiktok-shops.vercel.app/"
        return TikTokShopPlatformView(context, url)
    }
}

internal class TikTokShopPlatformView(context: Context, url: String) : PlatformView {
    companion object {
        const val viewType = "helpfix/tiktok_shop"
        private var feedWebView: WeakReference<WebView>? = null

        fun pauseMedia() {
            feedWebView?.get()?.evaluateJavascript(
                "document.querySelectorAll('video, audio').forEach(media => media.pause());",
                null
            )
        }
    }

    private val isTikTokFeed = Uri.parse(url).host?.lowercase()?.let {
        it == "tiktok.com" || it.endsWith(".tiktok.com")
    } == true

    private val webView = WebView(context).apply {
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.cacheMode = WebSettings.LOAD_DEFAULT
        settings.mediaPlaybackRequiresUserGesture = false
        webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView,
                request: WebResourceRequest,
            ): Boolean = handleUrlLoading(view, request.url.toString())

            @Suppress("DEPRECATION")
            override fun shouldOverrideUrlLoading(view: WebView, url: String): Boolean =
                handleUrlLoading(view, url)
        }
        loadUrl(url)
    }

    init {
        if (isTikTokFeed) feedWebView = WeakReference(webView)
    }

    private fun handleUrlLoading(view: WebView, rawUrl: String): Boolean {
        val uri = Uri.parse(rawUrl)
        if (uri.scheme == "http" || uri.scheme == "https") return false
        if (!isTikTokFeed) return false

        val fallback = uri.getQueryParameter("params_url")?.let { Uri.parse(it) }
        val host = fallback?.host?.lowercase().orEmpty()
        if (fallback != null && fallback.scheme == "https" &&
            (host == "tiktok.com" || host.endsWith(".tiktok.com"))) {
            view.loadUrl(fallback.toString())
        } else {
            view.loadUrl("https://www.tiktok.com/")
        }
        return true
    }

    override fun getView(): View = webView

    override fun dispose() {
        if (feedWebView?.get() === webView) feedWebView = null
        webView.stopLoading()
        webView.destroy()
    }
}
