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
        preferFastestRefresh();
        FileInboxPlugin.receive(this, getIntent());
    }

    /**
     * Ask for the screen's fastest refresh rate (e.g. 120 Hz) at the current resolution. Some phones keep
     * web-based apps at 60 Hz unless asked; adaptive screens still slow down when nothing is moving.
     */
    private void preferFastestRefresh() {
        if (android.os.Build.VERSION.SDK_INT < android.os.Build.VERSION_CODES.M) return;
        try {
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
        preferFastestRefresh();   // folding or unfolding switches screens, each with its own modes
    }

    @Override
    public void onResume() {
        super.onResume();
        preferFastestRefresh();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        FileInboxPlugin.receive(this, intent);
    }
}
