package com.tradescreener.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.widget.RemoteViews;

public class TradeScreenerWidgetProvider extends AppWidgetProvider {
    private static final String ACTION_REFRESH = "com.tradescreener.app.WIDGET_REFRESH";
    private static final Handler TICK_HANDLER = new Handler(Looper.getMainLooper());
    private static Runnable tickRunnable = null;

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        bindAllWidgets(context, appWidgetManager, appWidgetIds);
        appWidgetManager.notifyAppWidgetViewDataChanged(appWidgetIds, R.id.widget_list);
        ensureLiveTickerLoop(context.getApplicationContext());
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        String action = intent.getAction();
        if (ACTION_REFRESH.equals(action) || Intent.ACTION_USER_PRESENT.equals(action) || Intent.ACTION_SCREEN_ON.equals(action)) {
            AppWidgetManager mgr = AppWidgetManager.getInstance(context);
            int[] ids = mgr.getAppWidgetIds(new ComponentName(context, TradeScreenerWidgetProvider.class));
            if (ids != null && ids.length > 0) {
                bindAllWidgets(context, mgr, ids);
                mgr.notifyAppWidgetViewDataChanged(ids, R.id.widget_list);
                ensureLiveTickerLoop(context.getApplicationContext());
            }
        }
    }

    @Override
    public void onDisabled(Context context) {
        super.onDisabled(context);
        if (tickRunnable != null) {
            TICK_HANDLER.removeCallbacks(tickRunnable);
            tickRunnable = null;
        }
    }

    private void bindAllWidgets(Context context, AppWidgetManager mgr, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.trade_screener_widget);

            Intent serviceIntent = new Intent(context, TradeScreenerWidgetService.class);
            serviceIntent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId);
            serviceIntent.setData(Uri.parse(serviceIntent.toUri(Intent.URI_INTENT_SCHEME)));
            views.setRemoteAdapter(R.id.widget_list, serviceIntent);

            // Tap header to launch app
            Intent launchIntent = new Intent(context, MainActivity.class);
            launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            PendingIntent launchPending = PendingIntent.getActivity(
                    context, 0, launchIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            views.setOnClickPendingIntent(R.id.widget_header, launchPending);

            // Tap Refresh badge
            Intent refreshIntent = new Intent(context, TradeScreenerWidgetProvider.class);
            refreshIntent.setAction(ACTION_REFRESH);
            PendingIntent refreshPending = PendingIntent.getBroadcast(
                    context, 1, refreshIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            views.setOnClickPendingIntent(R.id.widget_refresh, refreshPending);

            // Tap any equity/crypto row -> open MainActivity with widget_symbol extra
            Intent itemClickIntent = new Intent(context, MainActivity.class);
            itemClickIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            PendingIntent itemClickPending = PendingIntent.getActivity(
                    context, 2, itemClickIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_MUTABLE);
            views.setPendingIntentTemplate(R.id.widget_list, itemClickPending);

            mgr.updateAppWidget(appWidgetId, views);
        }
    }

    private void ensureLiveTickerLoop(Context appContext) {
        if (tickRunnable != null) return;
        tickRunnable = new Runnable() {
            @Override
            public void run() {
                try {
                    AppWidgetManager mgr = AppWidgetManager.getInstance(appContext);
                    int[] ids = mgr.getAppWidgetIds(new ComponentName(appContext, TradeScreenerWidgetProvider.class));
                    if (ids != null && ids.length > 0) {
                        mgr.notifyAppWidgetViewDataChanged(ids, R.id.widget_list);
                        TICK_HANDLER.postDelayed(this, 1000L);
                    } else {
                        tickRunnable = null;
                    }
                } catch (Exception ignored) {
                    TICK_HANDLER.postDelayed(this, 2000L);
                }
            }
        };
        TICK_HANDLER.postDelayed(tickRunnable, 1000L);
    }
}
