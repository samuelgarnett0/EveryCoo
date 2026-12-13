package app.eyebaby.tracker;

import android.content.Intent;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(WidgetBridgePlugin.class);
        registerPlugin(FileInboxPlugin.class);
        registerPlugin(SleepSoundPlugin.class);
        registerPlugin(CoverScreenPlugin.class);
        registerPlugin(InviteReferrerPlugin.class);
        registerPlugin(ReferralTokenPlugin.class);
        registerPlugin(ClockAlarmPlugin.class);
        registerPlugin(DriveAuthPlugin.class);
        registerPlugin(ScreenPlugin.class);
        registerPlugin(LiveTimerPlugin.class);
        registerPlugin(AppLockPlugin.class);
        FlavorSetup.register(this);   // personal: self-updater · store: Play Billing, no updater
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        applyRefreshRate();
        FileInboxPlugin.receive(this, getIntent());
    }

    /**
     * High refresh rate (an option in Settings → Customise, off by default): ask for the screen's fastest
     * refresh rate (e.g. 120 Hz) at the current resolution, as some phones keep web-based apps at 60 Hz.
     * Off: no preference, so Android decides. Adaptive screens still slow down when nothing is moving.
     */
    public void applyRefreshRate() {
        if (android.os.Build.VERSION.SDK_INT < android.os.Build.VERSION_CODES.M) return;
        try {
            if (!getSharedPreferences("everycoo", MODE_PRIVATE).getBoolean("fastRefresh", false)) {
                android.view.WindowManager.LayoutParams off = getWindow().getAttributes();
                if (off.preferredDisplayModeId != 0) { off.preferredDisplayModeId = 0; getWindow().setAttributes(off); }
                return;
            }
            android.view.Display d = getWindowManager().getDefaultDisplay();
            android.view.Display.Mode cur = d.getMode(), best = cur;
            for (android.view.Display.Mode m : d.getSupportedModes()) {
                if (m.getPhysicalWidth() == cur.getPhysicalWidth() && m.getPhysicalHeight() == cur.getPhysicalHeight()
                        && m.getRefreshRate() > best.getRefreshRate()) best = m;
            }
            android.view.WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.preferredDisplayModeId = best.getModeId();
            getWindow().setAttributes(lp);
        } catch (Exception ignored) { }
    }

    @Override
    public void onConfigurationChanged(android.content.res.Configuration c) {
        super.onConfigurationChanged(c);
        applyRefreshRate();   // folding or unfolding switches screens, each with its own modes
    }

    @Override
    public void onResume() {
        super.onResume();
        applyRefreshRate();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        FileInboxPlugin.receive(this, intent);
    }
}
