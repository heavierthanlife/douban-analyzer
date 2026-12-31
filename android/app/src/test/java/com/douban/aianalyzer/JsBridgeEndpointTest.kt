package com.douban.aianalyzer

import android.content.Context
import org.json.JSONObject
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config

/**
 * 消息桥契约的原生侧验证：JsBridgeEndpoint.handleMessage 的 id 回复、单向消息、
 * 未知方法/坏 JSON 处理，以及同步 getter 的状态来源。
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class JsBridgeEndpointTest {
    private lateinit var host: BridgeHost
    private lateinit var endpoint: JsBridgeEndpoint

    @Before
    fun setUp() {
        val context = RuntimeEnvironment.getApplication()
        context.getSharedPreferences("da_app_storage", Context.MODE_PRIVATE).edit().clear().commit()
        host = BridgeHost(
            context,
            onOpenOptions = {},
            onDarkModeChanged = {},
            onNativeUiChanged = {},
            onDomReady = {},
            onContentReady = {},
            onOpenInApp = {},
            onOpenExternal = {},
            onThemeChanged = {}
        )
        endpoint = JsBridgeEndpoint(host, "main")
    }

    @After
    fun tearDown() {
        host.release()
    }

    @Test
    fun `storage messages round-trip through id replies`() {
        val setReply = endpoint.handleMessage("""{"id":1,"m":"storageSet","a":["{\"k\":\"v\"}"]}""")
        val setJson = JSONObject(setReply!!)
        assertTrue(setJson.getBoolean("ok"))
        assertEquals(1, setJson.getInt("id"))

        val getReply = endpoint.handleMessage("""{"id":2,"m":"storageGet","a":["[\"k\"]"]}""")
        val getJson = JSONObject(getReply!!)
        assertTrue(getJson.getBoolean("ok"))
        assertEquals("""{"k":"v"}""", getJson.getString("v"))

        val removeReply = endpoint.handleMessage("""{"id":3,"m":"storageRemove","a":["[\"k\"]"]}""")
        val removeJson = JSONObject(removeReply!!)
        assertTrue(removeJson.getBoolean("ok"))

        val afterRemove = endpoint.handleMessage("""{"id":4,"m":"storageGet","a":["[\"k\"]"]}""")
        assertEquals("{}", JSONObject(afterRemove!!).getString("v"))
    }

    @Test
    fun `one-way messages return null and still update host state`() {
        assertNull(endpoint.handleMessage("""{"m":"setOverlayOpen","a":[true]}"""))
        assertTrue(host.mainOverlayOpen)

        val darkReply = endpoint.handleMessage("""{"id":7,"m":"setDarkMode","a":[true]}""")
        val darkJson = JSONObject(darkReply!!)
        assertTrue(darkJson.getBoolean("ok"))
        assertTrue(host.isDarkMode)

        val getDark = endpoint.handleMessage("""{"id":8,"m":"getDarkMode","a":[]}""")
        assertTrue(JSONObject(getDark!!).getBoolean("v"))

        val versionReply = endpoint.handleMessage("""{"id":9,"m":"getAppVersion","a":[]}""")
        assertEquals(BuildConfig.VERSION_NAME, JSONObject(versionReply!!).getString("v"))
    }

    @Test
    fun `malformed and unknown messages are rejected safely`() {
        assertNull(endpoint.handleMessage("not json"))
        assertNull(endpoint.handleMessage("""{"m":""}"""))
        // 未知方法且没有 id：单向消息无可回复，静默丢弃
        assertNull(endpoint.handleMessage("""{"m":"noSuchMethod","a":[]}"""))

        val reply = endpoint.handleMessage("""{"id":5,"m":"noSuchMethod","a":[]}""")
        val json = JSONObject(reply!!)
        assertFalse(json.getBoolean("ok"))
        assertTrue(json.getString("error").contains("unknown bridge method"))
        assertEquals(5, json.getInt("id"))
    }

    @Test
    fun `storageGet supports whole-store dump when no keys are sent`() {
        endpoint.handleMessage("""{"id":10,"m":"storageSet","a":["{\"a\":1}"]}""")
        val dump = endpoint.handleMessage("""{"id":11,"m":"storageGet","a":["null"]}""")
        val value = JSONObject(JSONObject(dump!!).getString("v"))
        assertEquals(1, value.getInt("a"))
    }
}
