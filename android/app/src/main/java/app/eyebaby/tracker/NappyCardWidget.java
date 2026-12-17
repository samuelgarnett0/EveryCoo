package app.eyebaby.tracker;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.os.Bundle;

/** Home-screen card: the last nappy, wee and poo (Pro). */
public class NappyCardWidget extends AppWidgetProvider {

    @Override
    public void onUpdate(Context ctx, AppWidgetManager m, int[] ids) {
        for (int id : ids) WidgetRenderer.renderCard(ctx, m, id, "nappy");
    }

    @Override
    public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager m, int id, Bundle options) {
        WidgetRenderer.renderCard(ctx, m, id, "nappy");
    }
}
