package app.eyebaby.tracker;

import android.util.Base64;
import com.getcapacitor.JSObject;
import java.io.File;
import java.io.FileOutputStream;
import java.util.Iterator;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Lets the web app hand the widgets their buttons and colours. */
@CapacitorPlugin(name = "WidgetBridge")
public class WidgetBridgePlugin extends Plugin {

    @PluginMethod
    public void update(PluginCall call) {
        String json = call.getString("data");
        if (json == null) {
            call.reject("Missing data");
            return;
        }
        WidgetRenderer.save(getContext(), json);
        try {
            WidgetRenderer.updateAll(getContext());
        } catch (Exception e) {
            call.reject("Widget update failed", e);
            return;
        }
        JSObject ret = new JSObject();
        ret.put("count", WidgetRenderer.count(getContext()));
        call.resolve(ret);
    }

    /** Saves the hand-drawn icons, leaves and title the app drew in the theme's colours (name -> base64 PNG). */
    @PluginMethod
    public void saveArt(PluginCall call) {
        JSObject files = call.getObject("files");
        if (files == null) {
            call.reject("Missing files");
            return;
        }
        File dir = new File(getContext().getFilesDir(), "widget");
        if (!dir.exists() && !dir.mkdirs()) {
            call.reject("Can't make the widget folder");
            return;
        }
        int saved = 0;
        Iterator<String> keys = files.keys();
        while (keys.hasNext()) {
            String name = keys.next();
            if (!name.matches("[a-z0-9_-]{1,64}")) continue;
            try (FileOutputStream out = new FileOutputStream(new File(dir, name + ".png"))) {
                out.write(Base64.decode(files.getString(name), Base64.DEFAULT));
                saved++;
            } catch (Exception e) {
                // skip that one; the widget falls back to the emoji
            }
        }
        JSObject ret = new JSObject();
        ret.put("saved", saved);
        call.resolve(ret);
    }

    @PluginMethod
    public void count(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("count", WidgetRenderer.count(getContext()));
        call.resolve(ret);
    }
}
