package app.eyebaby.tracker;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;
import android.net.Uri;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;

/** Draws everycoo's glassy quick-log widgets from the JSON the app pushes via WidgetBridgePlugin. */
public final class WidgetRenderer {

    static final String PREFS = "everycoo_widget";
    static final String KEY = "data";

    private static final int[] CELLS = { R.id.cell0, R.id.cell1, R.id.cell2, R.id.cell3, R.id.cell4, R.id.cell5, R.id.cell6, R.id.cell7, R.id.cell8, R.id.cell9,
        R.id.cell10, R.id.cell11, R.id.cell12, R.id.cell13, R.id.cell14, R.id.cell15, R.id.cell16, R.id.cell17, R.id.cell18, R.id.cell19 };
    private static final int[] EMOJI = { R.id.emoji0, R.id.emoji1, R.id.emoji2, R.id.emoji3, R.id.emoji4, R.id.emoji5, R.id.emoji6, R.id.emoji7, R.id.emoji8, R.id.emoji9,
        R.id.emoji10, R.id.emoji11, R.id.emoji12, R.id.emoji13, R.id.emoji14, R.id.emoji15, R.id.emoji16, R.id.emoji17, R.id.emoji18, R.id.emoji19 };
    private static final int[] LABEL = { R.id.label0, R.id.label1, R.id.label2, R.id.label3, R.id.label4, R.id.label5, R.id.label6, R.id.label7, R.id.label8, R.id.label9,
        R.id.label10, R.id.label11, R.id.label12, R.id.label13, R.id.label14, R.id.label15, R.id.label16, R.id.label17, R.id.label18, R.id.label19 };
    private static final int[] ROWS = { R.id.row0, R.id.row1, R.id.row2, R.id.row3 };
    private static final String[] CARD_KINDS = { "feed", "sleep", "nappy", "meds" };

    private static final String DEFAULT_JSON =
        "{\"dark\":true,\"glow\":1,\"alpha\":\"glass\",\"blobs\":[\"#22d3ee\",\"#a78bfa\",\"#34d399\",\"#6366f1\"],"
            + "\"title\":\"EveryCoo\",\"sub\":\"Open the app once to sync your buttons\","
            + "\"actions\":[{\"id\":\"breast\",\"emoji\":\"🤱\",\"label\":\"Breast\"},{\"id\":\"bottle\",\"emoji\":\"🍼\",\"label\":\"Bottle\"},"
            + "{\"id\":\"nappy\",\"emoji\":\"🧷\",\"label\":\"Nappy\"},{\"id\":\"sleep\",\"emoji\":\"💤\",\"label\":\"Sleep\"},"
            + "{\"id\":\"meds\",\"emoji\":\"💊\",\"label\":\"Medicine\"},{\"id\":\"temp\",\"emoji\":\"🌡️\",\"label\":\"Temp\"},"
            + "{\"id\":\"pump\",\"emoji\":\"🫙\",\"label\":\"Pump\"},{\"id\":\"milestone\",\"emoji\":\"⭐\",\"label\":\"Milestone\"}]}";

    private WidgetRenderer() {}

    static JSONObject load(Context ctx) {
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        try {
            return new JSONObject(p.getString(KEY, DEFAULT_JSON));
        } catch (Exception e) {
            try {
                return new JSONObject(DEFAULT_JSON);
            } catch (Exception ignored) {
                return new JSONObject();
            }
        }
    }

