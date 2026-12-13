package com.remoteinside.app

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInfo
import android.content.pm.PackageManager
import android.content.pm.Signature
import android.graphics.Bitmap
import android.net.Uri
import android.net.http.SslError
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.Message
import android.provider.Settings
import android.view.View
import android.view.ViewGroup
import android.view.inputmethod.InputMethodManager
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.SslErrorHandler
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebStorage
import android.webkit.WebView
import android.webkit.WebViewClient
import android.webkit.WebViewDatabase
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.FileProvider
import androidx.core.content.pm.PackageInfoCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.WebViewAssetLoader
import org.json.JSONArray
import org.json.JSONObject
import org.json.JSONTokener
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileOutputStream
import java.io.InputStream
import java.net.HttpURLConnection
import java.net.URL
import java.nio.charset.Charset
import java.util.ArrayDeque
import java.util.Locale
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.CountDownLatch
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

class MainActivity : AppCompatActivity() {

    private lateinit var rootContainer: View
    private lateinit var consoleWebView: WebView
    private lateinit var ssoWebView: WebView
    private lateinit var portalOverlay: LinearLayout
    private lateinit var portalWebView: WebView
    private lateinit var portalProgress: ProgressBar
    private lateinit var tvPortalTitle: TextView
    private lateinit var tvPortalUrl: TextView
    private lateinit var btnPortalBack: TextView
    private lateinit var btnPortalReload: TextView
    private lateinit var btnPortalDone: TextView

    private val httpExecutor: ExecutorService = Executors.newCachedThreadPool()
    private val pendingResponses = ConcurrentHashMap<String, String>()
    private val mainHandler = Handler(Looper.getMainLooper())

    private data class SsoWarmupTask(
        val reqId: String,
        val url: String,
        val targetHost: String,
        val timeoutMs: Int
    )

    private val ssoQueue = ArrayDeque<SsoWarmupTask>()
    private var activeSsoTask: SsoWarmupTask? = null
    private var activeSsoSawAuth: Boolean = false
    private var activeSsoLastUrl: String = ""
    private var ssoSettleRunnable: Runnable? = null
    private var ssoTimeoutRunnable: Runnable? = null

    private var portalLoginActive: Boolean = false
    private var portalLoginTargetHost: String = ""
    private var portalLoginSawAuthHost: Boolean = false
    private var portalAutoCloseRunnable: Runnable? = null

    private var activePortalBgTask: SsoWarmupTask? = null
    private var activePortalBgSawAuth: Boolean = false
    private var activePortalBgLastUrl: String = ""
    private var portalBgSettleRunnable: Runnable? = null
    private var portalBgTimeoutRunnable: Runnable? = null

    @Volatile
    private var webViewUserAgent: String = ""

    @Volatile
    private var isActivityResumed: Boolean = false

    @Volatile
    private var updateInProgress: Boolean = false

    @Volatile
    private var updateCancelled: Boolean = false

    @Volatile
    private var updateSessionCounter: Long = 0L

    private var activeUpdateDialog: AlertDialog? = null
    private var activeUpdateStatusText: TextView? = null
    private var activeUpdateProgressBar: ProgressBar? = null
    private var pendingDeferredPromptApkPath: String? = null
    private var pendingDeferredPromptVersion: String = ""
    private var pendingDeferredPromptVersionCode: Long = 0L
    private var pendingPermissionApkPath: String? = null
    private var pendingPermissionVersion: String = ""
    private var pendingPermissionVersionCode: Long = 0L
    private lateinit var unknownSourcesLauncher: ActivityResultLauncher<Intent>
    private lateinit var apkInstallLauncher: ActivityResultLauncher<Intent>

    private val assetLoader by lazy {
        WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        if (savedInstanceState != null) {
            pendingPermissionApkPath = savedInstanceState.getString(STATE_PERM_APK_PATH)
            pendingPermissionVersion = savedInstanceState.getString(STATE_PERM_VERSION).orEmpty()
            pendingPermissionVersionCode = savedInstanceState.getLong(STATE_PERM_VERSION_CODE, 0L)
        }

        unknownSourcesLauncher = registerForActivityResult(
            ActivityResultContracts.StartActivityForResult()
        ) {
            val apkPath = pendingPermissionApkPath ?: return@registerForActivityResult
            val targetVer = pendingPermissionVersion
            val targetCode = pendingPermissionVersionCode
            pendingPermissionApkPath = null
            pendingPermissionVersion = ""
            pendingPermissionVersionCode = 0L
            if (isDestroyed || isFinishing) return@registerForActivityResult
            val apkFile = File(apkPath)
            if (!apkFile.isFile || !verifyApkFileMatchesTarget(apkFile, targetVer).valid) {
                runCatching { apkFile.delete() }
                showUpdateInfoDialog(
                    title = "Cập nhật không hợp lệ",
                    message = "File cài đặt tạm không còn hợp lệ. Vui lòng bấm kiểm tra lại.",
                    includeReleasesFallback = false
                )
                return@registerForActivityResult
            }
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O ||
                packageManager.canRequestPackageInstalls()
            ) {
                if (isActivityResumed) {
                    launchApkInstallerIntent(apkFile, targetVer, targetCode)
                } else {
                    queueDeferredInstallPrompt(apkFile, targetVer, targetCode)
                }
            } else {
                showUpdateInfoDialog(
                    title = "Chưa cấp quyền cài đặt",
                    message = "Bạn chưa bật quyền cài ứng dụng từ Remote Inside. Khi sẵn sàng, hãy cấp quyền rồi bấm kiểm tra lại.",
                    includeReleasesFallback = false
                )
            }
        }

        apkInstallLauncher = registerForActivityResult(
            ActivityResultContracts.StartActivityForResult()
        ) {
            if (isDestroyed || isFinishing) return@registerForActivityResult
            val prefs = getSharedPreferences(UPDATE_PREFS_NAME, Context.MODE_PRIVATE)
            val pendingCode = prefs.getLong(PREF_PENDING_TARGET_VERSION_CODE, 0L)
            val installedCode = getInstalledAppVersionCode()
            if (pendingCode > 0L && installedCode < pendingCode) {
                Toast.makeText(
                    this,
                    "Trình cài đặt đã đóng. File tải về chỉ tự xóa sau khi mở bản mới.",
                    Toast.LENGTH_LONG
                ).show()
            }
        }

        cleanupUpdateArtifactsOnStartup()

        rootContainer = findViewById(R.id.rootContainer)
        consoleWebView = findViewById(R.id.consoleWebView)
        ssoWebView = findViewById(R.id.ssoWebView)
        portalOverlay = findViewById(R.id.portalOverlay)
        portalWebView = findViewById(R.id.portalWebView)
        portalProgress = findViewById(R.id.portalProgress)
        tvPortalTitle = findViewById(R.id.tvPortalTitle)
        tvPortalUrl = findViewById(R.id.tvPortalUrl)
        btnPortalBack = findViewById(R.id.btnPortalBack)
        btnPortalReload = findViewById(R.id.btnPortalReload)
        btnPortalDone = findViewById(R.id.btnPortalDone)

