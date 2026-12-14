-keepattributes JavascriptInterface
-keepclassmembers class com.douban.aianalyzer.** {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.douban.aianalyzer.JsBridgeEndpoint { *; }
-dontwarn okhttp3.**
-dontwarn okio.**
