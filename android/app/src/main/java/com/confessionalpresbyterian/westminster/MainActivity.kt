package com.confessionalpresbyterian.westminster

import android.app.Dialog
import android.content.res.ColorStateList
import android.content.res.Configuration
import android.graphics.Color
import android.graphics.Typeface
import android.os.Bundle
import android.transition.AutoTransition
import android.transition.TransitionManager
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.ImageButton
import android.widget.LinearLayout
import android.widget.TextView
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.core.view.updatePadding
import com.google.android.material.bottomnavigation.BottomNavigationView
import com.google.android.material.navigation.NavigationBarView

/**
 * The same three tabs as the iPhone app (Psalter, Catechesis, Standards), each showing the bundled site,
 * under an oxblood bar with the abbey logo (or Back), the page title in a serif, and a gold "Aa" for Settings.
 */
class MainActivity : AppCompatActivity(), TabHost {
    private val roots = listOf("Psalter", "Catechesis", "Standards")
    private lateinit var tabs: List<WebTab>
    private var current = 0

    private lateinit var root: LinearLayout
    private lateinit var topBar: FrameLayout
    private lateinit var leftButton: ImageButton
    private lateinit var titleView: TextView
    private lateinit var container: FrameLayout
    private lateinit var bottomNav: BottomNavigationView
    private var theme = "light"
    private var insets: WindowInsetsCompat? = null

