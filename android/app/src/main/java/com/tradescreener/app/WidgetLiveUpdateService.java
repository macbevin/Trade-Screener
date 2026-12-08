package com.tradescreener.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import androidx.core.app.NotificationCompat;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

public class WidgetLiveUpdateService extends Service {
    private static final String CHANNEL_ID = "tv_widget_live";
    private static final int NOTIF_ID = 1001;
    private ScheduledExecutorService scheduler;
    private int tickCount = 0;

    @Override
    public void onCreate() {
        super.onCreate();
        createNotificationChannel();
        Intent launchIntent = new Intent(this, MainActivity.class);
        PendingIntent pending = PendingIntent.getActivity(
                this, 0, launchIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        Notification notif = new NotificationCompat.Builder(this, CHANNEL_ID)
                .setContentTitle("Trade Screener Live Widget")
                .setContentText("Streaming real-time market quotes")
                .setSmallIcon(R.mipmap.ic_launcher_round)
                .setPriority(NotificationCompat.PRIORITY_MIN)
                .setOngoing(true)
                .setSilent(true)
                .setContentIntent(pending)
                .build();

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(NOTIF_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC);
        } else {
            startForeground(NOTIF_ID, notif);
        }

        scheduler = Executors.newScheduledThreadPool(2);
        scheduler.scheduleWithFixedDelay(this::tickLiveQuotes, 0, 1, TimeUnit.SECONDS);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        if (scheduler != null) {
            scheduler.shutdownNow();
            scheduler = null;
        }
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private void createNotificationChannel() {
        NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "Trade Screener Live Widget",
                NotificationManager.IMPORTANCE_MIN
        );
        channel.setShowBadge(false);
        channel.setSound(null, null);
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm != null) nm.createNotificationChannel(channel);
    }

    private void tickLiveQuotes() {
        try {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm != null && !pm.isInteractive()) {
                return;
            }
            AppWidgetManager mgr = AppWidgetManager.getInstance(this);
            int[] ids = mgr.getAppWidgetIds(new ComponentName(this, TradeScreenerWidgetProvider.class));
            if (ids == null || ids.length == 0) {
                stopSelf();
                return;
            }

            fetchBinanceQuotes();
            if (tickCount % 4 == 0) {
                fetchYahooChartQuotes();
            }
            tickCount++;

            mgr.notifyAppWidgetViewDataChanged(ids, R.id.widget_list);
        } catch (Exception ignored) {}
    }

    private void fetchBinanceQuotes() {
        try {
            URL url = new URL("https://api.binance.com/api/v3/ticker/24hr?symbols=%5B%22BTCUSDT%22,%22ETHUSDT%22,%22SOLUSDT%22,%22BNBUSDT%22,%22XRPUSDT%22,%22DOGEUSDT%22,%22ADAUSDT%22%5D");
            HttpURLConnection conn = (HttpURLConnection) url.openConnection();
            conn.setConnectTimeout(1500);
            conn.setReadTimeout(1500);
            if (conn.getResponseCode() == 200) {
                BufferedReader reader = new BufferedReader(new InputStreamReader(conn.getInputStream()));
                StringBuilder sb = new StringBuilder();
                String line;
                while ((line = reader.readLine()) != null) sb.append(line);
                reader.close();
                JSONArray arr = new JSONArray(sb.toString());
                for (int i = 0; i < arr.length(); i++) {
                    JSONObject obj = arr.getJSONObject(i);
                    TradeScreenerWidgetService.CACHE.put(obj.getString("symbol"), new double[]{
                            Double.parseDouble(obj.getString("lastPrice")),
                            Double.parseDouble(obj.getString("priceChangePercent"))
                    });
                }
            }
            conn.disconnect();
        } catch (Exception ignored) {}
    }

    private void fetchYahooChartQuotes() {
        String[][] pairs = {
                {"AAPL", "AAPL"},
                {"NVDA", "NVDA"},
                {"TSLA", "TSLA"},
                {"MSFT", "MSFT"},
                {"GOOGL", "GOOGL"},
                {"AMZN", "AMZN"},
                {"RELIANCE.NS", "RELIANCE.NS"},
                {"RELIANCE", "RELIANCE.NS"},
                {"TCS.NS", "TCS.NS"},
                {"TCS", "TCS.NS"},
                {"HDFCBANK.NS", "HDFCBANK.NS"},
                {"HDFCBANK", "HDFCBANK.NS"},
                {"INFY.NS", "INFY.NS"},
                {"INFY", "INFY.NS"},
                {"EURUSD", "EURUSD=X"},
                {"GBPUSD", "GBPUSD=X"},
                {"USDJPY", "USDJPY=X"},
                {"XAUUSD", "GC=F"},
                {"XAGUSD", "SI=F"},
                {"SPX", "^GSPC"},
                {"NDX", "^IXIC"},
                {"DJI", "^DJI"},
                {"DXY", "DX-Y.NYB"},
                {"NIFTY", "^NSEI"}
        };
        for (String[] pair : pairs) {
            try {
                URL url = new URL("https://query1.finance.yahoo.com/v8/finance/chart/" + URLEncoder.encode(pair[1], "UTF-8") + "?interval=1m&range=1d");
                HttpURLConnection conn = (HttpURLConnection) url.openConnection();
                conn.setRequestProperty("User-Agent", "Mozilla/5.0");
                conn.setConnectTimeout(2000);
                conn.setReadTimeout(2000);
                if (conn.getResponseCode() == 200) {
                    BufferedReader reader = new BufferedReader(new InputStreamReader(conn.getInputStream()));
                    StringBuilder sb = new StringBuilder();
                    String line;
                    while ((line = reader.readLine()) != null) sb.append(line);
                    reader.close();
                    JSONObject root = new JSONObject(sb.toString());
                    JSONObject meta = root.getJSONObject("chart").getJSONArray("result").getJSONObject(0).getJSONObject("meta");
                    double price = meta.optDouble("regularMarketPrice", Double.NaN);
                    double prevClose = meta.optDouble("chartPreviousClose", meta.optDouble("previousClose", price));
                    if (!Double.isNaN(price) && prevClose > 0) {
                        double pct = ((price - prevClose) / prevClose) * 100.0;
                        TradeScreenerWidgetService.CACHE.put(pair[0], new double[]{price, pct});
                    }
                }
                conn.disconnect();
            } catch (Exception ignored) {}
        }
    }
}
