package com.nexocommerce.movil

import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.graphics.Insets
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

class WebStoreActivity : ComponentActivity() {
    private lateinit var webView: WebView
    private lateinit var errorPanel: LinearLayout
    private lateinit var errorMessage: TextView
    private lateinit var retryButton: Button
    private var fileCallback: ValueCallback<Array<Uri>>? = null
    private var failedUrl: String? = null
    private val storeUrl = Uri.parse(BuildConfig.WEB_URL)

    private val filePicker = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        val callback = fileCallback
        fileCallback = null
        callback?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result.resultCode, result.data))
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        webView = WebView(this)
        errorMessage = TextView(this).apply { gravity = Gravity.CENTER }
        retryButton = Button(this).apply {
            text = "Reintentar"
            setOnClickListener { loadStore(failedUrl ?: BuildConfig.WEB_URL) }
        }
        errorPanel = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            visibility = View.GONE
            addView(errorMessage)
            addView(retryButton)
        }
        val root = FrameLayout(this).apply {
            addView(webView, FrameLayout.LayoutParams(-1, -1))
            addView(errorPanel, FrameLayout.LayoutParams(-1, -1))
        }
        ViewCompat.setOnApplyWindowInsetsListener(root) { view, insets ->
            val safeArea = Insets.max(
                insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()),
                insets.getInsets(WindowInsetsCompat.Type.ime()),
            )
            view.setPadding(safeArea.left, safeArea.top, safeArea.right, safeArea.bottom)
            insets
        }
        setContentView(root)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = false
        }
        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val url = request.url
                if (!request.isForMainFrame || isStoreOrigin(url)) return false
                if (request.hasGesture() && url.scheme in listOf("https", "http", "mailto", "tel")) {
                    try {
                        startActivity(Intent(Intent.ACTION_VIEW, url))
                    } catch (_: ActivityNotFoundException) {
                        // El dispositivo no tiene una aplicación para este enlace.
                    }
                }
                return true
            }

            override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                if (request.isForMainFrame) showLoadError(request.url)
            }

            override fun onReceivedHttpError(view: WebView, request: WebResourceRequest, response: WebResourceResponse) {
                if (request.isForMainFrame) showLoadError(request.url)
            }
        }
        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                view: WebView,
                callback: ValueCallback<Array<Uri>>,
                params: FileChooserParams,
            ): Boolean {
                if (fileCallback != null) return false
                fileCallback = callback
                try {
                    filePicker.launch(params.createIntent())
                } catch (_: ActivityNotFoundException) {
                    fileCallback = null
                    callback.onReceiveValue(null)
                }
                return true
            }
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    showWebView()
                    webView.goBack()
                } else {
                    finish()
                }
            }
        })

        if (BuildConfig.WEB_URL.isBlank()) {
            showError("Configura WEB_URL con la dirección HTTPS de la tienda.", canRetry = false)
        } else if (savedInstanceState == null || webView.restoreState(savedInstanceState) == null) {
            loadStore(BuildConfig.WEB_URL)
        }
    }

    private fun effectivePort(url: Uri) = when {
        url.port != -1 -> url.port
        url.scheme == "https" -> 443
        else -> 80
    }

    private fun isStoreOrigin(url: Uri): Boolean =
        storeUrl.scheme == url.scheme &&
            storeUrl.host.equals(url.host, ignoreCase = true) &&
            effectivePort(storeUrl) == effectivePort(url)

    private fun showLoadError(url: Uri) {
        failedUrl = url.toString().takeIf { isStoreOrigin(url) }
        showError("No se pudo abrir la tienda. Comprueba la conexión e inténtalo de nuevo.")
    }

    private fun showError(message: String, canRetry: Boolean = true) {
        errorMessage.text = message
        retryButton.visibility = if (canRetry) View.VISIBLE else View.GONE
        errorPanel.visibility = View.VISIBLE
        webView.visibility = View.GONE
    }

    private fun showWebView() {
        failedUrl = null
        errorPanel.visibility = View.GONE
        webView.visibility = View.VISIBLE
    }

    private fun loadStore(url: String) {
        showWebView()
        webView.loadUrl(url)
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    override fun onDestroy() {
        fileCallback?.onReceiveValue(null)
        fileCallback = null
        (webView.parent as? FrameLayout)?.removeView(webView)
        webView.destroy()
        super.onDestroy()
    }
}