    private val gold = Color.rgb(0xD4, 0xB2, 0x6A)
    private fun dp(v: Int) = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v.toFloat(), resources.displayMetrics).toInt()

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        buildViews()
        tabs = listOf("/psalter/", "/memory/", "/standards/").map { WebTab(this, this, it) }
        tabs.forEachIndexed { i, t ->
            container.addView(t.webView, FrameLayout.LayoutParams(-1, -1))
            t.webView.visibility = if (i == 0) View.VISIBLE else View.GONE
        }
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                val tab = tabs[current]
                when {
                    tab.isFullscreen -> tab.exitFullscreen()
                    tab.canGoBack -> tab.goBack()
                    else -> { isEnabled = false; onBackPressedDispatcher.onBackPressed(); isEnabled = true }
                }
            }
        })
        refreshBar()
        applyTheme()
    }

    private fun buildViews() {
        root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }

        topBar = FrameLayout(this).apply { setBackgroundColor(getColor(R.color.oxblood)) }
        leftButton = ImageButton(this).apply {
            background = null
            scaleType = android.widget.ImageView.ScaleType.FIT_CENTER
            setPadding(dp(12), dp(12), dp(12), dp(12))
            setOnClickListener { if (tabs[current].canGoBack) tabs[current].goBack() }
        }
        topBar.addView(leftButton, FrameLayout.LayoutParams(dp(56), dp(56), Gravity.START or Gravity.CENTER_VERTICAL))
        titleView = TextView(this).apply {
            setTextColor(Color.WHITE)
            typeface = Typeface.create(Typeface.SERIF, Typeface.NORMAL)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 21f)
            maxLines = 1
            ellipsize = android.text.TextUtils.TruncateAt.END
            gravity = Gravity.CENTER
        }
        topBar.addView(titleView, FrameLayout.LayoutParams(-1, dp(56), Gravity.CENTER).apply { marginStart = dp(64); marginEnd = dp(64) })
        val aa = TextView(this).apply {
            text = "Aa"
            setTextColor(gold)
            typeface = Typeface.create(Typeface.SERIF, Typeface.NORMAL)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 23f)
            gravity = Gravity.CENTER
            contentDescription = getString(R.string.settings)
            setOnClickListener { openSettings() }
        }
        topBar.addView(aa, FrameLayout.LayoutParams(dp(56), dp(56), Gravity.END or Gravity.CENTER_VERTICAL))
        root.addView(topBar, LinearLayout.LayoutParams(-1, ViewGroup.LayoutParams.WRAP_CONTENT))

        container = FrameLayout(this).apply { setBackgroundColor(getColor(R.color.paper)) }
        root.addView(container, LinearLayout.LayoutParams(-1, 0, 1f))

        bottomNav = BottomNavigationView(this).apply {
            inflateMenu(R.menu.tabs)
            labelVisibilityMode = NavigationBarView.LABEL_VISIBILITY_LABELED
            setOnItemSelectedListener { item ->
                select(when (item.itemId) { R.id.tab_catechesis -> 1; R.id.tab_standards -> 2; else -> 0 }); true
            }
        }
        root.addView(bottomNav, LinearLayout.LayoutParams(-1, ViewGroup.LayoutParams.WRAP_CONTENT))
        setContentView(root)

        ViewCompat.setOnApplyWindowInsetsListener(root) { _, ins ->
            insets = ins
            applyInsets()
            ins
        }
    }

    private fun applyInsets() {
        val ins = insets ?: return
        val bars = ins.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
        topBar.updatePadding(left = bars.left, top = bars.top, right = bars.right)
        if (tabs.getOrNull(current)?.isFullscreen == true) {
            val cut = ins.getInsets(WindowInsetsCompat.Type.displayCutout())
            container.updatePadding(left = cut.left, top = cut.top, right = cut.right, bottom = 0)
        } else {
            container.updatePadding(left = bars.left, top = 0, right = bars.right, bottom = 0)
        }
    }

    private fun select(i: Int) {
        if (i == current) return
        tabs[current].webView.visibility = View.GONE
        current = i
        tabs[i].webView.visibility = View.VISIBLE
        refreshBar()
        bottomNav.visibility = if (tabs[i].tabsShown) View.VISIBLE else View.GONE
    }

    private fun refreshBar() {
        val tab = tabs[current]
        titleView.text = if (tab.canGoBack && tab.title.isNotEmpty()) tab.title else roots[current]
        if (tab.canGoBack) {
            leftButton.setImageResource(R.drawable.ic_back)
            leftButton.contentDescription = getString(R.string.back)
            leftButton.setPadding(dp(16), dp(16), dp(16), dp(16))
        } else {
            leftButton.setImageResource(R.drawable.abbey)
            leftButton.contentDescription = getString(R.string.logo)
            leftButton.setPadding(dp(13), dp(13), dp(13), dp(13))
        }
    }

    // ---- What the tabs ask for ----

    override fun tabChanged(tab: WebTab) { if (tab === tabs.getOrNull(current)) refreshBar() }

    override fun fullscreenChanged(tab: WebTab, on: Boolean) {
        if (tab !== tabs[current]) return
        topBar.visibility = if (on) View.GONE else View.VISIBLE
        bottomNav.visibility = if (on || !tab.tabsShown) View.GONE else View.VISIBLE
        val ctl = WindowCompat.getInsetsController(window, window.decorView)
        if (on) {
            ctl.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            ctl.hide(WindowInsetsCompat.Type.systemBars())
            window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        } else {
            ctl.show(WindowInsetsCompat.Type.systemBars())
            window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        }
        applyInsets()
    }

    override fun tabsShownChanged(tab: WebTab, shown: Boolean) {
        if (tab !== tabs[current] || tab.isFullscreen) return
        TransitionManager.beginDelayedTransition(root, AutoTransition().setDuration(220))
        bottomNav.visibility = if (shown) View.VISIBLE else View.GONE
    }

    override fun themeRead(theme: String) {
        if (theme == this.theme) return
        this.theme = theme
        applyTheme()
    }

    /** The bars follow the reading theme chosen in Settings (light, dark, or as the phone is set). */
    private fun applyTheme() {
        val systemDark = (resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES
        val dark = theme == "dark" || (theme == "auto" && systemDark)
        val paper = if (dark) Color.rgb(0x17, 0x15, 0x13) else Color.rgb(0xFB, 0xF8, 0xF1)
        val accent = if (dark) Color.rgb(0xD9, 0x8D, 0x74) else Color.rgb(0x5B, 0x1F, 0x1F)
        val idle = if (dark) Color.rgb(0xA3, 0x98, 0x88) else Color.rgb(0x6E, 0x65, 0x5B)
        topBar.setBackgroundColor(if (dark) Color.rgb(0x3A, 0x14, 0x14) else Color.rgb(0x5B, 0x1F, 0x1F))
        container.setBackgroundColor(paper)
        bottomNav.setBackgroundColor(paper)
        val states = arrayOf(intArrayOf(android.R.attr.state_checked), intArrayOf())
        val tint = ColorStateList(states, intArrayOf(accent, idle))
        bottomNav.itemIconTintList = tint
        bottomNav.itemTextColor = tint
        bottomNav.itemActiveIndicatorColor = ColorStateList.valueOf(Color.argb(if (dark) 60 else 30, Color.red(accent), Color.green(accent), Color.blue(accent)))
        bottomNav.setItemTextAppearanceActive(R.style.TextAppearance_Westminster_Tab)
        bottomNav.setItemTextAppearanceInactive(R.style.TextAppearance_Westminster_Tab)
        bottomNav.itemTextColor = tint
        val ctl = WindowCompat.getInsetsController(window, window.decorView)
        ctl.isAppearanceLightStatusBars = false
        ctl.isAppearanceLightNavigationBars = !dark
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        tabs.forEach { it.sendOrientation() }
        if (newConfig.smallestScreenWidthDp >= 600) {
            tabs.forEach { it.keepTabs() }
            if (!tabs[current].isFullscreen) bottomNav.visibility = View.VISIBLE
        }
        applyTheme()
    }

    // ---- Settings: text size, music size and appearance, as a sheet over the tabs ----

    private fun openSettings() {
        val settings = WebTab(this, object : TabHost {
            override fun tabChanged(tab: WebTab) {}
            override fun fullscreenChanged(tab: WebTab, on: Boolean) {}
            override fun tabsShownChanged(tab: WebTab, shown: Boolean) {}
            override fun themeRead(theme: String) {}
        }, "/settings/")
        val dialog = Dialog(this, R.style.Theme_Westminster)
        val box = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setBackgroundColor(getColor(R.color.paper)) }
        val head = FrameLayout(this).apply { setBackgroundColor(getColor(R.color.oxblood)) }
        head.addView(TextView(this).apply {
            text = getString(R.string.settings)
            setTextColor(Color.WHITE)
            typeface = Typeface.create(Typeface.SERIF, Typeface.NORMAL)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 20f)
            gravity = Gravity.CENTER
        }, FrameLayout.LayoutParams(-1, dp(56)))
        head.addView(TextView(this).apply {
            text = getString(R.string.done)
            setTextColor(gold)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 17f)
            gravity = Gravity.CENTER
            setPadding(dp(16), 0, dp(16), 0)
            setOnClickListener { dialog.dismiss() }
        }, FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dp(56), Gravity.END))
        box.addView(head, LinearLayout.LayoutParams(-1, ViewGroup.LayoutParams.WRAP_CONTENT))
        box.addView(settings.webView, LinearLayout.LayoutParams(-1, 0, 1f))
        dialog.setContentView(box)
        dialog.window?.let { w ->
            WindowCompat.setDecorFitsSystemWindows(w, false)
            w.setLayout(-1, -1)
        }
        ViewCompat.setOnApplyWindowInsetsListener(box) { _, ins ->
            val bars = ins.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            head.updatePadding(left = bars.left, top = bars.top, right = bars.right)
            settings.webView.updatePadding(bottom = 0)
            box.updatePadding(bottom = bars.bottom)
            ins
        }
        dialog.setOnDismissListener {
            tabs.forEach { it.reapplyLook() }
            tabs[0].readTheme()
            settings.webView.destroy()
        }
        dialog.show()
    }
}
