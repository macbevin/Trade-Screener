package com.tradescreener.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.widget.RemoteViews;
import java.util.List;

public class TradeScreenerWidgetProvider extends AppWidgetProvider {
    private static final String ACTION_REFRESH = "com.tradescreener.app.WIDGET_REFRESH";
    private static final String ACTION_SWITCH_WATCHLIST = "com.tradescreener.app.WIDGET_SWITCH_WATCHLIST";
    public static final String PREFS_NAME = "tv_widget_prefs";
    public static final String KEY_WATCHLIST_IDX = "watchlist_idx";
    public static final String KEY_SYNCED_JSON = "synced_watchlists_json";

    public static void refreshAllWidgets(Context context) {
        try {
            AppWidgetManager mgr = AppWidgetManager.getInstance(context);
            int[] ids = mgr.getAppWidgetIds(new ComponentName(context, TradeScreenerWidgetProvider.class));
            if (ids != null && ids.length > 0) {
                bindAllWidgetsStatic(context, mgr, ids);
                mgr.notifyAppWidgetViewDataChanged(ids, R.id.widget_list);
            }
        } catch (Exception ignored) {}
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        bindAllWidgetsStatic(context, appWidgetManager, appWidgetIds);
        startLiveService(context);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        String action = intent.getAction();
        if (ACTION_SWITCH_WATCHLIST.equals(action)) {
            List<TradeScreenerWidgetService.WatchlistDef> lists = TradeScreenerWidgetService.getAvailableWatchlists(context);
            int count = Math.max(1, lists.size());
            int cur = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).getInt(KEY_WATCHLIST_IDX, 0);
            int next = (cur + 1) % count;
            context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                    .edit()
                    .putInt(KEY_WATCHLIST_IDX, next)
                    .apply();
            refreshAllWidgets(context);
            return;
        }
        if (ACTION_REFRESH.equals(action) || Intent.ACTION_USER_PRESENT.equals(action) || Intent.ACTION_SCREEN_ON.equals(action)) {
            refreshAllWidgets(context);
            startLiveService(context);
        }
    }

    @Override
    public void onDisabled(Context context) {
        super.onDisabled(context);
        try {
            context.stopService(new Intent(context, WidgetLiveUpdateService.class));
        } catch (Exception ignored) {}
    }

    private void startLiveService(Context context) {
        try {
            Intent svc = new Intent(context, WidgetLiveUpdateService.class);
            context.startForegroundService(svc);
        } catch (Exception ignored) {}
    }

    private static void bindAllWidgetsStatic(Context context, AppWidgetManager mgr, int[] appWidgetIds) {
        List<TradeScreenerWidgetService.WatchlistDef> lists = TradeScreenerWidgetService.getAvailableWatchlists(context);
        int wlIdx = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).getInt(KEY_WATCHLIST_IDX, 0);
        if (wlIdx < 0 || wlIdx >= lists.size()) wlIdx = 0;
        String activeName = lists.isEmpty() ? "Main Watchlist" : lists.get(wlIdx).name;

        for (int appWidgetId : appWidgetIds) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.trade_screener_widget);
            views.setTextViewText(R.id.widget_watchlist_btn, activeName + " ▾");

            Intent serviceIntent = new Intent(context, TradeScreenerWidgetService.class);
            serviceIntent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId);
            serviceIntent.setData(Uri.parse(serviceIntent.toUri(Intent.URI_INTENT_SCHEME)));
            views.setRemoteAdapter(R.id.widget_list, serviceIntent);

            Intent launchIntent = new Intent(context, MainActivity.class);
            launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            PendingIntent launchPending = PendingIntent.getActivity(
                    context, 0, launchIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            views.setOnClickPendingIntent(R.id.widget_header, launchPending);

            Intent switchIntent = new Intent(context, TradeScreenerWidgetProvider.class);
            switchIntent.setAction(ACTION_SWITCH_WATCHLIST);
            PendingIntent switchPending = PendingIntent.getBroadcast(
                    context, 3, switchIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            views.setOnClickPendingIntent(R.id.widget_watchlist_btn, switchPending);

            Intent refreshIntent = new Intent(context, TradeScreenerWidgetProvider.class);
            refreshIntent.setAction(ACTION_REFRESH);
            PendingIntent refreshPending = PendingIntent.getBroadcast(
                    context, 1, refreshIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            views.setOnClickPendingIntent(R.id.widget_refresh, refreshPending);

            Intent itemClickIntent = new Intent(context, MainActivity.class);
            itemClickIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            PendingIntent itemClickPending = PendingIntent.getActivity(
                    context, 2, itemClickIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_MUTABLE);
            views.setPendingIntentTemplate(R.id.widget_list, itemClickPending);

            mgr.updateAppWidget(appWidgetId, views);
        }
    }
}
