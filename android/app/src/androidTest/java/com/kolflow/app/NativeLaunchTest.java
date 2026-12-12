package com.kolflow.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;
import static org.junit.Assert.fail;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.SystemClock;
import android.view.inputmethod.InputMethodManager;
import android.webkit.WebChromeClient.FileChooserParams;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.filters.SdkSuppress;
import androidx.test.platform.app.InstrumentationRegistry;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.TimeUnit;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public class NativeLaunchTest {
    private final Instrumentation instrumentation = InstrumentationRegistry.getInstrumentation();

    private void awaitWeb(ActivityScenario<MainActivity> scenario, String expression) throws Exception {
        long deadline = SystemClock.elapsedRealtime() + 20000;
        do {
            var result = new ArrayBlockingQueue<String>(1);
            scenario.onActivity(activity -> activity.getBridge().getWebView()
                .evaluateJavascript(expression, value -> result.offer(String.valueOf(value))));
            if ("true".equals(result.poll(1, TimeUnit.SECONDS))) return;
            SystemClock.sleep(150);
        } while (SystemClock.elapsedRealtime() < deadline);
        fail("WebView did not satisfy " + expression);
    }

    // Clean installation. The invalid local address is rejected before any network request.
    @Test
    public void bundledLoginValidatesServerAndSupportsKeyboardBack() throws Exception {
        assertEquals("com.kolflow.app", instrumentation.getTargetContext().getPackageName());
        try (var scenario = ActivityScenario.launch(MainActivity.class)) {
            awaitWeb(scenario, "!!document.getElementById('server-url') && !!document.getElementById('login-email')"
                + " && window.Capacitor.isNativePlatform()");
            awaitWeb(scenario, "(() => { const url = document.getElementById('server-url');"
                + " url.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(url,'http://localhost:3000');"
                + " url.dispatchEvent(new Event('input',{bubbles:true})); return document.activeElement === url; })()");
            awaitWeb(scenario, "(() => { const btn = Array.from(document.querySelectorAll('button'))"
                + ".find(b => b.textContent.includes('测试服务端连接')); if (!btn) return false; btn.click(); return true; })()");
            awaitWeb(scenario, "document.body.innerText.includes('App 内不能使用 localhost')");
            scenario.onActivity(activity -> {
                var web = activity.getBridge().getWebView();
                var keyboard = (InputMethodManager) activity.getSystemService(Activity.INPUT_METHOD_SERVICE);
                assertTrue(keyboard.isActive(web));
                assertTrue(keyboard.showSoftInput(web, 0));
            });
            instrumentation.waitForIdleSync();
            androidx.test.espresso.Espresso.closeSoftKeyboard();
            awaitWeb(scenario, "document.getElementById('server-url').value === 'http://localhost:3000'");
            // The root screen has no previous activity. Back must leave it without crashing.
            androidx.test.espresso.Espresso.pressBackUnconditionally();
            instrumentation.waitForIdleSync();
            assertTrue(scenario.getState() != androidx.lifecycle.Lifecycle.State.RESUMED);
        }
    }

    @Test
    @SdkSuppress(minSdkVersion = 26)
    public void cancellingNativeImageChooserDeliversEmptySelection() throws Exception {
        var filter = new IntentFilter(Intent.ACTION_GET_CONTENT);
        filter.addDataType("image/*");
        var cancel = new Instrumentation.ActivityResult(Activity.RESULT_CANCELED, null);
        var monitor = instrumentation.addMonitor(filter, cancel, true);
        try (var scenario = ActivityScenario.launch(MainActivity.class)) {
            awaitWeb(scenario, "!!document.getElementById('root') && window.Capacitor.isNativePlatform()");
            var cancelled = new ArrayBlockingQueue<Boolean>(1);
            scenario.onActivity(activity -> {
                var web = activity.getBridge().getWebView();
                var params = new FileChooserParams() {
                    public int getMode() { return MODE_OPEN_MULTIPLE; }
                    public String[] getAcceptTypes() { return new String[] { "image/jpeg", "image/png" }; }
                    public boolean isCaptureEnabled() { return false; }
                    public CharSequence getTitle() { return null; }
                    public String getFilenameHint() { return null; }
                    public Intent createIntent() { return new Intent(Intent.ACTION_GET_CONTENT).setType("image/*"); }
                };
                assertTrue(web.getWebChromeClient().onShowFileChooser(web, files -> cancelled.offer(files == null), params));
            });
            assertEquals(Boolean.TRUE, cancelled.poll(5, TimeUnit.SECONDS));
            assertEquals(1, monitor.getHits());
        } finally {
            instrumentation.removeMonitor(monitor);
        }
    }
}
