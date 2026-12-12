package app.eyebaby.tracker;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONObject;

/**
 * Running timers (a sleep, a breastfeed) as an ongoing notification with a live clock, shown on the
 * lock screen. Buttons open EveryCoo at everycoo://timer/<child>/<what>/<action>, and the web app does
 * the rest, so the notification never changes any data by itself.
 */
@CapacitorPlugin(name = "LiveTimer")
public class LiveTimerPlugin extends Plugin {

    static final String CHANNEL = "live_timers";

    private NotificationManager nm() {
        NotificationManager nm = (NotificationManager) getContext().getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CHANNEL) == null) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "Running timers", NotificationManager.IMPORTANCE_LOW);
            ch.setDescription("A sleep or feed that's being timed, with buttons to stop it");
            ch.setShowBadge(false);
            ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            nm.createNotificationChannel(ch);
        }
        return nm;
    }

    private PendingIntent open(String url, int req) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
        i.setPackage(getContext().getPackageName());
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(getContext(), req, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    @PluginMethod
    public void show(PluginCall call) {
        try {
            int id = call.getInt("id", 7100);
            String tag = call.getString("tag", "timer");
            NotificationManager nm = nm();
            Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(getContext(), CHANNEL) : new Notification.Builder(getContext());
            int icon = getContext().getResources().getIdentifier("ic_stat_timer", "drawable", getContext().getPackageName());
            b.setSmallIcon(icon != 0 ? icon : android.R.drawable.ic_lock_idle_alarm)
                .setContentTitle(call.getString("title", "EveryCoo"))
                .setContentText(call.getString("text", ""))
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setShowWhen(true)
                .setCategory(Notification.CATEGORY_STOPWATCH)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setContentIntent(open(call.getString("url", "everycoo://open/today"), id * 10));
            Long since = call.getLong("since");
            if (since != null && since > 0) { b.setWhen(since).setUsesChronometer(true); }
            else b.setWhen(System.currentTimeMillis()).setUsesChronometer(false);
            String color = call.getString("color");
            if (color != null) try { b.setColor(android.graphics.Color.parseColor(color)); } catch (Exception ignored) {}
            JSArray actions = call.getArray("actions");
            if (actions != null) {
                for (int k = 0; k < actions.length() && k < 3; k++) {
                    JSONObject a = actions.getJSONObject(k);
                    b.addAction(new Notification.Action.Builder(null, a.getString("label"), open(a.getString("url"), id * 10 + k + 1)).build());
                }
            }
            nm.notify(tag, id, b.build());
            call.resolve();
        } catch (Exception e) {
            call.reject("Could not show the timer", e);
        }
    }

    @PluginMethod
    public void hide(PluginCall call) {
        nm().cancel(call.getString("tag", "timer"), call.getInt("id", 7100));
        call.resolve();
    }
}
