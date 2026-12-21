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
 * Read-only list of the children, for EveryCoo: Learn & Play so its profiles can match ours.
 * Only apps holding app.everycoo.permission.FAMILY_DATA (signature level, so only our own apps)
 * can read it, and only /children: id, name, birth, colour. Nothing else is exposed.
 */
public class FamilyProvider extends ContentProvider {
    @Override
    public boolean onCreate() { return true; }

    @Override
    public Cursor query(Uri uri, String[] projection, String selection, String[] selectionArgs, String sortOrder) {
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

    @Override
    public String getType(Uri uri) { return "vnd.android.cursor.dir/vnd.everycoo.child"; }
    @Override
    public Uri insert(Uri uri, ContentValues values) { return null; }
    @Override
    public int delete(Uri uri, String selection, String[] selectionArgs) { return 0; }
    @Override
    public int update(Uri uri, ContentValues values, String selection, String[] selectionArgs) { return 0; }
}