        ViewCompat.setOnApplyWindowInsetsListener(rootContainer) { view, windowInsets ->
            val sysBars = windowInsets.getInsets(WindowInsetsCompat.Type.systemBars())
            val ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime())
            val bottomInset = maxOf(sysBars.bottom, ime.bottom)
            view.setPadding(sysBars.left, sysBars.top, sysBars.right, bottomInset)
            windowInsets
        }
        ViewCompat.requestApplyInsets(rootContainer)

        val cookieManager = CookieManager.getInstance()
        cookieManager.setAcceptCookie(true)
        cookieManager.setAcceptThirdPartyCookies(consoleWebView, true)
        cookieManager.setAcceptThirdPartyCookies(ssoWebView, true)
        cookieManager.setAcceptThirdPartyCookies(portalWebView, true)

        setupConsoleWebView()
        setupSsoWebView()
        setupPortalWebView()
        setupOverlayButtons()
        setupBackHandler()

        consoleWebView.loadUrl(APP_CONSOLE_URL)
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun setupConsoleWebView() {
        val settings = consoleWebView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.databaseEnabled = true
        settings.mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
        settings.allowFileAccess = false
        settings.allowContentAccess = false
        webViewUserAgent = settings.userAgentString.orEmpty()

        consoleWebView.addJavascriptInterface(NativeBridge(), "RemoteInsideNative")

        consoleWebView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView?,
                request: WebResourceRequest?
            ): WebResourceResponse? {
                val uri = request?.url ?: return null
                return if (APP_ASSETS_HOST.equals(uri.host, ignoreCase = true)) {
                    assetLoader.shouldInterceptRequest(uri)
                } else {
                    null
                }
            }

            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val uri = request?.url ?: return false
                if (!request.isForMainFrame) {
                    return false
                }
                if (APP_ASSETS_HOST.equals(uri.host, ignoreCase = true)) {
                    return false
                }
                val scheme = uri.scheme?.lowercase(Locale.US).orEmpty()
                if (scheme == "http" || scheme == "https") {
                    openPortalOverlay(uri.toString(), "portal", "")
                }
                return true
            }

            override fun onReceivedSslError(
                view: WebView?,
                handler: SslErrorHandler?,
                error: SslError?
            ) {
                handler?.cancel()
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun setupPortalWebView() {
        val settings = portalWebView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.databaseEnabled = true
        settings.mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
        settings.useWideViewPort = true
        settings.loadWithOverviewMode = true
        settings.builtInZoomControls = true
        settings.displayZoomControls = false
        settings.setSupportMultipleWindows(true)
        settings.javaScriptCanOpenWindowsAutomatically = true
        @Suppress("DEPRECATION")
        settings.saveFormData = false

        portalWebView.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView?, newProgress: Int) {
                if (newProgress in 1..99) {
                    portalProgress.visibility = View.VISIBLE
                    portalProgress.progress = newProgress
                } else {
                    portalProgress.visibility = View.GONE
                }
            }

            override fun onReceivedTitle(view: WebView?, title: String?) {
                val trimmed = title?.trim().orEmpty()
                if (trimmed.isNotEmpty()) {
                    tvPortalTitle.text = trimmed
                }
            }

            override fun onCreateWindow(
                view: WebView?,
                isDialog: Boolean,
                isUserGesture: Boolean,
                resultMsg: Message?
            ): Boolean {
                val extra = view?.hitTestResult?.extra
                if (!extra.isNullOrBlank() &&
                    (extra.startsWith("http://", ignoreCase = true) ||
                        extra.startsWith("https://", ignoreCase = true))
                ) {
                    portalWebView.loadUrl(extra)
                    return false
                }
                val transport = resultMsg?.obj as? WebView.WebViewTransport ?: return false
                val tempWebView = WebView(this@MainActivity).apply {
                    settings.javaScriptEnabled = true
                }
                var forwarded = false
                fun forwardAndDestroy(target: String?) {
                    if (forwarded) return
                    forwarded = true
                    if (!target.isNullOrBlank() &&
                        (target.startsWith("http://", ignoreCase = true) ||
                            target.startsWith("https://", ignoreCase = true))
                    ) {
                        portalWebView.loadUrl(target)
                    }
                    runCatching { tempWebView.destroy() }
                }
                tempWebView.webViewClient = object : WebViewClient() {
                    override fun shouldOverrideUrlLoading(
                        subView: WebView?,
                        subReq: WebResourceRequest?
                    ): Boolean {
                        forwardAndDestroy(subReq?.url?.toString())
                        return true
                    }

                    override fun onPageStarted(
                        subView: WebView?,
                        url: String?,
                        favicon: Bitmap?
                    ) {
                        forwardAndDestroy(url)
                    }
                }
                transport.webView = tempWebView
                resultMsg.sendToTarget()
                return true
            }
        }

        portalWebView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val scheme = request?.url?.scheme?.lowercase(Locale.US).orEmpty()
                return scheme != "http" && scheme != "https"
            }

            override fun onPageStarted(
                view: WebView?,
                url: String?,
                favicon: Bitmap?
            ) {
                tvPortalUrl.text = url.orEmpty()
                portalAutoCloseRunnable?.let { mainHandler.removeCallbacks(it) }
                portalAutoCloseRunnable = null
                if (isAuthUrl(url)) {
                    portalLoginSawAuthHost = true
                }
                if (!url.isNullOrBlank() && url != "about:blank" && activePortalBgTask != null) {
                    portalBgSettleRunnable?.let { mainHandler.removeCallbacks(it) }
                    portalBgSettleRunnable = null
                    activePortalBgLastUrl = url
                    if (isAuthUrl(url)) {
                        activePortalBgSawAuth = true
                    }
                }
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                tvPortalUrl.text = url.orEmpty()
                val title = view?.title?.trim().orEmpty()
                if (title.isNotEmpty()) {
                    tvPortalTitle.text = title
                }
                CookieManager.getInstance().flush()
                if (portalLoginActive &&
                    portalLoginSawAuthHost &&
                    portalOverlay.visibility == View.VISIBLE &&
                    isTargetPortalUrl(url, portalLoginTargetHost)
                ) {
                    portalAutoCloseRunnable?.let { mainHandler.removeCallbacks(it) }
                    val targetHost = portalLoginTargetHost
                    val autoClose = Runnable {
                        portalAutoCloseRunnable = null
                        if (!isDestroyed && !isFinishing && portalOverlay.visibility == View.VISIBLE) {
                            CookieManager.getInstance().flush()
                            Toast.makeText(
                                this@MainActivity,
                                "Đã đăng nhập IAM — đang đồng bộ tất cả cổng…",
                                Toast.LENGTH_SHORT
                            ).show()
                            closePortalOverlay(completedHost = targetHost, loginCompleted = true)
                        }
                    }
                    portalAutoCloseRunnable = autoClose
                    val autoCloseDelayMs =
                        if (targetHost.equals("port.fpt.net", ignoreCase = true)) 1400L else 900L
                    mainHandler.postDelayed(autoClose, autoCloseDelayMs)
                }

                val bgTask = activePortalBgTask
                if (bgTask != null && !url.isNullOrBlank() && url != "about:blank") {
                    activePortalBgLastUrl = url
                    portalBgSettleRunnable?.let { mainHandler.removeCallbacks(it) }
                    portalBgSettleRunnable = null
                    val bgReqId = bgTask.reqId
                    if (isAuthUrl(url)) {
                        activePortalBgSawAuth = true
                        val runnable = Runnable {
                            val current = activePortalBgTask ?: return@Runnable
                            if (current.reqId != bgReqId) return@Runnable
                            finishPortalBgTask(
                                ok = false,
                                status = "needs_login",
                                finalUrl = activePortalBgLastUrl.ifBlank { current.url }
                            )
                        }
                        portalBgSettleRunnable = runnable
                        mainHandler.postDelayed(runnable, 2200L)
                    } else if (isTargetPortalUrl(url, bgTask.targetHost)) {
                        val runnable = Runnable {
                            val current = activePortalBgTask ?: return@Runnable
                            if (current.reqId != bgReqId) return@Runnable
                            val checkJs = """
                                (function() {
                                  var pwd = !!document.querySelector('input[type="password"]');
                                  var title = String(document.title || '');
                                  var hasFrameset = !!document.querySelector('frameset');
                                  return JSON.stringify({
                                    href: String(location.href || ''),
                                    hasPwd: pwd,
                                    title: title,
                                    hasFrameset: hasFrameset
                                  });
                                })();
                            """.trimIndent()
                            portalWebView.evaluateJavascript(checkJs) { jsResult ->
                                val stillCurrent = activePortalBgTask ?: return@evaluateJavascript
                                if (stillCurrent.reqId != bgReqId) return@evaluateJavascript
                                val rawStr = runCatching {
                                    JSONTokener(jsResult ?: "null").nextValue() as? String
                                }.getOrNull()
                                val meta = runCatching {
                                    if (!rawStr.isNullOrBlank()) JSONObject(rawStr) else null
                                }.getOrNull()
                                val domHref = meta?.optString("href", "").orEmpty()
                                val effectiveUrl = domHref.ifBlank { activePortalBgLastUrl.ifBlank { url } }
                                val hasPwd = meta?.optBoolean("hasPwd", false) ?: false
                                val pageTitle = meta?.optString("title", "").orEmpty()
                                val hasFrameset = meta?.optBoolean("hasFrameset", false) ?: false
                                val hasLoginTitle =
                                    !hasFrameset && SSO_LOGIN_TITLE_RE.containsMatchIn(pageTitle)

                                if (!hasPwd &&
                                    !hasLoginTitle &&
                                    isTargetPortalUrl(effectiveUrl, stillCurrent.targetHost)
                                ) {
                                    finishPortalBgTask(
                                        ok = true,
                                        status = "ok",
                                        finalUrl = effectiveUrl
                                    )
                                } else {
                                    finishPortalBgTask(
                                        ok = false,
                                        status = "needs_login",
                                        finalUrl = effectiveUrl
                                    )
                                }
                            }
                        }
                        portalBgSettleRunnable = runnable
                        mainHandler.postDelayed(runnable, 700L)
                    }
                }
            }

            override fun onReceivedSslError(
                view: WebView?,
                handler: SslErrorHandler?,
                error: SslError?
            ) {
                handler?.cancel()
                if (activePortalBgTask != null) {
                    finishPortalBgTask(
                        ok = false,
                        status = "ssl_error",
                        finalUrl = activePortalBgLastUrl
                    )
                }
                if (portalOverlay.visibility == View.VISIBLE) {
                    Toast.makeText(
                        this@MainActivity,
                        "Cảnh báo: Chứng chỉ SSL trang không hợp lệ.",
                        Toast.LENGTH_LONG
                    ).show()
                }
            }

            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?
            ) {
                if (request?.isForMainFrame == true && activePortalBgTask != null) {
                    finishPortalBgTask(
                        ok = false,
                        status = "network_error",
                        finalUrl = activePortalBgLastUrl
                    )
                }
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun setupSsoWebView() {
        val settings = ssoWebView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.databaseEnabled = true
        settings.mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
        settings.blockNetworkImage = true
        settings.mediaPlaybackRequiresUserGesture = true
        settings.allowFileAccess = false
        settings.allowContentAccess = false
        @Suppress("DEPRECATION")
        settings.saveFormData = false

        ssoWebView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val scheme = request?.url?.scheme?.lowercase(Locale.US).orEmpty()
                return scheme != "http" && scheme != "https"
            }

            override fun onPageStarted(
                view: WebView?,
                url: String?,
                favicon: Bitmap?
            ) {
                if (url.isNullOrBlank() || url == "about:blank") return
                if (activeSsoTask == null) return
                ssoSettleRunnable?.let { mainHandler.removeCallbacks(it) }
                ssoSettleRunnable = null
                activeSsoLastUrl = url
                if (isAuthUrl(url)) {
                    activeSsoSawAuth = true
                }
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                if (url.isNullOrBlank() || url == "about:blank") return
                val task = activeSsoTask ?: return
                activeSsoLastUrl = url
                CookieManager.getInstance().flush()
                ssoSettleRunnable?.let { mainHandler.removeCallbacks(it) }
                ssoSettleRunnable = null

                val taskReqId = task.reqId
                if (isAuthUrl(url)) {
                    activeSsoSawAuth = true
                    val runnable = Runnable {
                        val current = activeSsoTask ?: return@Runnable
                        if (current.reqId != taskReqId) return@Runnable
                        finishActiveSsoTask(
                            ok = false,
                            status = "needs_login",
                            finalUrl = activeSsoLastUrl.ifBlank { current.url }
                        )
                    }
                    ssoSettleRunnable = runnable
                    mainHandler.postDelayed(runnable, 2200L)
                    return
                }

                if (isTargetPortalUrl(url, task.targetHost)) {
                    val delayMs = if (activeSsoSawAuth) 1200L else 1800L
                    val runnable = Runnable {
                        val current = activeSsoTask ?: return@Runnable
                        if (current.reqId != taskReqId) return@Runnable
                        val checkJs = """
                            (function() {
                              var pwd = !!document.querySelector('input[type="password"]');
                              var title = String(document.title || '');
                              var hasFrameset = !!document.querySelector('frameset');
                              return JSON.stringify({
                                href: String(location.href || ''),
                                hasPwd: pwd,
                                title: title,
                                hasFrameset: hasFrameset
                              });
                            })();
                        """.trimIndent()
                        ssoWebView.evaluateJavascript(checkJs) { jsResult ->
                            val stillCurrent = activeSsoTask ?: return@evaluateJavascript
                            if (stillCurrent.reqId != taskReqId) return@evaluateJavascript
                            val rawStr = runCatching {
                                JSONTokener(jsResult ?: "null").nextValue() as? String
                            }.getOrNull()
                            val meta = runCatching {
                                if (!rawStr.isNullOrBlank()) JSONObject(rawStr) else null
                            }.getOrNull()
                            val domHref = meta?.optString("href", "").orEmpty()
                            val effectiveUrl = domHref.ifBlank { activeSsoLastUrl.ifBlank { url } }
                            val hasPwd = meta?.optBoolean("hasPwd", false) ?: false
                            val title = meta?.optString("title", "").orEmpty()
                            val hasFrameset = meta?.optBoolean("hasFrameset", false) ?: false
                            val hasLoginTitle =
                                !hasFrameset && SSO_LOGIN_TITLE_RE.containsMatchIn(title)
                            val requiresRadiusToken =
                                stillCurrent.targetHost.equals("radius-portal.fpt.net", ignoreCase = true)
                            if (requiresRadiusToken) {
                                runCatching { CookieManager.getInstance().flush() }
                            }
                            val hasRadiusToken = !requiresRadiusToken ||
                                extractRadiusAccessToken(CookieManager.getInstance()).isNotBlank()

                            if (!hasPwd &&
                                !hasLoginTitle &&
                                hasRadiusToken &&
                                isTargetPortalUrl(effectiveUrl, stillCurrent.targetHost)
                            ) {
                                finishActiveSsoTask(
                                    ok = true,
                                    status = "ok",
                                    finalUrl = effectiveUrl
                                )
                            } else {
                                finishActiveSsoTask(
                                    ok = false,
                                    status = "needs_login",
                                    finalUrl = effectiveUrl
                                )
                            }
                        }
                    }
                    ssoSettleRunnable = runnable
                    mainHandler.postDelayed(runnable, delayMs)
                }
            }

            override fun onReceivedSslError(
                view: WebView?,
                handler: SslErrorHandler?,
                error: SslError?
            ) {
                handler?.cancel()
                if (activeSsoTask != null) {
                    finishActiveSsoTask(
                        ok = false,
                        status = "ssl_error",
                        finalUrl = activeSsoLastUrl
                    )
                }
            }

            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?
            ) {
                if (request?.isForMainFrame == true && activeSsoTask != null) {
                    finishActiveSsoTask(
                        ok = false,
                        status = "network_error",
                        finalUrl = activeSsoLastUrl
                    )
                }
            }
        }
    }

    private fun startNextSsoTask() {
        if (activeSsoTask != null || isDestroyed || isFinishing) {
            return
        }
        val next = ssoQueue.poll() ?: return
        activeSsoTask = next
        activeSsoSawAuth = false
        activeSsoLastUrl = next.url
        ssoSettleRunnable?.let { mainHandler.removeCallbacks(it) }
        ssoSettleRunnable = null
        ssoTimeoutRunnable?.let { mainHandler.removeCallbacks(it) }

        val timeoutTask = Runnable {
            val current = activeSsoTask ?: return@Runnable
            if (current.reqId != next.reqId) return@Runnable
            val fallbackStatus = if (activeSsoSawAuth || isAuthUrl(activeSsoLastUrl)) {
                "needs_login"
            } else {
                "timeout"
            }
            finishActiveSsoTask(
                ok = false,
                status = fallbackStatus,
                finalUrl = activeSsoLastUrl.ifBlank { current.url }
            )
        }
        ssoTimeoutRunnable = timeoutTask
        mainHandler.postDelayed(timeoutTask, next.timeoutMs.toLong())
        ssoWebView.loadUrl(next.url)
    }

    private fun finishActiveSsoTask(ok: Boolean, status: String, finalUrl: String) {
        val task = activeSsoTask ?: return
        activeSsoTask = null
        ssoSettleRunnable?.let { mainHandler.removeCallbacks(it) }
        ssoSettleRunnable = null
        ssoTimeoutRunnable?.let { mainHandler.removeCallbacks(it) }
        ssoTimeoutRunnable = null
        runCatching { CookieManager.getInstance().flush() }
        runCatching { ssoWebView.stopLoading() }
        if (ssoQueue.isEmpty() && !isDestroyed && !isFinishing) {
            runCatching { ssoWebView.loadUrl("about:blank") }
        }
        deliverBridgeResponse(
            task.reqId,
            JSONObject().apply {
                put("ok", ok)
                put("status", status)
                put("finalUrl", finalUrl.ifBlank { task.url })
                put("sawAuth", activeSsoSawAuth)
            }
        )
        startNextSsoTask()
    }

    private fun finishPortalBgTask(
        ok: Boolean,
        status: String,
        finalUrl: String,
        reused: Boolean = false
    ) {
        val task = activePortalBgTask ?: return
        activePortalBgTask = null
        portalBgSettleRunnable?.let { mainHandler.removeCallbacks(it) }
        portalBgSettleRunnable = null
        portalBgTimeoutRunnable?.let { mainHandler.removeCallbacks(it) }
        portalBgTimeoutRunnable = null
        runCatching { CookieManager.getInstance().flush() }
        deliverBridgeResponse(
            task.reqId,
            JSONObject().apply {
                put("ok", ok)
                put("status", status)
                put("finalUrl", finalUrl.ifBlank { task.url })
                put("sawAuth", activePortalBgSawAuth)
                put("reused", reused)
            }
        )
    }

    private fun setupOverlayButtons() {
        btnPortalBack.setOnClickListener {
            val curUrl = portalWebView.url.orEmpty()
            val curHost = runCatching { Uri.parse(curUrl).host }.getOrNull().orEmpty()
            val loggedIn =
                portalLoginActive &&
                    portalLoginSawAuthHost &&
                    isAllowedPortalHost(curHost) &&
                    !isAuthUrl(curUrl)
            closePortalOverlay(completedHost = curHost, loginCompleted = loggedIn)
        }
        btnPortalDone.setOnClickListener {
            val curUrl = portalWebView.url.orEmpty()
            val curHost = runCatching { Uri.parse(curUrl).host }.getOrNull().orEmpty()
            val loggedIn =
                (portalLoginActive || portalLoginSawAuthHost) &&
                    isAllowedPortalHost(curHost) &&
                    !isAuthUrl(curUrl)
            closePortalOverlay(completedHost = curHost, loginCompleted = loggedIn)
        }
        btnPortalReload.setOnClickListener {
            portalWebView.reload()
        }
    }

    private fun setupBackHandler() {
        onBackPressedDispatcher.addCallback(
            this,
            object : OnBackPressedCallback(true) {
                override fun handleOnBackPressed() {
                    if (portalOverlay.visibility == View.VISIBLE) {
                        if (portalWebView.canGoBack()) {
                            portalWebView.goBack()
                        } else {
                            val curUrl = portalWebView.url.orEmpty()
                            val curHost = runCatching { Uri.parse(curUrl).host }.getOrNull().orEmpty()
                            val loggedIn =
                                portalLoginActive &&
                                    portalLoginSawAuthHost &&
                                    isAllowedPortalHost(curHost) &&
                                    !isAuthUrl(curUrl)
                            closePortalOverlay(completedHost = curHost, loginCompleted = loggedIn)
                        }
                        return
                    }
                    consoleWebView.evaluateJavascript(
                        "Boolean(window.__riHandleBack && window.__riHandleBack())"
                    ) { value ->
                        if (value != "true") {
                            finish()
                        }
                    }
                }
            }
        )
    }

    private fun openPortalOverlay(url: String, mode: String, title: String) {
        val parsed = runCatching { Uri.parse(url) }.getOrNull() ?: return
        val scheme = parsed.scheme?.lowercase(Locale.US).orEmpty()
        if (scheme != "http" && scheme != "https") {
            return
        }
        val fallbackTitle = if (mode == "login") {
            "Đăng nhập cổng nội bộ FPT"
        } else {
            "Trang nội bộ FPT"
        }
        runOnUiThread {
            if (isDestroyed || isFinishing) {
                return@runOnUiThread
            }
            if (activePortalBgTask != null) {
                finishPortalBgTask(ok = false, status = "superseded", finalUrl = url)
            }
            portalAutoCloseRunnable?.let { mainHandler.removeCallbacks(it) }
            portalAutoCloseRunnable = null
            portalLoginActive = (mode == "login")
            var initialTargetHost = parsed.host.orEmpty()
            var sawAuthInitially = false
            if (portalLoginActive && isAuthHost(initialTargetHost)) {
                sawAuthInitially = true
                val redirectParam = parsed.getQueryParameter("redirect_uri").orEmpty()
                val redirectHost = runCatching { Uri.parse(redirectParam).host }.getOrNull().orEmpty()
                if (isAllowedPortalHost(redirectHost) && !isAuthHost(redirectHost)) {
                    initialTargetHost = redirectHost
                }
            }
            portalLoginTargetHost = initialTargetHost
            portalLoginSawAuthHost = sawAuthInitially
            tvPortalTitle.text = if (title.isNotBlank()) title else fallbackTitle
            tvPortalUrl.text = url
            portalProgress.visibility = View.VISIBLE
            portalProgress.progress = 15
            portalOverlay.visibility = View.VISIBLE
            ViewCompat.requestApplyInsets(rootContainer)
            portalWebView.loadUrl(url)
        }
    }

    private fun showPortalOverlayInternal(title: String) {
        runOnUiThread {
            if (isDestroyed || isFinishing) {
                return@runOnUiThread
            }
            portalAutoCloseRunnable?.let { mainHandler.removeCallbacks(it) }
            portalAutoCloseRunnable = null
            portalLoginActive = false
            portalLoginSawAuthHost = false
            val currentTitle = portalWebView.title?.trim().orEmpty()
            tvPortalTitle.text = when {
                title.isNotBlank() -> title
                currentTitle.isNotEmpty() -> currentTitle
                else -> "Trang nội bộ FPT"
            }
            tvPortalUrl.text = portalWebView.url.orEmpty()
            portalProgress.visibility = View.GONE
            portalOverlay.visibility = View.VISIBLE
            ViewCompat.requestApplyInsets(rootContainer)
        }
    }

    private fun hideSoftKeyboard(targetView: View?) {
        val view = targetView ?: currentFocus ?: rootContainer
        runCatching {
            val imm = getSystemService(Context.INPUT_METHOD_SERVICE) as? InputMethodManager
            imm?.hideSoftInputFromWindow(view.windowToken, 0)
        }
    }

    private fun closePortalOverlay(completedHost: String = "", loginCompleted: Boolean = false) {
        portalAutoCloseRunnable?.let { mainHandler.removeCallbacks(it) }
        portalAutoCloseRunnable = null
        portalLoginActive = false
        portalLoginTargetHost = ""
        portalLoginSawAuthHost = false
        if (portalOverlay.visibility != View.VISIBLE) {
            return
        }
        portalWebView.clearFocus()
        hideSoftKeyboard(portalWebView)
        portalOverlay.visibility = View.INVISIBLE
        CookieManager.getInstance().flush()
        consoleWebView.evaluateJavascript(
            "window.__riOnPortalBrowserClosed && window.__riOnPortalBrowserClosed(${JSONObject.quote(completedHost)}, ${if (loginCompleted) "true" else "false"});",
            null
        )
    }

    override fun onResume() {
        super.onResume()
        isActivityResumed = true
        val deferredPath = pendingDeferredPromptApkPath
        if (!deferredPath.isNullOrBlank() && !isDestroyed && !isFinishing) {
            val targetVer = pendingDeferredPromptVersion
            val targetCode = pendingDeferredPromptVersionCode
            pendingDeferredPromptApkPath = null
            pendingDeferredPromptVersion = ""
            pendingDeferredPromptVersionCode = 0L
            val apkFile = File(deferredPath)
            if (apkFile.isFile && verifyApkFileMatchesTarget(apkFile, targetVer).valid) {
                showDeferredInstallPrompt(apkFile, targetVer, targetCode)
            } else {
                runCatching { apkFile.delete() }
            }
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        if (!pendingPermissionApkPath.isNullOrBlank()) {
            outState.putString(STATE_PERM_APK_PATH, pendingPermissionApkPath)
            outState.putString(STATE_PERM_VERSION, pendingPermissionVersion)
            outState.putLong(STATE_PERM_VERSION_CODE, pendingPermissionVersionCode)
        }
    }

    override fun onPause() {
        isActivityResumed = false
        super.onPause()
    }

    override fun onDestroy() {
        isActivityResumed = false
        updateCancelled = true
        updateSessionCounter++
        updateInProgress = false
        runCatching { activeUpdateDialog?.dismiss() }
        activeUpdateDialog = null
        activeUpdateStatusText = null
        activeUpdateProgressBar = null
        mainHandler.removeCallbacksAndMessages(null)
        ssoQueue.clear()
        activeSsoTask = null
        activePortalBgTask = null
        httpExecutor.shutdownNow()
        pendingResponses.clear()
        runCatching {
            consoleWebView.removeJavascriptInterface("RemoteInsideNative")
            (consoleWebView.parent as? ViewGroup)?.removeView(consoleWebView)
            consoleWebView.destroy()
        }
        runCatching {
            (ssoWebView.parent as? ViewGroup)?.removeView(ssoWebView)
            ssoWebView.destroy()
        }
        runCatching {
            (portalWebView.parent as? ViewGroup)?.removeView(portalWebView)
            portalWebView.destroy()
        }
        super.onDestroy()
    }

    private fun isAllowedPortalHost(rawHost: String?): Boolean {
        return PortalRedirectPolicy.isFirstPartyPortalHost(rawHost)
    }

    private fun isAuthHost(rawHost: String?): Boolean {
        val host = rawHost?.trim()?.lowercase(Locale.US).orEmpty()
        if (host.isEmpty()) return false
        if (host == "iam.fpt.net" ||
            host.endsWith(".iam.fpt.net") ||
            host == "login.microsoftonline.com" ||
            host == "login.microsoft.com" ||
            host == "login.live.com" ||
            host.endsWith(".microsoftonline.com")
        ) {
            return true
        }
        return AUTH_HOST_PREFIX_RE.containsMatchIn(host)
    }

    private fun isLoginPath(rawPath: String?): Boolean {
        val path = rawPath.orEmpty()
        return LOGIN_PATH_RE.containsMatchIn(path)
    }

    private fun isAuthUrl(rawUrl: String?): Boolean {
        if (rawUrl.isNullOrBlank()) return false
        val uri = runCatching { Uri.parse(rawUrl) }.getOrNull() ?: return false
        return isAuthHost(uri.host) || isLoginPath(uri.path)
    }

    private fun isTargetPortalUrl(rawUrl: String?, targetHost: String): Boolean {
        if (rawUrl.isNullOrBlank() || targetHost.isBlank()) return false
        val uri = runCatching { Uri.parse(rawUrl) }.getOrNull() ?: return false
        val host = uri.host?.trim()?.lowercase(Locale.US).orEmpty()
        val expected = targetHost.trim().lowercase(Locale.US)
        val hostMatches = host == expected || host.endsWith(".$expected")
        return hostMatches && !isAuthHost(host) && !isLoginPath(uri.path)
    }

    private fun extractRadiusAccessToken(cookieManager: CookieManager): String {
        val rawCookies = listOf(
            "http://radius-portal.fpt.net/",
            "https://radius-portal.fpt.net/"
        ).mapNotNull { cookieManager.getCookie(it) }
            .joinToString("; ")
        if (rawCookies.isBlank()) return ""
        for (part in rawCookies.split(";")) {
            val idx = part.indexOf('=')
            if (idx <= 0) continue
            val name = part.substring(0, idx).trim()
            if (name == "accesstoken_iam_radius") {
                val rawVal = part.substring(idx + 1).trim().trim('"')
                if (rawVal.isNotEmpty()) {
                    return runCatching { Uri.decode(rawVal) }.getOrDefault(rawVal).trim()
                }
            }
        }
        return ""
    }

    private fun deliverBridgeResponse(reqId: String, resultJson: JSONObject) {
        pendingResponses[reqId] = resultJson.toString()
        runOnUiThread {
            if (!isDestroyed && !isFinishing) {
                consoleWebView.evaluateJavascript(
                    "window.__riNativeResolve && window.__riNativeResolve(${JSONObject.quote(reqId)});",
                    null
                )
            }
        }
    }

    private fun parseCharset(contentType: String?): Charset {
        if (!contentType.isNullOrBlank()) {
            val match = Regex("""charset\s*=\s*["']?([A-Za-z0-9._-]+)""", RegexOption.IGNORE_CASE)
                .find(contentType)
            if (match != null) {
                val charsetName = match.groupValues[1]
                runCatching { return Charset.forName(charsetName) }
            }
        }
        return Charsets.UTF_8
    }

    private fun readStreamText(stream: InputStream?, contentType: String?): String {
        if (stream == null) return ""
        val charset = parseCharset(contentType)
        val buffer = ByteArray(8192)
        val out = ByteArrayOutputStream()
        var total = 0
        stream.use { input ->
            while (true) {
                val read = input.read(buffer)
                if (read <= 0) break
                val allowed = minOf(read, MAX_RESPONSE_BYTES - total)
                if (allowed > 0) {
                    out.write(buffer, 0, allowed)
                    total += allowed
                }
                if (total >= MAX_RESPONSE_BYTES) break
            }
        }
        return out.toString(charset.name())
    }

    private fun executeHttpRequest(reqId: String, payload: JSONObject) {
        val initialUrl = payload.optString("url", "")
        var currentUrl = initialUrl
        var currentMethod = payload.optString("method", "GET")
            .trim()
            .uppercase(Locale.US)
            .ifEmpty { "GET" }
        val rawData = if (payload.isNull("data")) null else payload.optString("data", "")
        var currentBody: String? = rawData
        val timeoutMs = payload.optInt("timeout", 15000).coerceIn(1000, 60000)
        val headerObj = payload.optJSONObject("headers")
        val useRadiusBearer = payload.optBoolean("useRadiusBearer", false)

        val initialUri = runCatching { Uri.parse(initialUrl) }.getOrNull()
        val initialScheme = initialUri?.scheme?.lowercase(Locale.US).orEmpty()
        if (initialUri == null ||
            (initialScheme != "http" && initialScheme != "https") ||
            !isAllowedPortalHost(initialUri.host)
        ) {
            deliverBridgeResponse(
                reqId,
                JSONObject().apply {
                    put("ok", false)
                    put("status", 0)
                    put("finalUrl", initialUrl)
                    put("responseText", "")
                    put("responseHeaders", "")
                    put("error", "INVALID_OR_DISALLOWED_URL")
                }
            )
            return
        }

        val cookieManager = CookieManager.getInstance()
        var cookiesUpdated = false
        var crossedOrigin = false
        val customHeaders = LinkedHashMap<String, String>()
        if (headerObj != null) {
            val keys = headerObj.keys()
            while (keys.hasNext()) {
                val key = keys.next()
                customHeaders[key] = headerObj.optString(key, "")
            }
        }

        try {
            var hop = 0
            while (hop <= MAX_REDIRECTS) {
                val hopUri = Uri.parse(currentUrl)
                val hopScheme = hopUri.scheme?.lowercase(Locale.US).orEmpty()
                if (hopScheme != "http" && hopScheme != "https") {
                    if (cookiesUpdated) {
                        runCatching { cookieManager.flush() }
                    }
                    deliverBridgeResponse(
                        reqId,
                        JSONObject().apply {
                            put("ok", false)
                            put("status", 0)
                            put("finalUrl", currentUrl)
                            put("responseText", "")
                            put("responseHeaders", "")
                            put("error", "UNSUPPORTED_REDIRECT_SCHEME")
                        }
                    )
                    return
                }
                if (!PortalRedirectPolicy.isAllowedRedirectHost(hopUri.host)) {
                    if (cookiesUpdated) {
                        runCatching { cookieManager.flush() }
                    }
                    deliverBridgeResponse(
                        reqId,
                        JSONObject().apply {
                            put("ok", false)
                            put("status", 0)
                            put("finalUrl", currentUrl)
                            put("responseText", "")
                            put("responseHeaders", "")
                            put("error", "REDIRECT_HOST_BLOCKED")
                        }
                    )
                    return
                }

                val conn = (URL(currentUrl).openConnection() as HttpURLConnection).apply {
                    instanceFollowRedirects = false
                    connectTimeout = timeoutMs
                    readTimeout = timeoutMs
                    requestMethod = currentMethod
                    doInput = true
                }

                try {
                    val safeHeaders = PortalRedirectPolicy.filterRequestHeaders(
                        customHeaders,
                        crossOrigin = crossedOrigin
                    )
                    var hasUserAgent = false
                    for ((key, value) in safeHeaders) {
                        if (key.equals("user-agent", ignoreCase = true)) {
                            hasUserAgent = true
                        }
                        conn.setRequestProperty(key, value)
                    }

                    if (!hasUserAgent && webViewUserAgent.isNotEmpty()) {
                        conn.setRequestProperty("User-Agent", webViewUserAgent)
                    }

                    val cookies = cookieManager.getCookie(currentUrl)
                    if (!cookies.isNullOrEmpty()) {
                        conn.setRequestProperty("Cookie", cookies)
                    }

                    if (!crossedOrigin &&
                        useRadiusBearer &&
                        hopUri.host.equals("radius-apigateway.fpt.net", ignoreCase = true)
                    ) {
                        val radiusToken = extractRadiusAccessToken(cookieManager)
                        if (radiusToken.isBlank()) {
                            deliverBridgeResponse(
                                reqId,
                                JSONObject().apply {
                                    put("ok", false)
                                    put("status", 401)
                                    put("finalUrl", currentUrl)
                                    put("responseText", "")
                                    put("responseHeaders", "")
                                    put("error", "RADIUS_TOKEN_MISSING")
                                }
                            )
                            return
                        }
                        conn.setRequestProperty("Authorization", "Bearer $radiusToken")
                    }

                    val sendsBody = currentMethod == "POST" ||
                        currentMethod == "PUT" ||
                        currentMethod == "PATCH"
                    val bodyToSend = currentBody
                    if (sendsBody && bodyToSend != null) {
                        val bodyBytes = bodyToSend.toByteArray(Charsets.UTF_8)
                        conn.doOutput = true
                        conn.setFixedLengthStreamingMode(bodyBytes.size)
                        conn.outputStream.use { os ->
                            os.write(bodyBytes)
                        }
                    } else if (sendsBody) {
                        conn.doOutput = true
                        conn.setFixedLengthStreamingMode(0)
                    }

                    val statusCode = conn.responseCode
                    val headerMap = conn.headerFields
                    for ((key, values) in headerMap) {
                        if (key != null &&
                            (key.equals("set-cookie", ignoreCase = true) ||
                                key.equals("set-cookie2", ignoreCase = true)) &&
                            values != null
                        ) {
                            for (cookieVal in values) {
                                if (!cookieVal.isNullOrBlank()) {
                                    cookieManager.setCookie(currentUrl, cookieVal)
                                    cookiesUpdated = true
                                }
                            }
                        }
                    }

                    if (statusCode in REDIRECT_STATUS_CODES) {
                        val location = conn.getHeaderField("Location")
                        if (!location.isNullOrBlank() && hop < MAX_REDIRECTS) {
                            val decision = PortalRedirectPolicy.evaluateRedirect(
                                currentUrl = currentUrl,
                                locationHeader = location,
                                statusCode = statusCode,
                                currentMethod = currentMethod,
                                hasBody = !currentBody.isNullOrEmpty()
                            )
                            if (!decision.allowed) {
                                if (cookiesUpdated) {
                                    runCatching { cookieManager.flush() }
                                }
                                deliverBridgeResponse(
                                    reqId,
                                    JSONObject().apply {
                                        put("ok", false)
                                        put("status", 0)
                                        put("finalUrl", decision.resolvedUrl.ifEmpty { currentUrl })
                                        put("responseText", "")
                                        put("responseHeaders", "")
                                        put("error", decision.errorCode.ifEmpty { "REDIRECT_BLOCKED" })
                                    }
                                )
                                return
                            }
                            if (decision.crossOrigin) {
                                crossedOrigin = true
                            }
                            currentUrl = decision.resolvedUrl
                            currentMethod = decision.nextMethod
                            if (!decision.keepBody) {
                                currentBody = null
                            }
                            hop++
                            continue
                        }
                    }

                    if (cookiesUpdated) {
                        cookieManager.flush()
                    }

                    val rawHeaders = StringBuilder()
                    for ((key, values) in headerMap) {
                        if (key == null || values == null) continue
                        for (v in values) {
                            rawHeaders.append(key).append(": ").append(v).append("\r\n")
                        }
                    }

                    val stream = if (statusCode >= 400) {
                        conn.errorStream ?: runCatching { conn.inputStream }.getOrNull()
                    } else {
                        runCatching { conn.inputStream }.getOrNull()
                    }
                    val bodyText = readStreamText(stream, conn.contentType)

                    deliverBridgeResponse(
                        reqId,
                        JSONObject().apply {
                            put("ok", statusCode in 200..399)
                            put("status", statusCode)
                            put("finalUrl", conn.url?.toString() ?: currentUrl)
                            put("responseText", bodyText)
                            put("responseHeaders", rawHeaders.toString())
                        }
                    )
                    return
                } finally {
                    conn.disconnect()
                }
            }

            deliverBridgeResponse(
                reqId,
                JSONObject().apply {
                    put("ok", false)
                    put("status", 0)
                    put("finalUrl", currentUrl)
                    put("responseText", "")
                    put("responseHeaders", "")
                    put("error", "TOO_MANY_REDIRECTS")
                }
            )
        } catch (err: Exception) {
            if (cookiesUpdated) {
                runCatching { cookieManager.flush() }
            }
            val errType = if (err is java.net.SocketTimeoutException) "TIMEOUT" else "NETWORK_ERROR"
            deliverBridgeResponse(
                reqId,
                JSONObject().apply {
                    put("ok", false)
                    put("status", 0)
                    put("finalUrl", currentUrl)
                    put("responseText", "")
                    put("responseHeaders", "")
                    put("error", errType)
                }
            )
        }
    }

    private fun getUpdatesDir(): File = File(filesDir, "updates")

    private fun getUpdateStagingDir(): File = File(getUpdatesDir(), "staging")

    private fun getPackageInfoCompat(flags: Int): PackageInfo? {
        return runCatching {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                packageManager.getPackageInfo(
                    packageName,
                    PackageManager.PackageInfoFlags.of(flags.toLong())
                )
            } else {
                @Suppress("DEPRECATION")
                packageManager.getPackageInfo(packageName, flags)
            }
        }.getOrNull()
    }

    private fun getArchivePackageInfoCompat(apkPath: String, flags: Int): PackageInfo? {
        return runCatching {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                packageManager.getPackageArchiveInfo(
                    apkPath,
                    PackageManager.PackageInfoFlags.of(flags.toLong())
                )
            } else {
                @Suppress("DEPRECATION")
                packageManager.getPackageArchiveInfo(apkPath, flags)
            }
        }.getOrNull()
    }

    private fun getInstalledAppVersionName(): String {
        return getPackageInfoCompat(0)?.versionName?.takeIf { it.isNotBlank() } ?: "0.10.0"
    }

    private fun getInstalledAppVersionCode(): Long {
        val info = getPackageInfoCompat(0) ?: return 0L
        return PackageInfoCompat.getLongVersionCode(info)
    }

    private fun getSigningCertFlag(): Int {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            PackageManager.GET_SIGNING_CERTIFICATES
        } else {
            @Suppress("DEPRECATION")
            PackageManager.GET_SIGNATURES
        }
    }

    private fun extractSigningCertSha256s(pkgInfo: PackageInfo?): Set<String> {
        if (pkgInfo == null) return emptySet()
        val rawSigs: Array<Signature>? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            pkgInfo.signingInfo?.let { info ->
                info.apkContentsSigners ?: info.signingCertificateHistory
            }
        } else {
            @Suppress("DEPRECATION")
            pkgInfo.signatures
        }
        if (rawSigs == null || rawSigs.isEmpty()) return emptySet()
        return rawSigs.map { AppUpdatePolicy.sha256Hex(it.toByteArray()) }.toSet()
    }

    private fun verifyApkFileMatchesTarget(
        apkFile: File,
        expectedVersionName: String
    ): ArchiveValidationResult {
        if (!apkFile.isFile || apkFile.length() <= 0L || apkFile.length() > AppUpdatePolicy.MAX_APK_BYTES) {
            return ArchiveValidationResult(valid = false, errorCode = "INVALID_ARCHIVE_FILE")
        }
        val signFlag = getSigningCertFlag()
        val installedInfo = getPackageInfoCompat(signFlag)
            ?: return ArchiveValidationResult(valid = false, errorCode = "INSTALLED_PACKAGE_INFO_MISSING")
        val archiveInfo = getArchivePackageInfoCompat(apkFile.absolutePath, signFlag)
            ?: return ArchiveValidationResult(valid = false, errorCode = "ARCHIVE_PARSE_FAILED")
        return AppUpdatePolicy.validateDownloadedArchive(
            expectedPackageName = packageName,
            installedVersionCode = PackageInfoCompat.getLongVersionCode(installedInfo),
            installedCertSha256s = extractSigningCertSha256s(installedInfo),
            expectedVersionName = expectedVersionName,
            archivePackageName = archiveInfo.packageName,
            archiveVersionCode = PackageInfoCompat.getLongVersionCode(archiveInfo),
            archiveVersionName = archiveInfo.versionName,
            archiveCertSha256s = extractSigningCertSha256s(archiveInfo)
        )
    }

    private fun cleanupUpdateArtifactsOnStartup() {
        val prefs = getSharedPreferences(UPDATE_PREFS_NAME, Context.MODE_PRIVATE)
        val installedCode = getInstalledAppVersionCode()
        val installedName = getInstalledAppVersionName()
        val pendingPath = prefs.getString(PREF_PENDING_APK_PATH, null)
        val pendingCode = prefs.getLong(PREF_PENDING_TARGET_VERSION_CODE, 0L)
        var deletedPendingApk = false

        when (AppUpdatePolicy.evaluatePendingCleanup(installedCode, pendingCode, pendingPath)) {
            PendingCleanupAction.DELETE_AND_CLEAR -> {
                val pendingFile = pendingPath?.let { File(it) }
                val updatesCanonical = runCatching { getUpdatesDir().canonicalPath }.getOrNull().orEmpty()
                val pendingCanonical = runCatching { pendingFile?.canonicalPath }.getOrNull().orEmpty()
                val insideUpdatesDir = pendingFile != null &&
                    updatesCanonical.isNotEmpty() &&
                    pendingCanonical.startsWith("$updatesCanonical${File.separator}")
                val existedBefore = insideUpdatesDir && pendingFile?.exists() == true
                val deleteSucceeded = if (existedBefore && pendingFile != null) {
                    runCatching { pendingFile.delete() }.getOrDefault(false)
                } else {
                    false
                }
                deletedPendingApk = existedBefore && deleteSucceeded
                if (AppUpdatePolicy.evaluateCleanupPreferenceDisposition(existedBefore, deleteSucceeded)) {
                    prefs.edit()
                        .remove(PREF_PENDING_APK_PATH)
                        .remove(PREF_PENDING_TARGET_VERSION)
                        .remove(PREF_PENDING_TARGET_VERSION_CODE)
                        .apply()
                }
            }
            PendingCleanupAction.CLEAR_RECORD_ONLY -> {
                prefs.edit()
                    .remove(PREF_PENDING_APK_PATH)
                    .remove(PREF_PENDING_TARGET_VERSION)
                    .remove(PREF_PENDING_TARGET_VERSION_CODE)
                    .apply()
            }
            PendingCleanupAction.KEEP_PENDING, PendingCleanupAction.NONE -> Unit
        }

        val activePendingFileName = prefs.getString(PREF_PENDING_APK_PATH, null)
            ?.let { File(it).name }
        val hasActiveStaging = activeProcessStagingDirs.isNotEmpty()
        val stagingDir = getUpdateStagingDir()
        if (stagingDir.isDirectory && !hasActiveStaging) {
            stagingDir.listFiles()?.forEach { entry ->
                if (!activeProcessStagingDirs.contains(entry.name) &&
                    AppUpdatePolicy.shouldDeleteUpdateDirectoryEntry(
                        fileName = entry.name,
                        isStagingTemp = true,
                        installedVersionCode = installedCode,
                        activePendingFileName = activePendingFileName,
                        hasActiveDownloadSession = activeProcessStagingDirs.isNotEmpty()
                    )
                ) {
                    runCatching { entry.deleteRecursively() }
                }
            }
        }
        val updatesDir = getUpdatesDir()
        if (updatesDir.isDirectory) {
            updatesDir.listFiles()?.forEach { entry ->
                if (entry.name == "staging") return@forEach
                if (entry.isDirectory || AppUpdatePolicy.shouldDeleteUpdateDirectoryEntry(
                        fileName = entry.name,
                        isStagingTemp = false,
                        installedVersionCode = installedCode,
                        activePendingFileName = activePendingFileName
                    )
                ) {
                    runCatching { entry.deleteRecursively() }
                }
            }
        }

        if (deletedPendingApk) {
            mainHandler.post {
                if (!isDestroyed && !isFinishing) {
                    Toast.makeText(
                        this,
                        "Đã cập nhật v$installedName và xóa file cài đặt tạm.",
                        Toast.LENGTH_SHORT
                    ).show()
                }
            }
        }
    }

    private fun isUpdateSessionActive(sessionId: Long): Boolean {
        return !updateCancelled && updateSessionCounter == sessionId && !isDestroyed && !isFinishing
    }

    private fun dismissActiveUpdateDialog() {
        runCatching { activeUpdateDialog?.dismiss() }
        activeUpdateDialog = null
        activeUpdateStatusText = null
        activeUpdateProgressBar = null
    }

    private fun showUpdateProgressDialog(sessionId: Long) {
        dismissActiveUpdateDialog()
        val pad = (20 * resources.displayMetrics.density).toInt()
        val container = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(pad, pad, pad, pad / 2)
        }
        val statusView = TextView(this).apply {
            text = "Đang kiểm tra bản cập nhật mới…"
            textSize = 14f
        }
        val progressBar = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply {
            isIndeterminate = true
            max = 100
            progress = 0
            setPadding(0, pad / 2, 0, 0)
        }
        container.addView(statusView)
        container.addView(progressBar)

        val dialog = AlertDialog.Builder(this)
            .setTitle("Cập nhật Remote Inside")
            .setView(container)
            .setCancelable(false)
            .setNegativeButton("Hủy") { d, _ ->
                updateCancelled = true
                if (updateSessionCounter == sessionId) {
                    updateSessionCounter++
                    updateInProgress = false
                }
                activeUpdateDialog = null
                activeUpdateStatusText = null
                activeUpdateProgressBar = null
                d.dismiss()
            }
            .create()
        activeUpdateDialog = dialog
        activeUpdateStatusText = statusView
        activeUpdateProgressBar = progressBar
        dialog.show()
    }

    private fun updateProgressDialogUi(sessionId: Long, message: String, percent: Int?) {
        runOnUiThread {
            if (!isUpdateSessionActive(sessionId)) return@runOnUiThread
            activeUpdateStatusText?.text = message
            val bar = activeUpdateProgressBar ?: return@runOnUiThread
            if (percent == null) {
                bar.isIndeterminate = true
            } else {
                bar.isIndeterminate = false
                bar.progress = percent.coerceIn(0, 100)
            }
        }
    }

    private fun showUpdateInfoDialog(
        title: String,
        message: String,
        includeReleasesFallback: Boolean
    ) {
        if (isDestroyed || isFinishing) return
        dismissActiveUpdateDialog()
        val builder = AlertDialog.Builder(this)
            .setTitle(title)
            .setMessage(message)
            .setPositiveButton("Đóng", null)
        if (includeReleasesFallback) {
            builder.setNeutralButton("Mở GitHub Releases") { _, _ ->
                openTrustedReleasesPage()
            }
        }
        val dialog = builder.create()
        activeUpdateDialog = dialog
        dialog.show()
    }

    private fun openTrustedReleasesPage() {
        val uri = Uri.parse(AppUpdatePolicy.RELEASES_PAGE_URL)
        try {
            startActivity(Intent(Intent.ACTION_VIEW, uri))
        } catch (_: ActivityNotFoundException) {
            Toast.makeText(this, "Không tìm thấy trình duyệt trên máy.", Toast.LENGTH_SHORT).show()
        }
    }

    private fun queueDeferredInstallPrompt(
        apkFile: File,
        targetVersion: String,
        targetVersionCode: Long
    ) {
        pendingDeferredPromptApkPath = apkFile.absolutePath
        pendingDeferredPromptVersion = targetVersion
        pendingDeferredPromptVersionCode = targetVersionCode
    }

    private fun showDeferredInstallPrompt(
        apkFile: File,
        targetVersion: String,
        targetVersionCode: Long
    ) {
        if (isDestroyed || isFinishing) return
        dismissActiveUpdateDialog()
        val dialog = AlertDialog.Builder(this)
            .setTitle("Bản mới v$targetVersion đã sẵn sàng")
            .setMessage("File APK đã tải về và xác thực chữ ký xong. Bạn muốn mở trình cài đặt ngay bây giờ không?")
            .setNegativeButton("Để sau", null)
            .setPositiveButton("Cài đặt ngay") { _, _ ->
                proceedWithInstallPermissionAndLaunch(apkFile, targetVersion, targetVersionCode)
            }
            .create()
        activeUpdateDialog = dialog
        dialog.show()
    }

    private fun proceedWithInstallPermissionAndLaunch(
        apkFile: File,
        targetVersion: String,
        targetVersionCode: Long
    ) {
        if (isDestroyed || isFinishing) return
        if (!apkFile.isFile || !verifyApkFileMatchesTarget(apkFile, targetVersion).valid) {
            runCatching { apkFile.delete() }
            showUpdateInfoDialog(
                title = "Cập nhật không hợp lệ",
                message = "File APK tạm không hợp lệ hoặc đã bị thay đổi.",
                includeReleasesFallback = false
            )
            return
        }
        if (!isActivityResumed) {
            queueDeferredInstallPrompt(apkFile, targetVersion, targetVersionCode)
            return
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
            !packageManager.canRequestPackageInstalls()
        ) {
            pendingPermissionApkPath = apkFile.absolutePath
            pendingPermissionVersion = targetVersion
            pendingPermissionVersionCode = targetVersionCode
            dismissActiveUpdateDialog()
            val dialog = AlertDialog.Builder(this)
                .setTitle("Cần cấp quyền cài đặt")
                .setMessage(
                    "Android yêu cầu bật quyền 'Cho phép từ nguồn này' cho Remote Inside để cài bản v$targetVersion."
                )
                .setNegativeButton("Để sau") { _, _ ->
                    pendingPermissionApkPath = null
                    pendingPermissionVersion = ""
                    pendingPermissionVersionCode = 0L
                }
                .setPositiveButton("Mở cài đặt") { _, _ ->
                    try {
                        val settingsIntent = Intent(
                            Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                            Uri.parse("package:$packageName")
                        )
                        unknownSourcesLauncher.launch(settingsIntent)
                    } catch (_: Exception) {
                        pendingPermissionApkPath = null
                        showUpdateInfoDialog(
                            title = "Không mở được cài đặt",
                            message = "Vui lòng tự bật quyền 'Cài đặt ứng dụng không xác định' cho Remote Inside trong Cài đặt máy.",
                            includeReleasesFallback = false
                        )
                    }
                }
                .create()
            activeUpdateDialog = dialog
            dialog.show()
            return
        }
        launchApkInstallerIntent(apkFile, targetVersion, targetVersionCode)
    }

    private fun launchApkInstallerIntent(
        apkFile: File,
        targetVersion: String,
        targetVersionCode: Long
    ) {
        if (isDestroyed || isFinishing) return
        if (!isActivityResumed) {
            queueDeferredInstallPrompt(apkFile, targetVersion, targetVersionCode)
            return
        }
        if (!apkFile.isFile || !verifyApkFileMatchesTarget(apkFile, targetVersion).valid) {
            runCatching { apkFile.delete() }
            showUpdateInfoDialog(
                title = "Cập nhật không hợp lệ",
                message = "File APK tạm không còn hợp lệ.",
                includeReleasesFallback = false
            )
            return
        }
        try {
            val contentUri = FileProvider.getUriForFile(
                this,
                "$packageName.fileprovider",
                apkFile
            )
            val installIntent = Intent(Intent.ACTION_VIEW).apply {
                setDataAndType(contentUri, "application/vnd.android.package-archive")
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            apkInstallLauncher.launch(installIntent)
        } catch (_: Exception) {
            showUpdateInfoDialog(
                title = "Không mở được trình cài đặt",
                message = "Thiết bị không mở được trình cài gói APK cho bản v$targetVersion.",
                includeReleasesFallback = true
            )
        }
    }

    private fun startAppUpdateCheckFlow() {
        if (updateInProgress) {
            Toast.makeText(this, "Đang kiểm tra hoặc tải bản cập nhật…", Toast.LENGTH_SHORT).show()
            return
        }
        val sessionId = ++updateSessionCounter
        updateCancelled = false
        updateInProgress = true
        pendingDeferredPromptApkPath = null
        showUpdateProgressDialog(sessionId)

        val currentVersion = getInstalledAppVersionName()
        httpExecutor.execute {
            try {
                runAppUpdateCheckWorker(sessionId, currentVersion)
            } catch (err: Exception) {
                if (!isUpdateSessionActive(sessionId)) return@execute
                val detail = when (err) {
                    is java.net.SocketTimeoutException -> "Hết thời gian kết nối tới GitHub."
                    else -> err.message?.takeIf { it.isNotBlank() } ?: "Lỗi mạng hoặc máy chủ GitHub."
                }
                runOnUiThread {
                    if (!isUpdateSessionActive(sessionId)) return@runOnUiThread
                    updateInProgress = false
                    showUpdateInfoDialog(
                        title = "Không kiểm tra được bản mới",
                        message = detail,
                        includeReleasesFallback = true
                    )
                }
            }
        }
    }

    private fun readMetadataJsonStrict(stream: InputStream?, contentType: String?): String? {
        if (stream == null) return null
        val charset = parseCharset(contentType)
        val buffer = ByteArray(8192)
        val out = ByteArrayOutputStream()
        var total = 0
        stream.use { input ->
            while (true) {
                val read = input.read(buffer)
                if (read <= 0) break
                total += read
                if (total > AppUpdatePolicy.MAX_METADATA_BYTES) {
                    return null
                }
                out.write(buffer, 0, read)
            }
        }
        return out.toString(charset.name())
    }

    private fun openTrustedUpdateConnection(
        initialUrl: String,
        isMetadataRequest: Boolean,
        readTimeoutMs: Int
    ): HttpURLConnection {
        val initialAllowed = if (isMetadataRequest) {
            AppUpdatePolicy.isTrustedMetadataUrl(initialUrl)
        } else {
            AppUpdatePolicy.isTrustedDownloadUrl(initialUrl, isInitialAssetUrl = true)
        }
        if (!initialAllowed) {
            throw SecurityException("URL cập nhật không nằm trong danh sách tin cậy.")
        }

        var currentUrl = initialUrl
        var hop = 0
        while (hop <= AppUpdatePolicy.MAX_REDIRECTS) {
            val conn = (URL(currentUrl).openConnection() as HttpURLConnection).apply {
                instanceFollowRedirects = false
                connectTimeout = 15000
                readTimeout = readTimeoutMs
                requestMethod = "GET"
                doInput = true
                useCaches = false
                setRequestProperty("User-Agent", "RemoteInside-Android/${getInstalledAppVersionName()}")
                if (isMetadataRequest) {
                    setRequestProperty("Accept", "application/vnd.github+json")
                }
            }
            val status = conn.responseCode
            if (status in REDIRECT_STATUS_CODES) {
                val location = conn.getHeaderField("Location")
                conn.disconnect()
                if (hop >= AppUpdatePolicy.MAX_REDIRECTS) {
                    throw IllegalStateException("Quá nhiều chuyển hướng khi tải bản cập nhật.")
                }
                val decision = AppUpdatePolicy.evaluateUpdateRedirect(
                    currentUrl = currentUrl,
                    locationHeader = location,
                    statusCode = status,
                    isMetadataRequest = isMetadataRequest
                )
                if (!decision.allowed) {
                    throw SecurityException("Chuyển hướng cập nhật bị chặn (${decision.errorCode}).")
                }
                currentUrl = decision.resolvedUrl
                hop++
                continue
            }
            return conn
        }
        throw IllegalStateException("Quá nhiều chuyển hướng khi tải bản cập nhật.")
    }

    private fun runAppUpdateCheckWorker(sessionId: Long, currentVersion: String) {
        val metaConn = openTrustedUpdateConnection(
            initialUrl = AppUpdatePolicy.LATEST_RELEASE_API_URL,
            isMetadataRequest = true,
            readTimeoutMs = 20000
        )
        val selection: ReleaseSelectionResult
        try {
            val code = metaConn.responseCode
            if (code !in 200..299) {
                throw IllegalStateException("GitHub trả mã HTTP $code khi kiểm tra bản mới.")
            }
            val rawBody = readMetadataJsonStrict(
                metaConn.inputStream,
                metaConn.contentType
            ) ?: throw IllegalStateException("Phản hồi từ GitHub vượt giới hạn hoặc rỗng.")
            val json = JSONObject(rawBody)
            val assetsArr = json.optJSONArray("assets") ?: JSONArray()
            val assets = ArrayList<ReleaseAssetInfo>(assetsArr.length())
            for (i in 0 until assetsArr.length()) {
                val obj = assetsArr.optJSONObject(i) ?: continue
                assets.add(
                    ReleaseAssetInfo(
                        name = obj.optString("name", ""),
                        downloadUrl = obj.optString("browser_download_url", ""),
                        sizeBytes = obj.optLong("size", -1L)
                    )
                )
            }
            selection = AppUpdatePolicy.selectLatestReleaseUpdate(
                currentVersionName = currentVersion,
                tagName = json.optString("tag_name", ""),
                isDraft = json.optBoolean("draft", false),
                isPrerelease = json.optBoolean("prerelease", false),
                assets = assets
            )
        } finally {
            metaConn.disconnect()
        }

        if (!isUpdateSessionActive(sessionId)) return

        when (selection.outcome) {
            ReleaseCheckOutcome.UP_TO_DATE -> {
                runOnUiThread {
                    if (!isUpdateSessionActive(sessionId)) return@runOnUiThread
                    updateInProgress = false
                    showUpdateInfoDialog(
                        title = "Đang dùng bản mới nhất",
                        message = "Phiên bản hiện tại v$currentVersion đã là bản mới nhất.",
                        includeReleasesFallback = false
                    )
                }
                return
            }
            ReleaseCheckOutcome.IGNORED_RELEASE, ReleaseCheckOutcome.INVALID_RELEASE -> {
                runOnUiThread {
                    if (!isUpdateSessionActive(sessionId)) return@runOnUiThread
                    updateInProgress = false
                    showUpdateInfoDialog(
                        title = "Chưa có gói APK phù hợp",
                        message = "Chưa tìm thấy gói release APK hợp lệ (${selection.errorCode}).",
                        includeReleasesFallback = true
                    )
                }
                return
            }
            ReleaseCheckOutcome.UPDATE_AVAILABLE -> Unit
        }

        val updatesDir = getUpdatesDir().apply { mkdirs() }
        val stagingDir = getUpdateStagingDir().apply { mkdirs() }
        val targetFile = File(updatesDir, selection.assetName)
        val prefs = getSharedPreferences(UPDATE_PREFS_NAME, Context.MODE_PRIVATE)

        if (targetFile.isFile &&
            targetFile.length() == selection.sizeBytes &&
            verifyApkFileMatchesTarget(targetFile, selection.targetVersion).valid
        ) {
            val archiveCode = getArchivePackageInfoCompat(targetFile.absolutePath, 0)
                ?.let { PackageInfoCompat.getLongVersionCode(it) }
                ?: selection.expectedVersionCode
            prefs.edit()
                .putString(PREF_PENDING_APK_PATH, targetFile.absolutePath)
                .putString(PREF_PENDING_TARGET_VERSION, selection.targetVersion)
                .putLong(PREF_PENDING_TARGET_VERSION_CODE, archiveCode)
                .apply()
            runOnUiThread {
                if (!isUpdateSessionActive(sessionId)) return@runOnUiThread
                updateInProgress = false
                dismissActiveUpdateDialog()
                proceedWithInstallPermissionAndLaunch(
                    targetFile,
                    selection.targetVersion,
                    archiveCode
                )
            }
            return
        }

        val stagingId = "s-${UUID.randomUUID()}"
        activeProcessStagingDirs.add(stagingId)
        val sessionStagingDir = File(stagingDir, stagingId).apply { mkdirs() }
        val partFile = File(sessionStagingDir, "${selection.assetName}.download")
        val stagedApkFile = File(sessionStagingDir, selection.assetName)

        try {
            updateProgressDialogUi(
                sessionId = sessionId,
                message = "Tìm thấy bản mới v${selection.targetVersion}. Đang tải APK…",
                percent = 0
            )
            val dlConn = openTrustedUpdateConnection(
                initialUrl = selection.downloadUrl,
                isMetadataRequest = false,
                readTimeoutMs = 45000
            )
            var totalRead = 0L
            try {
                val status = dlConn.responseCode
                if (status !in 200..299) {
                    throw IllegalStateException("Tải APK thất bại (HTTP $status).")
                }
                val contentLength = dlConn.contentLengthLong
                if (contentLength > AppUpdatePolicy.MAX_APK_BYTES ||
                    (contentLength > 0L && contentLength != selection.sizeBytes)
                ) {
                    throw IllegalStateException("Kích thước APK tải về không khớp thông tin phát hành.")
                }

                val buffer = ByteArray(16384)
                var lastUiUpdateMs = 0L
                var lastPct = -1
                dlConn.inputStream.use { input ->
                    FileOutputStream(partFile).use { output ->
                        while (true) {
                            if (!isUpdateSessionActive(sessionId) || Thread.currentThread().isInterrupted) {
                                throw InterruptedException("Cancelled")
                            }
                            val read = input.read(buffer)
                            if (read <= 0) break
                            totalRead += read
                            if (totalRead > AppUpdatePolicy.MAX_APK_BYTES || totalRead > selection.sizeBytes) {
                                throw IllegalStateException("File APK vượt quá kích thước dự kiến.")
                            }
                            output.write(buffer, 0, read)
                            val pct = if (selection.sizeBytes > 0L) {
                                ((totalRead * 100L) / selection.sizeBytes).toInt().coerceIn(0, 100)
                            } else {
                                0
                            }
                            val now = System.currentTimeMillis()
                            if (pct != lastPct && (pct == 100 || now - lastUiUpdateMs >= 150L)) {
                                lastPct = pct
                                lastUiUpdateMs = now
                                updateProgressDialogUi(
                                    sessionId = sessionId,
                                    message = "Đang tải v${selection.targetVersion} ($pct%)…",
                                    percent = pct
                                )
                            }
                        }
                        output.flush()
                    }
                }
            } finally {
                dlConn.disconnect()
            }

            if (!isUpdateSessionActive(sessionId)) return
            if (totalRead != selection.sizeBytes) {
                throw IllegalStateException("Tải APK chưa đủ dung lượng (${totalRead}/${selection.sizeBytes} bytes).")
            }

            if (!partFile.renameTo(stagedApkFile)) {
                partFile.copyTo(stagedApkFile, overwrite = true)
                partFile.delete()
            }

            val validation = verifyApkFileMatchesTarget(stagedApkFile, selection.targetVersion)
            if (!validation.valid) {
                throw SecurityException("APK tải về không hợp lệ hoặc không khớp chữ ký (${validation.errorCode}).")
            }

            val verifiedCode = getArchivePackageInfoCompat(stagedApkFile.absolutePath, 0)
                ?.let { PackageInfoCompat.getLongVersionCode(it) }
                ?: selection.expectedVersionCode

            val existingPendingName = prefs.getString(PREF_PENDING_APK_PATH, null)
                ?.let { File(it).name }
            if (targetFile.exists() && existingPendingName == targetFile.name) {
                throw IllegalStateException("File cài đặt v${selection.targetVersion} đang chờ xử lý, không ghi đè khi chưa khởi động lại bản mới.")
            }

            if (!stagedApkFile.renameTo(targetFile)) {
                stagedApkFile.copyTo(targetFile, overwrite = true)
                stagedApkFile.delete()
            }

            prefs.edit()
                .putString(PREF_PENDING_APK_PATH, targetFile.absolutePath)
                .putString(PREF_PENDING_TARGET_VERSION, selection.targetVersion)
                .putLong(PREF_PENDING_TARGET_VERSION_CODE, verifiedCode)
                .apply()

            runOnUiThread {
                if (!isUpdateSessionActive(sessionId)) return@runOnUiThread
                updateInProgress = false
                dismissActiveUpdateDialog()
                proceedWithInstallPermissionAndLaunch(
                    targetFile,
                    selection.targetVersion,
                    verifiedCode
                )
            }
        } catch (err: Exception) {
            runCatching { sessionStagingDir.deleteRecursively() }
            if (err is InterruptedException || !isUpdateSessionActive(sessionId)) {
                return
            }
            throw err
        } finally {
            runCatching { sessionStagingDir.deleteRecursively() }
            activeProcessStagingDirs.remove(stagingId)
        }
    }

    inner class NativeBridge {

        @JavascriptInterface
        fun httpRequest(payloadJson: String) {
            val payload = runCatching { JSONObject(payloadJson) }.getOrNull() ?: return
            val reqId = payload.optString("reqId", "")
            if (reqId.isBlank()) return
            httpExecutor.execute {
                executeHttpRequest(reqId, payload)
            }
        }

        @JavascriptInterface
        fun consumeResponse(reqId: String): String {
            return pendingResponses.remove(reqId) ?: ""
        }

        @JavascriptInterface
        fun openPortal(url: String, mode: String, title: String) {
            openPortalOverlay(url, mode, title)
        }

        @JavascriptInterface
        fun showPortalOverlay(title: String) {
            showPortalOverlayInternal(title)
        }

        @JavascriptInterface
        fun loadPortalBackground(payloadJson: String) {
            val payload = runCatching { JSONObject(payloadJson) }.getOrNull() ?: return
            val reqId = payload.optString("reqId", "")
            val url = payload.optString("url", "")
            val reusePrefix = payload.optString("reusePrefix", "").trim()
            val timeoutMs = payload.optInt("timeout", 18000).coerceIn(3000, 30000)
            if (reqId.isBlank()) return

            val uri = runCatching { Uri.parse(url) }.getOrNull()
            val scheme = uri?.scheme?.lowercase(Locale.US).orEmpty()
            val host = uri?.host?.trim()?.lowercase(Locale.US).orEmpty()
            if (uri == null ||
                (scheme != "http" && scheme != "https") ||
                !isAllowedPortalHost(host) ||
                isAuthHost(host)
            ) {
                deliverBridgeResponse(
                    reqId,
                    JSONObject().apply {
                        put("ok", false)
                        put("status", "invalid_url")
                        put("finalUrl", url)
                    }
                )
                return
            }

            runOnUiThread {
                if (isDestroyed || isFinishing) {
                    deliverBridgeResponse(
                        reqId,
                        JSONObject().apply {
                            put("ok", false)
                            put("status", "destroyed")
                            put("finalUrl", url)
                        }
                    )
                    return@runOnUiThread
                }

                val curUrl = portalWebView.url.orEmpty()
                if (reusePrefix.isNotEmpty() &&
                    activePortalBgTask == null &&
                    curUrl.startsWith(reusePrefix, ignoreCase = true) &&
                    !isAuthUrl(curUrl)
                ) {
                    runCatching { CookieManager.getInstance().flush() }
                    deliverBridgeResponse(
                        reqId,
                        JSONObject().apply {
                            put("ok", true)
                            put("status", "ok")
                            put("finalUrl", curUrl)
                            put("sawAuth", false)
                            put("reused", true)
                        }
                    )
                    return@runOnUiThread
                }

                if (activePortalBgTask != null) {
                    finishPortalBgTask(ok = false, status = "superseded", finalUrl = curUrl)
                }

                if (portalOverlay.visibility != View.VISIBLE) {
                    portalOverlay.visibility = View.INVISIBLE
                }

                val task = SsoWarmupTask(reqId, url, host, timeoutMs)
                activePortalBgTask = task
                activePortalBgSawAuth = false
                activePortalBgLastUrl = url
                portalBgSettleRunnable?.let { mainHandler.removeCallbacks(it) }
                portalBgSettleRunnable = null
                portalBgTimeoutRunnable?.let { mainHandler.removeCallbacks(it) }

                val timeoutTask = Runnable {
                    val current = activePortalBgTask ?: return@Runnable
                    if (current.reqId != reqId) return@Runnable
                    val fallbackStatus = if (activePortalBgSawAuth || isAuthUrl(activePortalBgLastUrl)) {
                        "needs_login"
                    } else {
                        "timeout"
                    }
                    finishPortalBgTask(
                        ok = false,
                        status = fallbackStatus,
                        finalUrl = activePortalBgLastUrl.ifBlank { current.url }
                    )
                }
                portalBgTimeoutRunnable = timeoutTask
                mainHandler.postDelayed(timeoutTask, timeoutMs.toLong())
                portalWebView.loadUrl(url)
            }
        }

        @JavascriptInterface
        fun evalPortalJs(payloadJson: String) {
            val payload = runCatching { JSONObject(payloadJson) }.getOrNull() ?: return
            val reqId = payload.optString("reqId", "")
            val script = payload.optString("script", "")
            if (reqId.isBlank()) return

            runOnUiThread {
                if (isDestroyed || isFinishing) {
                    deliverBridgeResponse(
                        reqId,
                        JSONObject().apply {
                            put("ok", false)
                            put("status", "destroyed")
                            put("finalUrl", "")
                        }
                    )
                    return@runOnUiThread
                }

                val curUrl = portalWebView.url.orEmpty()
                val curHost = runCatching { Uri.parse(curUrl).host }.getOrNull().orEmpty()
                if (curUrl.isBlank() || curUrl == "about:blank" || !isAllowedPortalHost(curHost)) {
                    deliverBridgeResponse(
                        reqId,
                        JSONObject().apply {
                            put("ok", false)
                            put("status", "no_portal")
                            put("finalUrl", curUrl)
                        }
                    )
                    return@runOnUiThread
                }

                if (isAuthUrl(curUrl)) {
                    deliverBridgeResponse(
                        reqId,
                        JSONObject().apply {
                            put("ok", false)
                            put("status", "needs_login")
                            put("finalUrl", curUrl)
                        }
                    )
                    return@runOnUiThread
                }

                val wrappedScript =
                    "(function(){try{var __fn=function(){\n" +
                        script +
                        "\n};var __val=__fn();return JSON.stringify({ok:true,status:\"ok\",finalUrl:String(location.href||\"\"),value:__val===undefined?null:__val});}catch(__err){return JSON.stringify({ok:false,status:\"js_error\",finalUrl:String(location.href||\"\"),error:String(__err&&__err.message?__err.message:__err)});}})();"

                portalWebView.evaluateJavascript(wrappedScript) { jsResult ->
                    val rawStr = runCatching {
                        JSONTokener(jsResult ?: "null").nextValue() as? String
                    }.getOrNull()
                    val parsedObj = runCatching {
                        if (!rawStr.isNullOrBlank()) JSONObject(rawStr) else null
                    }.getOrNull()
                    val out = parsedObj ?: JSONObject().apply {
                        put("ok", false)
                        put("status", "eval_null")
                        put("finalUrl", portalWebView.url.orEmpty())
                    }
                    deliverBridgeResponse(reqId, out)
                }
            }
        }

        @JavascriptInterface
        fun warmPortalSession(payloadJson: String) {
            val payload = runCatching { JSONObject(payloadJson) }.getOrNull() ?: return
            val reqId = payload.optString("reqId", "")
            val url = payload.optString("url", "")
            val requestedTargetHost = payload.optString("targetHost", "").trim().lowercase(Locale.US)
            val timeoutMs = payload.optInt("timeout", 12000).coerceIn(3000, 20000)
            if (reqId.isBlank()) return

            val uri = runCatching { Uri.parse(url) }.getOrNull()
            val scheme = uri?.scheme?.lowercase(Locale.US).orEmpty()
            val host = uri?.host?.trim()?.lowercase(Locale.US).orEmpty()
            val allowAuthEntry =
                isAuthHost(host) &&
                    requestedTargetHost.isNotEmpty() &&
                    isAllowedPortalHost(requestedTargetHost) &&
                    !isAuthHost(requestedTargetHost)
            val effectiveTargetHost = if (allowAuthEntry) requestedTargetHost else host
            if (uri == null ||
                (scheme != "http" && scheme != "https") ||
                (!isAllowedPortalHost(host) && !allowAuthEntry) ||
                (isAuthHost(host) && !allowAuthEntry)
            ) {
                deliverBridgeResponse(
                    reqId,
                    JSONObject().apply {
                        put("ok", false)
                        put("status", "invalid_url")
                        put("finalUrl", url)
                    }
                )
                return
            }

            runOnUiThread {
                if (isDestroyed || isFinishing) {
                    deliverBridgeResponse(
                        reqId,
                        JSONObject().apply {
                            put("ok", false)
                            put("status", "destroyed")
                            put("finalUrl", url)
                        }
                    )
                    return@runOnUiThread
                }
                ssoQueue.add(SsoWarmupTask(reqId, url, effectiveTargetHost, timeoutMs))
                startNextSsoTask()
            }
        }

        @JavascriptInterface
        fun openExternalBrowser(url: String) {
            val parsed = runCatching { Uri.parse(url) }.getOrNull() ?: return
            if (!"https".equals(parsed.scheme, ignoreCase = true)) {
                return
            }
            runOnUiThread {
                try {
                    startActivity(Intent(Intent.ACTION_VIEW, parsed))
                } catch (_: ActivityNotFoundException) {
                    Toast.makeText(
                        this@MainActivity,
                        "Không tìm thấy trình duyệt trên máy.",
                        Toast.LENGTH_SHORT
                    ).show()
                }
            }
        }

        @JavascriptInterface
        fun copyText(text: String): Boolean {
            return try {
                val cm = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                cm.setPrimaryClip(ClipData.newPlainText("Remote Inside", text))
                true
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun readClipboard(): String {
            return try {
                val cm = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                val clip = cm.primaryClip ?: return ""
                if (clip.itemCount <= 0) return ""
                clip.getItemAt(0).coerceToText(this@MainActivity)?.toString().orEmpty()
            } catch (_: Exception) {
                ""
            }
        }

        @JavascriptInterface
        fun clearPortalCookies(payloadJson: String) {
            val payload = runCatching { JSONObject(payloadJson) }.getOrNull() ?: return
            val reqId = payload.optString("reqId", "")
            if (reqId.isBlank()) return

            val rawHosts = payload.optJSONArray("hosts") ?: JSONArray()
            val allowedHosts = mutableListOf<String>()
            for (i in 0 until rawHosts.length()) {
                val h = rawHosts.optString(i, "").trim().lowercase(Locale.US)
                if (h.isNotEmpty() && isAllowedPortalHost(h) && !allowedHosts.contains(h)) {
                    allowedHosts.add(h)
                }
            }
            if (allowedHosts.isEmpty()) {
                deliverBridgeResponse(
                    reqId,
                    JSONObject().apply {
                        put("ok", false)
                        put("status", "invalid_hosts")
                        put("value", 0)
                    }
                )
                return
            }

            val includesPort = allowedHosts.any {
                it == "port.fpt.net" || it == "mvcport.fpt.net"
            }
            val includesRadius = allowedHosts.contains("radius-portal.fpt.net")

            val sharedPrefixes = mutableListOf<String>()
            if (payload.has("clearSharedPrefixes")) {
                val rawPrefixes = payload.optJSONArray("clearSharedPrefixes")
                if (rawPrefixes != null) {
                    for (i in 0 until rawPrefixes.length()) {
                        val p = rawPrefixes.optString(i, "").trim()
                        if (p.isNotEmpty()) sharedPrefixes.add(p)
                    }
                }
            } else if (includesPort) {
                sharedPrefixes.add("MVCPORT_")
                sharedPrefixes.add("PORT_")
            }

            val sharedNames = mutableListOf<String>()
            if (payload.has("clearSharedNames")) {
                val rawNames = payload.optJSONArray("clearSharedNames")
                if (rawNames != null) {
                    for (i in 0 until rawNames.length()) {
                        val n = rawNames.optString(i, "").trim()
                        if (n.isNotEmpty()) sharedNames.add(n)
                    }
                }
            } else if (includesPort) {
                sharedNames.add(".ASPXAUTH")
            }

            val clearIamAuthTemp = payload.optBoolean("clearIamAuthTemp", true)
            val clearIamIdentity = payload.optBoolean("clearIamIdentity", false)
            val clearCache = payload.optBoolean("clearCache", true)

            httpExecutor.execute {
                try {
                    val cookieManager = CookieManager.getInstance()
                    var clearedCount = 0

                    fun expireCookie(url: String, name: String, path: String = "/", domain: String = "") {
                        val sb = StringBuilder()
                        sb.append(name).append("=; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Path=").append(path)
                        if (domain.isNotEmpty()) {
                            sb.append("; Domain=").append(domain)
                        }
                        cookieManager.setCookie(url, sb.toString())
                        clearedCount++
                    }

                    val explicitPortCookieNames = listOf(
                        ".ASPXAUTH",
                        "ASP.NET_SessionId",
                        "route",
                        "MVCPORT_TOKEN",
                        "MVCPORT_TOKEN_PROD",
                        "MVCPORT_USER_PROD",
                        "MVCPORT_COOKIE_V2_PROD",
                        "__RequestVerificationToken"
                    )
                    val explicitRadiusCookieNames = listOf(
                        "accesstoken_iam_radius",
                        "refresh_token",
                        "id_token"
                    )

                    for (host in allowedHosts) {
                        val probeUrls = mutableListOf("http://$host/", "https://$host/")
                        if (host == "mvcport.fpt.net") {
                            probeUrls.add("http://mvcport.fpt.net/FTTH_NewPort")
                            probeUrls.add("http://mvcport.fpt.net/ftth_newport")
                            probeUrls.add("http://mvcport.fpt.net/FTTH_NEW")
                        } else if (host == "nextgen.fpt.net") {
                            probeUrls.add("https://nextgen.fpt.net/resource/recall")
                            probeUrls.add("https://nextgen.fpt.net/resource/equipment")
                        }
                        val names = linkedSetOf<String>()
                        for (probeUrl in probeUrls) {
                            val raw = runCatching { cookieManager.getCookie(probeUrl) }.getOrNull().orEmpty()
                            if (raw.isNotBlank()) {
                                for (part in raw.split(";")) {
                                    val eq = part.indexOf('=')
                                    if (eq > 0) {
                                        val cName = part.substring(0, eq).trim()
                                        if (cName.isNotEmpty()) names.add(cName)
                                    }
                                }
                            }
                        }
                        if (includesPort && (host == "port.fpt.net" || host == "mvcport.fpt.net")) {
                            names.addAll(explicitPortCookieNames)
                        }
                        if (includesRadius && host == "radius-portal.fpt.net") {
                            names.addAll(explicitRadiusCookieNames)
                        }
                        for (cName in names) {
                            expireCookie("http://$host/", cName, "/")
                            expireCookie("https://$host/", cName, "/")
                            expireCookie("http://$host/", cName, "/", ".$host")
                            expireCookie("https://$host/", cName, "/", ".$host")
                            if (host == "mvcport.fpt.net") {
                                expireCookie("http://mvcport.fpt.net/FTTH_NewPort", cName, "/FTTH_NewPort")
                                expireCookie("http://mvcport.fpt.net/ftth_newport", cName, "/ftth_newport")
                                expireCookie("http://mvcport.fpt.net/FTTH_NEW", cName, "/FTTH_NEW")
                            } else if (host == "nextgen.fpt.net") {
                                expireCookie("https://nextgen.fpt.net/resource", cName, "/resource")
                                expireCookie("https://nextgen.fpt.net/resource/recall", cName, "/resource/recall")
                                expireCookie("https://nextgen.fpt.net/resource/equipment", cName, "/resource/equipment")
                            }
                            val matchesSharedPrefix = sharedPrefixes.any { prefix ->
                                cName.startsWith(prefix, ignoreCase = true)
                            }
                            val matchesSharedName = sharedNames.any { shared ->
                                cName.equals(shared, ignoreCase = true)
                            }
                            if (matchesSharedPrefix || matchesSharedName) {
                                expireCookie("http://fpt.net/", cName, "/", ".fpt.net")
                                expireCookie("https://fpt.net/", cName, "/", ".fpt.net")
                            }
                        }
                    }

                    if (clearIamAuthTemp || clearIamIdentity) {
                        val iamCookieNames = linkedSetOf(
                            "AUTH_SESSION_ID",
                            "AUTH_SESSION_ID_LEGACY",
                            "KC_RESTART",
                            "KEYCLOAK_LOCALE"
                        )
                        if (clearIamIdentity) {
                            iamCookieNames.addAll(
                                listOf(
                                    "KEYCLOAK_IDENTITY",
                                    "KEYCLOAK_IDENTITY_LEGACY",
                                    "KEYCLOAK_SESSION",
                                    "KEYCLOAK_SESSION_LEGACY"
                                )
                            )
                        }
                        val iamTargets = listOf(
                            Pair("https://iam.fpt.net/auth/realms/fpt/", "/auth/realms/fpt/"),
                            Pair("https://iam.fpt.net/auth/realms/fpt", "/auth/realms/fpt"),
                            Pair("https://iam.fpt.net/", "/"),
                            Pair("http://iam.fpt.net/auth/realms/fpt/", "/auth/realms/fpt/"),
                            Pair("http://iam.fpt.net/auth/realms/fpt", "/auth/realms/fpt"),
                            Pair("http://iam.fpt.net/", "/")
                        )
                        for ((iamUrl, iamPath) in iamTargets) {
                            for (iamCookie in iamCookieNames) {
                                expireCookie(iamUrl, iamCookie, iamPath)
                            }
                        }
                    }

                    if (clearIamIdentity) {
                        val azureNames = linkedSetOf(
                            "ESTSAUTH",
                            "ESTSAUTHPERSISTENT",
                            "ESTSAUTHLIGHT",
                            "SignInStateCookie",
                            "buid",
                            "fpc",
                            "stsservicecookie",
                            "x-ms-gateway-slice"
                        )
                        val rawAzure = runCatching {
                            cookieManager.getCookie("https://login.microsoftonline.com/")
                        }.getOrNull().orEmpty()
                        if (rawAzure.isNotBlank()) {
                            for (part in rawAzure.split(";")) {
                                val eq = part.indexOf('=')
                                if (eq > 0) {
                                    val cName = part.substring(0, eq).trim()
                                    if (cName.isNotEmpty()) azureNames.add(cName)
                                }
                            }
                        }
                        for (azName in azureNames) {
                            expireCookie("https://login.microsoftonline.com/", azName, "/")
                            expireCookie(
                                "https://login.microsoftonline.com/",
                                azName,
                                "/",
                                ".login.microsoftonline.com"
                            )
                        }
                    }

                    runCatching { cookieManager.flush() }

                    if (clearCache) {
                        val uiLatch = CountDownLatch(1)
                        runOnUiThread {
                            try {
                                if (!isDestroyed && !isFinishing) {
                                    ssoWebView.clearCache(true)
                                    portalWebView.clearCache(true)
                                    runCatching {
                                        WebStorage.getInstance().getOrigins { origins ->
                                            if (origins != null) {
                                                for (rawOrigin in origins.keys) {
                                                    val originStr = rawOrigin?.toString().orEmpty()
                                                    val originHost = runCatching { Uri.parse(originStr).host }
                                                        .getOrNull()
                                                        ?.trim()
                                                        ?.lowercase(Locale.US)
                                                        .orEmpty()
                                                    if (originStr.isNotEmpty() &&
                                                        !APP_ASSETS_HOST.equals(originHost, ignoreCase = true) &&
                                                        allowedHosts.any { h -> originHost == h || originHost.endsWith(".$h") }
                                                    ) {
                                                        WebStorage.getInstance().deleteOrigin(originStr)
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            } finally {
                                uiLatch.countDown()
                            }
                        }
                        uiLatch.await(1500L, TimeUnit.MILLISECONDS)
                    }

                    deliverBridgeResponse(
                        reqId,
                        JSONObject().apply {
                            put("ok", true)
                            put("status", "ok")
                            put("value", clearedCount)
                        }
                    )
                } catch (_: Exception) {
                    deliverBridgeResponse(
                        reqId,
                        JSONObject().apply {
                            put("ok", false)
                            put("status", "error")
                            put("value", 0)
                        }
                    )
                }
            }
        }

        @JavascriptInterface
        fun clearSessionCookies(): Boolean {
            return try {
                val cookieManager = CookieManager.getInstance()
                val latch = CountDownLatch(1)
                cookieManager.removeAllCookies {
                    runCatching { cookieManager.flush() }
                    latch.countDown()
                }
                if (Looper.myLooper() != Looper.getMainLooper()) {
                    latch.await(1500L, TimeUnit.MILLISECONDS)
                }
                cookieManager.removeSessionCookies(null)
                cookieManager.flush()

                runOnUiThread {
                    if (isDestroyed || isFinishing) {
                        return@runOnUiThread
                    }
                    ssoSettleRunnable?.let { mainHandler.removeCallbacks(it) }
                    ssoSettleRunnable = null
                    ssoTimeoutRunnable?.let { mainHandler.removeCallbacks(it) }
                    ssoTimeoutRunnable = null
                    portalBgSettleRunnable?.let { mainHandler.removeCallbacks(it) }
                    portalBgSettleRunnable = null
                    portalBgTimeoutRunnable?.let { mainHandler.removeCallbacks(it) }
                    portalBgTimeoutRunnable = null
                    portalAutoCloseRunnable?.let { mainHandler.removeCallbacks(it) }
                    portalAutoCloseRunnable = null
                    ssoQueue.clear()
                    activeSsoTask = null
                    activePortalBgTask = null

                    runCatching {
                        WebStorage.getInstance().getOrigins { origins ->
                            if (origins != null) {
                                for (rawOrigin in origins.keys) {
                                    val originStr = rawOrigin?.toString().orEmpty()
                                    val originHost = runCatching { Uri.parse(originStr).host }
                                        .getOrNull()
                                        ?.trim()
                                        ?.lowercase(Locale.US)
                                        .orEmpty()
                                    if (originStr.isNotEmpty() && !APP_ASSETS_HOST.equals(originHost, ignoreCase = true)) {
                                        WebStorage.getInstance().deleteOrigin(originStr)
                                    }
                                }
                            }
                        }
                    }

                    runCatching {
                        @Suppress("DEPRECATION")
                        WebViewDatabase.getInstance(this@MainActivity).apply {
                            clearFormData()
                            clearHttpAuthUsernamePassword()
                        }
                    }

                    portalWebView.stopLoading()
                    portalWebView.loadUrl("about:blank")
                    portalWebView.clearCache(true)
                    portalWebView.clearHistory()
                    @Suppress("DEPRECATION")
                    portalWebView.clearFormData()

                    ssoWebView.stopLoading()
                    ssoWebView.loadUrl("about:blank")
                    ssoWebView.clearCache(true)
                    ssoWebView.clearHistory()
                    @Suppress("DEPRECATION")
                    ssoWebView.clearFormData()
                }
                true
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun checkForAppUpdate() {
            runOnUiThread {
                if (isDestroyed || isFinishing) return@runOnUiThread
                val curHost = runCatching { Uri.parse(consoleWebView.url.orEmpty()).host }
                    .getOrNull()
                    .orEmpty()
                if (!APP_ASSETS_HOST.equals(curHost, ignoreCase = true)) {
                    return@runOnUiThread
                }
                startAppUpdateCheckFlow()
            }
        }

        @JavascriptInterface
        fun getAppVersion(): String {
            return getInstalledAppVersionName()
        }
    }

    companion object {
        private const val APP_ASSETS_HOST = "appassets.androidplatform.net"
        private const val APP_CONSOLE_URL =
            "https://appassets.androidplatform.net/assets/remote-inside.html"
        private const val UPDATE_PREFS_NAME = "remote_inside_updater"
        private const val PREF_PENDING_APK_PATH = "pending_apk_path"
        private const val PREF_PENDING_TARGET_VERSION = "pending_target_version"
        private const val PREF_PENDING_TARGET_VERSION_CODE = "pending_target_version_code"
        private const val STATE_PERM_APK_PATH = "state_perm_apk_path"
        private const val STATE_PERM_VERSION = "state_perm_version"
        private const val STATE_PERM_VERSION_CODE = "state_perm_version_code"
        private val activeProcessStagingDirs: MutableSet<String> =
            ConcurrentHashMap.newKeySet()
        private const val MAX_REDIRECTS = 10
        private const val MAX_RESPONSE_BYTES = 8 * 1024 * 1024
        private val REDIRECT_STATUS_CODES = setOf(301, 302, 303, 307, 308)
        private val AUTH_HOST_PREFIX_RE =
            Regex("^(iam|sso|login|auth|signin|oauth|cas|sts)[.-]", RegexOption.IGNORE_CASE)
        private val LOGIN_PATH_RE =
            Regex("/(loginpage\\.aspx|account/login|auth/login|login(?:/|$))", RegexOption.IGNORE_CASE)
        private val SSO_LOGIN_TITLE_RE =
            Regex("\\b(iam|sign\\s*in|đăng\\s*nhập|login)\\b", RegexOption.IGNORE_CASE)
    }
}
