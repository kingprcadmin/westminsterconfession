# The page calls these through the JavaScript bridge.
-keepclassmembers class com.confessionalpresbyterian.westminster.** {
    @android.webkit.JavascriptInterface <methods>;
}
