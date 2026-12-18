package app.eyebaby.tracker;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;

/**
 * Long-press a widget → its pencil (reconfigure) opens this: it hands straight over to the app's
 * "This widget's look" sheet for that widget, and lets the home screen keep the widget as it is.
 */
public class WidgetConfigActivity extends Activity {
    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        int id = getIntent() != null
            ? getIntent().getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID)
            : AppWidgetManager.INVALID_APPWIDGET_ID;
        Intent result = new Intent();
        result.putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id);
        setResult(RESULT_OK, result);
        if (id != AppWidgetManager.INVALID_APPWIDGET_ID) {
            Intent open = new Intent(this, MainActivity.class);
            open.setAction(Intent.ACTION_VIEW);
            open.setData(Uri.parse("everycoo://widget/" + id));
            open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            startActivity(open);
        }
        finish();
    }
}
