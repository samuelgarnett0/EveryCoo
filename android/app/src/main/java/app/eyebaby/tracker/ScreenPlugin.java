package app.eyebaby.tracker;

import android.app.Activity;
import android.app.ActivityManager;
import android.content.Context;
import android.content.pm.ActivityInfo;
import android.graphics.Rect;
import android.os.Build;
import android.view.View;
import android.view.Window;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * The story reader's screen controls.
 * - Book view: turns the screen sideways and hides the system bars, so a picture book opens as a spread.
 * - Child lock: while a book is open, the status and navigation bars stay hidden (a stray swipe only peeks
 *   at them), and the side edges don't start Android's back gesture, so little hands keep turning pages.
 * - Pin: Android's own screen pinning, which also blocks home, recent apps and the notification shade
 *   until the grown-up closes the book (or unpins the way Android shows).
 * Everything goes back to normal when the reader asks, or closes.
 */
@CapacitorPlugin(name = "Screen")
public class ScreenPlugin extends Plugin {
    private boolean book = false;
    private boolean locked = false;
    private final View.OnLayoutChangeListener edges = (v, l, t, r, b, ol, ot, or, ob) -> applyEdges();

    @PluginMethod
    public void bookView(PluginCall call) {
        book = call.getBoolean("on", false);
        Activity a = getActivity();
        a.runOnUiThread(() -> {
            try {
                a.setRequestedOrientation(book ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
                bars();
                call.resolve();
            } catch (Exception e) {
                call.reject(e.getMessage());
            }
        });
    }

    @PluginMethod
    public void childLock(PluginCall call) {
        locked = call.getBoolean("on", false);
        Activity a = getActivity();
        a.runOnUiThread(() -> {
            try {
                bars();
                View d = a.getWindow().getDecorView();
                d.removeOnLayoutChangeListener(edges);
                if (locked) d.addOnLayoutChangeListener(edges);
                applyEdges();
                call.resolve();
            } catch (Exception e) {
                call.reject(e.getMessage());
            }
        });
    }

    /** The window and web view background behind the app, matched to the app's own light or dark theme. */
    @PluginMethod
    public void background(PluginCall call) {
        String hex = call.getString("color", "#0b0716");
        Activity a = getActivity();
        a.runOnUiThread(() -> {
            try {
                int c = android.graphics.Color.parseColor(hex);
                a.getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(c));
                if (getBridge() != null && getBridge().getWebView() != null) getBridge().getWebView().setBackgroundColor(c);
                call.resolve();
            } catch (Exception e) {
                call.reject(e.getMessage());
            }
        });
    }

    /** High refresh rate on or off (Settings → Customise); remembered for the next launch. */
    @PluginMethod
    public void refresh(PluginCall call) {
        boolean fast = call.getBoolean("fast", false);
        Activity a = getActivity();
        a.getSharedPreferences("everycoo", Context.MODE_PRIVATE).edit().putBoolean("fastRefresh", fast).apply();
        a.runOnUiThread(() -> {
            if (a instanceof MainActivity) ((MainActivity) a).applyRefreshRate();
            call.resolve();
        });
    }

    /** Screen pinning: Android asks the user to confirm the first time and shows how to unpin. */
    @PluginMethod
    public void pin(PluginCall call) {
        boolean on = call.getBoolean("on", false);
        Activity a = getActivity();
        a.runOnUiThread(() -> {
            try {
                if (on) a.startLockTask();
                else if (pinState() != ActivityManager.LOCK_TASK_MODE_NONE) a.stopLockTask();
                call.resolve();
            } catch (Exception e) {
                call.reject(e.getMessage());
            }
        });
    }

    @PluginMethod
    public void pinned(PluginCall call) {
        JSObject r = new JSObject();
        r.put("pinned", pinState() != ActivityManager.LOCK_TASK_MODE_NONE);
        call.resolve(r);
    }

    private int pinState() {
        ActivityManager am = (ActivityManager) getContext().getSystemService(Context.ACTIVITY_SERVICE);
        return am == null ? ActivityManager.LOCK_TASK_MODE_NONE : am.getLockTaskModeState();
    }

    private void bars() {
        Window w = getActivity().getWindow();
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(w, w.getDecorView());
        if (book || locked) {
            c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            c.hide(WindowInsetsCompat.Type.systemBars());
        } else {
            c.show(WindowInsetsCompat.Type.systemBars());
        }
    }

    /** Keep Android's back gesture off the side edges (it allows up to 200dp of each edge, so the middle). */
    private void applyEdges() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return;
        View d = getActivity().getWindow().getDecorView();
        if (!locked) { d.setSystemGestureExclusionRects(Collections.emptyList()); return; }
        int w = d.getWidth(), h = d.getHeight();
        int band = (int) (200 * d.getResources().getDisplayMetrics().density);
        int top = Math.max(0, (h - band) / 2), edge = (int) (40 * d.getResources().getDisplayMetrics().density);
        List<Rect> rects = new ArrayList<>();
        rects.add(new Rect(0, top, edge, top + band));
        rects.add(new Rect(w - edge, top, w, top + band));
        d.setSystemGestureExclusionRects(rects);
    }

    @Override
    protected void handleOnDestroy() {
        try { getActivity().setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED); } catch (Exception ignored) {}
    }
}
