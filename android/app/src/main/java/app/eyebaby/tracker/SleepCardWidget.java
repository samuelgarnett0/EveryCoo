package app.eyebaby.tracker;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.os.Bundle;

/** Home-screen card: asleep or awake since, and the next nap or wake-up (Pro). */
public class SleepCardWidget extends AppWidgetProvider {

    @Override
    public void onUpdate(Context ctx, AppWidgetManager m, int[] ids) {
        for (int id : ids) WidgetRenderer.renderCard(ctx, m, id, "sleep");
    }

    @Override
    public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager m, int id, Bundle options) {
        WidgetRenderer.renderCard(ctx, m, id, "sleep");
    }
}
