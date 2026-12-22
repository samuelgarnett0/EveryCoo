package app.eyebaby.tracker;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Read-only list of the children (and their chore badges), for EveryCoo: Learn & Play.
 * Only apps holding app.everycoo.permission.FAMILY_DATA (signature level, so only our own apps)
 * can read it, and only /children (id, name, birth, colour) and /badges. Nothing else is exposed.
 */
public class FamilyProvider extends ContentProvider {
    @Override
    public boolean onCreate() { return true; }

    @Override
    public Cursor query(Uri uri, String[] projection, String selection, String[] selectionArgs, String sortOrder) {
        if ("/badges".equals(uri.getPath())) return badges(uri);
        if (!"/children".equals(uri.getPath())) return null;
        MatrixCursor c = new MatrixCursor(new String[] { "id", "name", "birth", "colour" });
        try {
            String raw = getContext().getSharedPreferences(LearnPlayPlugin.PREFS, Context.MODE_PRIVATE).getString("children", "[]");
            JSONArray a = new JSONArray(raw);
            for (int i = 0; i < a.length(); i++) {
                JSONObject k = a.getJSONObject(i);
                c.addRow(new Object[] { k.optString("id"), k.optString("name"), k.optString("birth"), k.optString("colour") });
            }
        } catch (Exception ignored) { }
        c.setNotificationUri(getContext().getContentResolver(), uri);
        return c;
    }

    /** Chore badges per child (from the app's badgesFor), earned or not. Read-only. */
    private Cursor badges(Uri uri) {
        String[] cols = { "child_id", "badge_id", "group", "title", "emoji", "desc", "tier", "shape", "earned", "progress", "have", "need" };
        MatrixCursor c = new MatrixCursor(cols);
        try {
            String raw = getContext().getSharedPreferences(LearnPlayPlugin.PREFS, Context.MODE_PRIVATE).getString("badges", "[]");
            JSONArray a = new JSONArray(raw);
            for (int i = 0; i < a.length(); i++) {
                JSONObject b = a.getJSONObject(i);
                c.addRow(new Object[] {
                    b.optString("child_id"), b.optString("badge_id"), b.optString("group"), b.optString("title"),
                    b.optString("emoji"), b.optString("desc"), b.optString("tier"), b.optString("shape"),
                    b.isNull("earned") ? null : b.optString("earned", null), b.optDouble("progress", 0), b.optLong("have", 0), b.optLong("need", 0) });
            }
        } catch (Exception ignored) { }
        c.setNotificationUri(getContext().getContentResolver(), uri);
        return c;
    }

    @Override
    public String getType(Uri uri) { return "vnd.android.cursor.dir/vnd.everycoo.child"; }
    @Override
    public Uri insert(Uri uri, ContentValues values) { return null; }
    @Override
    public int delete(Uri uri, String selection, String[] selectionArgs) { return 0; }
    @Override
    public int update(Uri uri, ContentValues values, String selection, String[] selectionArgs) { return 0; }
}
