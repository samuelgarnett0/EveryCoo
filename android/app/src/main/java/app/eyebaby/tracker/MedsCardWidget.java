package app.eyebaby.tracker;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.os.Bundle;

/** Home-screen card: when the next dose can be given (Pro). */
public class MedsCardWidget extends AppWidgetProvider {

    @Override
    public void onUpdate(Context ctx, AppWidgetManager m, int[] ids) {
        for (int id : ids) WidgetRenderer.renderCard(ctx, m, id, "meds");
    }

    @Override
    public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager m, int id, Bundle options) {
        WidgetRenderer.renderCard(ctx, m, id, "meds");
    }
}
