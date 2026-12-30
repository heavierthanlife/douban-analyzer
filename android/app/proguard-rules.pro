# 网页桥不再用 @JavascriptInterface（改用 addWebMessageListener 的消息分发）
-keep class com.douban.aianalyzer.JsBridgeEndpoint { *; }
-dontwarn okhttp3.**
-dontwarn okio.**