    static void save(Context ctx, String json) {
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, json).apply();
    }

    private static Class<?> cardClass(String kind) {
        switch (kind) {
            case "sleep": return SleepCardWidget.class;
            case "nappy": return NappyCardWidget.class;
            case "meds": return MedsCardWidget.class;
            default: return FeedCardWidget.class;
        }
    }

    static int count(Context ctx) {
        AppWidgetManager m = AppWidgetManager.getInstance(ctx);
        int n = m.getAppWidgetIds(new ComponentName(ctx, SmallWidget.class)).length
            + m.getAppWidgetIds(new ComponentName(ctx, LargeWidget.class)).length;
        for (String k : CARD_KINDS) n += m.getAppWidgetIds(new ComponentName(ctx, cardClass(k))).length;
        return n;
    }

    static void updateAll(Context ctx) {
        AppWidgetManager m = AppWidgetManager.getInstance(ctx);
        for (int id : m.getAppWidgetIds(new ComponentName(ctx, SmallWidget.class))) render(ctx, m, id, false);
        for (int id : m.getAppWidgetIds(new ComponentName(ctx, LargeWidget.class))) render(ctx, m, id, true);
        for (String k : CARD_KINDS) for (int id : m.getAppWidgetIds(new ComponentName(ctx, cardClass(k)))) renderCard(ctx, m, id, k);
    }

    /** The widget's size in dp: [width, height] (portrait uses min width and max height, as the launcher reports them). */
    private static int[] sizeOf(AppWidgetManager m, int widgetId, int defW, int defH) {
        Bundle o = m.getAppWidgetOptions(widgetId);
        int wDp = o != null ? o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0) : 0;
        int hDp = o != null ? o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0) : 0;
        if (wDp <= 0) wDp = defW;
        if (hDp <= 0) hDp = defH;
        return new int[] { wDp, hDp };
    }

    private static float clamp(float v, float lo, float hi) {
        return Math.max(lo, Math.min(hi, v));
    }

    /** A key-card widget (next feed, sleep, nappies, medicines). Text and button scale with its size. */
    static void renderCard(Context ctx, AppWidgetManager m, int widgetId, String kind) {
        JSONObject d = load(ctx);
        boolean dark = d.optBoolean("dark", true);
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_card);
        int[] sz = sizeOf(m, widgetId, 250, 110);
        int wDp = sz[0], hDp = sz[1];
        v.setImageViewBitmap(R.id.bg, drawGlass(ctx, wDp, hDp, d, dark));
        int text = dark ? 0xFFFFFFFF : 0xFF1F1A33;
        int soft = dark ? 0xB3FFFFFF : 0xB31F1A33;

        JSONObject cards = d.optJSONObject("cards");
        JSONObject c = cards != null ? cards.optJSONObject(kind) : null;
        boolean locked = d.optBoolean("cardsLocked", false) || c == null;
        String emoji = locked ? "⭐" : c.optString("emoji", "✨");
        String title = locked ? "EveryCoo" : c.optString("title", "");
        String big = locked ? (d.optBoolean("cardsLocked", false) ? "Part of Pro" : "Open EveryCoo once") : c.optString("big", "");
        String sub = locked ? (d.optBoolean("cardsLocked", false) ? "Tap to see what Pro includes" : "to fill in this card") : c.optString("sub", "");

        float h = hDp - 16f;
        float bigSp = clamp(h * 0.26f, 14, 30);
        float titleSp = clamp(h * 0.13f, 10, 15);
        float emojiSp = clamp(h * 0.30f, 18, 40);
        boolean showSub = hDp >= 100 && !sub.isEmpty();
        boolean showBtn = !locked && wDp >= 200 && c.has("action");
        boolean showTitle = hDp >= 70;

        v.setTextViewText(R.id.card_emoji, emoji);
        v.setTextViewTextSize(R.id.card_emoji, TypedValue.COMPLEX_UNIT_DIP, emojiSp);
        v.setTextViewText(R.id.card_title, title);
        v.setTextViewTextSize(R.id.card_title, TypedValue.COMPLEX_UNIT_DIP, titleSp);
        v.setTextColor(R.id.card_title, soft);
        v.setViewVisibility(R.id.card_title, showTitle ? View.VISIBLE : View.GONE);
        v.setTextViewText(R.id.card_big, big);
        v.setTextViewTextSize(R.id.card_big, TypedValue.COMPLEX_UNIT_DIP, bigSp);
        v.setTextColor(R.id.card_big, text);
        v.setTextViewText(R.id.card_sub, sub);
        v.setTextColor(R.id.card_sub, soft);
        v.setViewVisibility(R.id.card_sub, showSub ? View.VISIBLE : View.GONE);

        v.setViewVisibility(R.id.card_btn, showBtn ? View.VISIBLE : View.GONE);
        if (showBtn) {
            float btn = clamp(Math.min(h * 0.32f, wDp * 0.12f), 16, 30);
            v.setInt(R.id.card_btn, "setBackgroundResource", dark ? R.drawable.widget_cell_dark : R.drawable.widget_cell_light);
            v.setTextViewText(R.id.card_btn_emoji, c.optString("actionEmoji", "✨"));
            v.setTextViewTextSize(R.id.card_btn_emoji, TypedValue.COMPLEX_UNIT_DIP, btn);
            v.setTextViewText(R.id.card_btn_label, c.optString("actionLabel", ""));
            v.setTextColor(R.id.card_btn_label, text);
            v.setViewVisibility(R.id.card_btn_label, hDp >= 90 ? View.VISIBLE : View.GONE);
            v.setOnClickPendingIntent(R.id.card_btn, intentFor(ctx, "everycoo://quick/" + Uri.encode(c.optString("action", "")), widgetId * 32 + 2));
        }
        String open = locked ? "everycoo://quick/pro" : "everycoo://open/" + Uri.encode(c.optString("page", "today"));
        v.setOnClickPendingIntent(R.id.widget_root, intentFor(ctx, open, widgetId * 32 + 1));
        m.updateAppWidget(widgetId, v);
    }

    static void render(Context ctx, AppWidgetManager m, int widgetId, boolean large) {
        JSONObject d = load(ctx);
        // Free: the resizable widget shows a "Get Pro" button instead (the small 2x2 one works as normal).
        if (large && d.optJSONObject("locked") != null) d = d.optJSONObject("locked");
        boolean dark = d.optBoolean("dark", true);
        RemoteViews v = new RemoteViews(ctx.getPackageName(), large ? R.layout.widget_large : R.layout.widget_small);
        int[] sz = sizeOf(m, widgetId, large ? 320 : 160, large ? 200 : 160);
        int wDp = sz[0], hDp = sz[1];
        v.setImageViewBitmap(R.id.bg, drawGlass(ctx, wDp, hDp, d, dark));

        int text = dark ? 0xF2FFFFFF : 0xE61F1A33;
        int cellBg = dark ? R.drawable.widget_cell_dark : R.drawable.widget_cell_light;

        JSONArray acts = d.optJSONArray("actions");
        int n = acts == null ? 0 : acts.length();
        int cols = 2, rows = 2;
        boolean header = large;
        if (large) {
            // pick the rows and columns that fit the shape: as many buttons as fit at a comfortable size,
            // then the squarest buttons (a wide, short widget becomes one row; a tall, thin one a column)
            header = hDp >= 150 && wDp >= 200;
            float aw = wDp - 16, ah = hDp - 16 - (header ? 44 : 0);
            int best = -1; float bestSq = -1, bestSide = -1;
            cols = 1; rows = 1;
            for (int c = 1; c <= 5; c++) {
                for (int r = 1; r <= 4; r++) {
                    if ((c - 1) * r >= n && c > 1) continue; // a whole empty column
                    if (c * (r - 1) >= n && r > 1) continue; // a whole empty row
                    float cw = aw / c - 6, ch = ah / r - 6;
                    float side = Math.min(cw, ch);
                    if (side < 40 && !(c == 1 && r == 1)) continue;
                    int shown = Math.min(n, c * r);
                    float sq = Math.min(cw, ch) / Math.max(cw, ch);
                    boolean better = shown > best || (shown == best && (sq > bestSq + 0.05f || (Math.abs(sq - bestSq) <= 0.05f && side > bestSide)));
                    if (better) { best = shown; bestSq = sq; bestSide = side; cols = c; rows = r; }
                }
            }
        }
        int slots = large ? cols * rows : 4;
        float cellW = large ? (wDp - 16f) / cols - 6 : (wDp - 16f) / 2 - 6;
        float cellH = large ? (hDp - 16f - (header ? 44 : 0)) / rows - 6 : (hDp - 16f) / 2 - 6;
        float side = Math.min(cellW, cellH);
        float emojiSp = clamp(side * 0.42f, 14, 44);
        float labelSp = clamp(Math.min(cellW * 0.16f, side * 0.17f), 9, 15);
        boolean labels = cellH >= 54 && cellW >= 48;

        if (large) {
            for (int r = 0; r < ROWS.length; r++) v.setViewVisibility(ROWS[r], r < rows ? View.VISIBLE : View.GONE);
            v.setViewVisibility(R.id.header, header ? View.VISIBLE : View.GONE);
        }
        int total = large ? CELLS.length : 4;
        for (int cell = 0; cell < total; cell++) {
            int r = large ? cell / 5 : 0, c = large ? cell % 5 : cell;
            if (large && (r >= rows || c >= cols)) { v.setViewVisibility(CELLS[cell], View.GONE); continue; }
            int i = large ? r * cols + c : cell;
            if (i >= n || i >= slots) { v.setViewVisibility(CELLS[cell], View.INVISIBLE); continue; }
            JSONObject a = acts.optJSONObject(i);
            if (a == null) continue;
            String id = a.optString("id", "");
            v.setViewVisibility(CELLS[cell], View.VISIBLE);
            v.setInt(CELLS[cell], "setBackgroundResource", cellBg);
            v.setTextViewText(EMOJI[cell], a.optString("emoji", "✨"));
            v.setTextViewText(LABEL[cell], a.optString("label", ""));
            v.setTextColor(LABEL[cell], text);
            if (large) {
                v.setTextViewTextSize(EMOJI[cell], TypedValue.COMPLEX_UNIT_DIP, emojiSp);
                v.setTextViewTextSize(LABEL[cell], TypedValue.COMPLEX_UNIT_DIP, labelSp);
                v.setViewVisibility(LABEL[cell], labels ? View.VISIBLE : View.GONE);
            }
            v.setOnClickPendingIntent(CELLS[cell], intentFor(ctx, "everycoo://quick/" + Uri.encode(id), widgetId * 32 + cell + 1));
        }

        if (large) {
            v.setTextViewText(R.id.title, d.optString("title", "everycoo"));
            v.setTextViewText(R.id.sub, d.optString("sub", ""));
            v.setTextColor(R.id.title, dark ? 0xFFFFFFFF : 0xFF1F1A33);
            v.setTextColor(R.id.sub, dark ? 0xB3FFFFFF : 0xB31F1A33);
            v.setOnClickPendingIntent(R.id.header, intentFor(ctx, "everycoo://open/today", widgetId * 32));
        }
        v.setOnClickPendingIntent(R.id.widget_root, intentFor(ctx, "everycoo://open/today", widgetId * 32 + 31));
        m.updateAppWidget(widgetId, v);
    }

    private static PendingIntent intentFor(Context ctx, String url, int requestCode) {
        Intent i = new Intent(ctx, MainActivity.class);
        i.setAction(Intent.ACTION_VIEW);
        i.setData(Uri.parse(url));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(ctx, requestCode, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static int parse(String hex, int fallback) {
        try {
            return Color.parseColor(hex);
        } catch (Exception e) {
            return fallback;
        }
    }

    private static int withAlpha(int c, float a) {
        return Color.argb(Math.max(0, Math.min(255, Math.round(a * 255))), Color.red(c), Color.green(c), Color.blue(c));
    }

    /** Translucent rounded "glass" with the app's glow blobs bleeding in from the corners. */
    static Bitmap drawGlass(Context ctx, int wDp, int hDp, JSONObject d, boolean dark) {
        float density = ctx.getResources().getDisplayMetrics().density;
        float scale = density;
        // Keep the bitmap well under RemoteViews' memory limit.
        float maxPx = 900f;
        if (wDp * scale > maxPx) scale = maxPx / wDp;
        if (hDp * scale > maxPx) scale = Math.min(scale, maxPx / hDp);
        int w = Math.max(40, Math.round(wDp * scale));
        int h = Math.max(40, Math.round(hDp * scale));
        Bitmap bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(bmp);
        float r = 26 * scale;
        RectF rect = new RectF(0, 0, w, h);
        Path clip = new Path();
        clip.addRoundRect(rect, r, r, Path.Direction.CW);
        c.clipPath(clip);

        String alpha = d.optString("alpha", "glass");
        float baseA = "clear".equals(alpha) ? 0.32f : "solid".equals(alpha) ? 0.94f : 0.62f;
        float glow = (float) Math.max(0.2, Math.min(1.6, d.optDouble("glow", 1)));

        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setColor(withAlpha(dark ? 0xFF0B0716 : 0xFFF4F1FB, baseA));
        c.drawRect(rect, p);

        JSONArray blobs = d.optJSONArray("blobs");
        float[][] spots = { { 0.08f, 0.05f }, { 0.95f, 0.15f }, { 0.85f, 1.0f }, { 0.1f, 0.95f } };
        float rad = Math.max(w, h) * 0.75f;
        float blobA = (dark ? 0.5f : 0.38f) * glow;
        for (int i = 0; i < 4; i++) {
            int col = parse(blobs != null ? blobs.optString(i, "#8be9fd") : "#8be9fd", 0xFF8BE9FD);
            Paint g = new Paint(Paint.ANTI_ALIAS_FLAG);
            g.setShader(new RadialGradient(spots[i][0] * w, spots[i][1] * h, rad, withAlpha(col, Math.min(1f, blobA)), withAlpha(col, 0f), Shader.TileMode.CLAMP));
            c.drawRect(rect, g);
        }

        // Sheen across the top-left, like the in-app glass.
        Paint sheen = new Paint(Paint.ANTI_ALIAS_FLAG);
        sheen.setShader(new LinearGradient(0, 0, w * 0.7f, h, withAlpha(Color.WHITE, dark ? 0.16f : 0.45f), withAlpha(Color.WHITE, 0f), Shader.TileMode.CLAMP));
        c.drawRect(rect, sheen);

        Paint stroke = new Paint(Paint.ANTI_ALIAS_FLAG);
        stroke.setStyle(Paint.Style.STROKE);
        stroke.setStrokeWidth(Math.max(1f, 1.2f * scale));
        stroke.setColor(withAlpha(Color.WHITE, dark ? 0.22f : 0.7f));
        float half = stroke.getStrokeWidth() / 2;
        c.drawRoundRect(new RectF(half, half, w - half, h - half), r - half, r - half, stroke);
        return bmp;
    }
}
