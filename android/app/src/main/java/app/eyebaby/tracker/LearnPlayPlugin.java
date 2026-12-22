package app.eyebaby.tracker;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * The link to the sister app, EveryCoo: Learn & Play (see docs/LINK.md in its repo).
 * - status: is it installed (and which build)?
 * - open: start it; store: its Google Play page.
 * - query: read its progress provider (play sessions and answers). Both apps share a signature-level
 *   permission, so only apps signed with the same key can read each other. A SecurityException means
 *   the keys differ; a null cursor means it isn't installed. Both come back as an error code.
 * - setChildren: the child list Learn & Play reads from our own /children provider (FamilyProvider).
 */
@CapacitorPlugin(name = "LearnPlay")
public class LearnPlayPlugin extends Plugin {
    static final String PREFS = "everycoo_family";

    private boolean installed(String pkg) {
        try {
            getContext().getPackageManager().getPackageInfo(pkg, 0);
            return true;
        } catch (PackageManager.NameNotFoundException e) {
            return false;
        }
    }

    @PluginMethod
    public void status(PluginCall call) {
        JSArray pkgs = call.getArray("packages", new JSArray());
        JSObject r = new JSObject();
        r.put("installed", false);
        for (int i = 0; i < pkgs.length(); i++) {
            String p = pkgs.optString(i, "");
            if (!p.isEmpty() && installed(p)) {
                r.put("installed", true);
                r.put("pkg", p);
                break;
            }
        }
        call.resolve(r);
    }

    @PluginMethod
    public void open(PluginCall call) {
        String pkg = call.getString("pkg", "");
        Intent i = getContext().getPackageManager().getLaunchIntentForPackage(pkg);
        if (i == null) { call.reject("missing"); return; }
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(i);
        call.resolve();
    }

    @PluginMethod
    public void store(PluginCall call) {
        String pkg = call.getString("pkg", "app.everycoo.learnplay");
        Context c = getContext();
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + pkg));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            c.startActivity(i);
        } catch (Exception e) {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=" + pkg));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            c.startActivity(i);
        }
        call.resolve();
    }

    @PluginMethod
    public void query(PluginCall call) {
        String uri = call.getString("uri", "");
        if (!uri.startsWith("content://app.everycoo.learnplay.")) { call.reject("bad uri"); return; }
        ContentResolver cr = getContext().getContentResolver();
        try (Cursor c = cr.query(Uri.parse(uri), null, null, null, null)) {
            if (c == null) { call.reject("missing", "missing"); return; }
            String[] cols = c.getColumnNames();
            JSArray rows = new JSArray();
            while (c.moveToNext()) {
                JSObject row = new JSObject();
                for (int i = 0; i < cols.length; i++) {
                    switch (c.getType(i)) {
                        case Cursor.FIELD_TYPE_NULL: break;
                        case Cursor.FIELD_TYPE_INTEGER: row.put(cols[i], c.getLong(i)); break;
                        case Cursor.FIELD_TYPE_FLOAT: row.put(cols[i], c.getDouble(i)); break;
                        default: row.put(cols[i], c.getString(i));
                    }
                }
                rows.put(row);
            }
            JSObject r = new JSObject();
            r.put("rows", rows);
            call.resolve(r);
        } catch (SecurityException e) {
            call.reject("security", "security");
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()), "error");
        }
    }

    /** Coins for chores: one insert on Learn & Play's /coins. A repeated grant_id is ignored there, so retries are safe. */
    @PluginMethod
    public void grant(PluginCall call) {
        String pkg = call.getString("pkg", "");
        if (!"app.everycoo.learnplay".equals(pkg) && !"app.everycoo.learnplay.og".equals(pkg)) { call.reject("bad pkg"); return; }
        String grantId = call.getString("grant_id", "");
        String childId = call.getString("child_id", "");
        Integer amount = call.getInt("amount", 0);
        if (grantId.isEmpty() || childId.isEmpty() || amount == null || amount < 1 || amount > 500) { call.reject("bad grant"); return; }
        ContentValues v = new ContentValues();
        v.put("grant_id", grantId.length() > 100 ? grantId.substring(0, 100) : grantId);
        v.put("child_id", childId);
        v.put("amount", amount);
        String reason = call.getString("reason", null);
        if (reason != null) v.put("reason", reason.length() > 80 ? reason.substring(0, 80) : reason);
        try {
            Uri r = getContext().getContentResolver().insert(Uri.parse("content://" + pkg + ".play/coins"), v);
            JSObject o = new JSObject();
            o.put("ok", r != null);
            call.resolve(o);
        } catch (SecurityException e) {
            call.reject("security", "security");
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()), "error");
        }
    }

    /** Every child's chore badges (earned or not), for Learn & Play's trophy cabinet via FamilyProvider /badges. */
    @PluginMethod
    public void setBadges(PluginCall call) {
        JSArray rows = call.getArray("badges", new JSArray());
        getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("badges", rows.toString()).apply();
        try {
            getContext().getContentResolver().notifyChange(Uri.parse("content://" + getContext().getPackageName() + ".family/badges"), null);
        } catch (Exception ignored) { }
        call.resolve();
    }

    @PluginMethod
    public void setChildren(PluginCall call) {
        JSArray kids = call.getArray("children", new JSArray());
        SharedPreferences p = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        p.edit().putString("children", kids.toString()).apply();
        try {
            getContext().getContentResolver().notifyChange(Uri.parse("content://" + getContext().getPackageName() + ".family/children"), null);
        } catch (Exception ignored) { }
        call.resolve();
    }
}
