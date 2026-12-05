package com.tradescreener.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.Executors;

public class TradeScreenerWidgetProvider extends AppWidgetProvider {
    private static final String ACTION_REFRESH = "com.tradescreener.app.WIDGET_REFRESH";
    private static final String[] SYMBOLS = {"BTCUSDT", "ETHUSDT", "SOLUSDT", "BNBUSDT"};
    private static final int[] PRICE_IDS = {R.id.price_1, R.id.price_2, R.id.price_3, R.id.price_4};
    private static final int[] CHG_IDS = {R.id.chg_1, R.id.chg_2, R.id.chg_3, R.id.chg_4};

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        updateWidgetsAsync(context, appWidgetManager, appWidgetIds);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (ACTION_REFRESH.equals(intent.getAction())) {
            AppWidgetManager mgr = AppWidgetManager.getInstance(context);
            int[] ids = mgr.getAppWidgetIds(new ComponentName(context, TradeScreenerWidgetProvider.class));
            updateWidgetsAsync(context, mgr, ids);
        }
    }

    private void updateWidgetsAsync(Context context, AppWidgetManager mgr, int[] appWidgetIds) {
        // Attach click intents immediately
        for (int appWidgetId : appWidgetIds) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.trade_screener_widget);
            Intent launchIntent = new Intent(context, MainActivity.class);
            PendingIntent launchPending = PendingIntent.getActivity(
                    context, 0, launchIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            views.setOnClickPendingIntent(R.id.widget_root, launchPending);

            Intent refreshIntent = new Intent(context, TradeScreenerWidgetProvider.class);
            refreshIntent.setAction(ACTION_REFRESH);
            PendingIntent refreshPending = PendingIntent.getBroadcast(
                    context, 1, refreshIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            views.setOnClickPendingIntent(R.id.widget_refresh, refreshPending);

            mgr.updateAppWidget(appWidgetId, views);
        }

        // Fetch live prices in background
        Executors.newSingleThreadExecutor().execute(() -> {
            Map<String, double[]> quotes = fetchBinanceQuotes();
            if (quotes.isEmpty()) return;

            for (int appWidgetId : appWidgetIds) {
                RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.trade_screener_widget);
                Intent launchIntent = new Intent(context, MainActivity.class);
                PendingIntent launchPending = PendingIntent.getActivity(
                        context, 0, launchIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                views.setOnClickPendingIntent(R.id.widget_root, launchPending);

                Intent refreshIntent = new Intent(context, TradeScreenerWidgetProvider.class);
                refreshIntent.setAction(ACTION_REFRESH);
                PendingIntent refreshPending = PendingIntent.getBroadcast(
                        context, 1, refreshIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                views.setOnClickPendingIntent(R.id.widget_refresh, refreshPending);

                for (int i = 0; i < SYMBOLS.length; i++) {
                    double[] vals = quotes.get(SYMBOLS[i]);
                    if (vals != null) {
                        double price = vals[0];
                        double pct = vals[1];
                        String priceStr = price >= 1000
                                ? String.format(Locale.US, "$%,.2f", price)
                                : String.format(Locale.US, "$%.2f", price);
                        String pctStr = String.format(Locale.US, "%s%.2f%%", pct >= 0 ? "+" : "", pct);
                        views.setTextViewText(PRICE_IDS[i], priceStr);
                        views.setTextViewText(CHG_IDS[i], pctStr);
                        views.setTextColor(CHG_IDS[i], pct >= 0 ? Color.parseColor("#089981") : Color.parseColor("#F23645"));
                    }
                }
                mgr.updateAppWidget(appWidgetId, views);
            }
        });
    }

    private Map<String, double[]> fetchBinanceQuotes() {
        Map<String, double[]> result = new HashMap<>();
        try {
            URL url = new URL("https://api.binance.com/api/v3/ticker/24hr?symbols=%5B%22BTCUSDT%22,%22ETHUSDT%22,%22SOLUSDT%22,%22BNBUSDT%22%5D");
            HttpURLConnection conn = (HttpURLConnection) url.openConnection();
            conn.setConnectTimeout(6000);
            conn.setReadTimeout(6000);
            if (conn.getResponseCode() == 200) {
                BufferedReader reader = new BufferedReader(new InputStreamReader(conn.getInputStream()));
                StringBuilder sb = new StringBuilder();
                String line;
                while ((line = reader.readLine()) != null) sb.append(line);
                reader.close();
                JSONArray arr = new JSONArray(sb.toString());
                for (int i = 0; i < arr.length(); i++) {
                    JSONObject obj = arr.getJSONObject(i);
                    String sym = obj.getString("symbol");
                    double price = Double.parseDouble(obj.getString("lastPrice"));
                    double pct = Double.parseDouble(obj.getString("priceChangePercent"));
                    result.put(sym, new double[]{price, pct});
                }
            }
            conn.disconnect();
        } catch (Exception ignored) {}
        return result;
    }
}
