package com.tradescreener.app;

import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.widget.RemoteViews;
import android.widget.RemoteViewsService;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public class TradeScreenerWidgetService extends RemoteViewsService {
    @Override
    public RemoteViewsFactory onGetViewFactory(Intent intent) {
        return new WidgetRemoteViewsFactory(this.getApplicationContext());
    }

    static class QuoteEntry {
        final String symbol;
        final String label;
        final String yahooTicker;
        final boolean isCrypto;
        double price;
        double pct;

        QuoteEntry(String symbol, String label, String yahooTicker, boolean isCrypto, double defaultPrice, double defaultPct) {
            this.symbol = symbol;
            this.label = label;
            this.yahooTicker = yahooTicker;
            this.isCrypto = isCrypto;
            this.price = defaultPrice;
            this.pct = defaultPct;
        }
    }

    static class WidgetRemoteViewsFactory implements RemoteViewsFactory {
        private final Context context;
        private final List<QuoteEntry> items = new ArrayList<>();
        private static final Map<String, double[]> CACHE = new ConcurrentHashMap<>();

        WidgetRemoteViewsFactory(Context context) {
            this.context = context;
            initItems();
        }

        private void initItems() {
            items.clear();
            items.add(new QuoteEntry("BTCUSDT", "BINANCE", "BTCUSDT", true, 96500.0, 1.25));
            items.add(new QuoteEntry("ETHUSDT", "BINANCE", "ETHUSDT", true, 3650.0, 0.85));
            items.add(new QuoteEntry("SOLUSDT", "BINANCE", "SOLUSDT", true, 232.0, 2.10));
            items.add(new QuoteEntry("AAPL", "NASDAQ · Apple", "AAPL", false, 242.50, 0.65));
            items.add(new QuoteEntry("NVDA", "NASDAQ · NVIDIA", "NVDA", false, 145.20, 1.90));
            items.add(new QuoteEntry("TSLA", "NASDAQ · Tesla", "TSLA", false, 355.80, -0.45));
            items.add(new QuoteEntry("MSFT", "NASDAQ · Microsoft", "MSFT", false, 438.10, 0.55));
            items.add(new QuoteEntry("GOOGL", "NASDAQ · Alphabet", "GOOGL", false, 176.40, 0.72));
            items.add(new QuoteEntry("AMZN", "NASDAQ · Amazon", "AMZN", false, 218.60, 1.12));
            items.add(new QuoteEntry("RELIANCE.NS", "NSE · Reliance", "RELIANCE.NS", false, 1315.40, 0.48));
            items.add(new QuoteEntry("TCS.NS", "NSE · TCS", "TCS.NS", false, 4420.00, 0.34));
            items.add(new QuoteEntry("INFY.NS", "NSE · Infosys", "INFY.NS", false, 1920.50, -0.28));
            items.add(new QuoteEntry("EURUSD", "FX · EUR/USD", "EURUSD=X", false, 1.0562, 0.14));
            items.add(new QuoteEntry("XAUUSD", "COMEX · Gold", "GC=F", false, 2648.50, 0.42));
        }

        @Override
        public void onCreate() {}

        @Override
        public void onDataSetChanged() {
            fetchBinanceQuotes();
            fetchYahooQuotes();
            for (QuoteEntry entry : items) {
                double[] cached = CACHE.get(entry.symbol);
                if (cached != null) {
                    entry.price = cached[0];
                    entry.pct = cached[1];
                }
            }
        }

        private void fetchBinanceQuotes() {
            try {
                URL url = new URL("https://api.binance.com/api/v3/ticker/24hr?symbols=%5B%22BTCUSDT%22,%22ETHUSDT%22,%22SOLUSDT%22%5D");
                HttpURLConnection conn = (HttpURLConnection) url.openConnection();
                conn.setConnectTimeout(3500);
                conn.setReadTimeout(3500);
                if (conn.getResponseCode() == 200) {
                    BufferedReader reader = new BufferedReader(new InputStreamReader(conn.getInputStream()));
                    StringBuilder sb = new StringBuilder();
                    String line;
                    while ((line = reader.readLine()) != null) sb.append(line);
                    reader.close();
                    JSONArray arr = new JSONArray(sb.toString());
                    for (int i = 0; i < arr.length(); i++) {
                        JSONObject obj = arr.getJSONObject(i);
                        CACHE.put(obj.getString("symbol"), new double[]{
                                Double.parseDouble(obj.getString("lastPrice")),
                                Double.parseDouble(obj.getString("priceChangePercent"))
                        });
                    }
                }
                conn.disconnect();
            } catch (Exception ignored) {}
        }

        private void fetchYahooQuotes() {
            try {
                StringBuilder syms = new StringBuilder();
                for (QuoteEntry e : items) {
                    if (!e.isCrypto) {
                        if (syms.length() > 0) syms.append(",");
                        syms.append(e.yahooTicker);
                    }
                }
                URL url = new URL("https://query1.finance.yahoo.com/v7/finance/quote?symbols=" + URLEncoder.encode(syms.toString(), "UTF-8"));
                HttpURLConnection conn = (HttpURLConnection) url.openConnection();
                conn.setRequestProperty("User-Agent", "Mozilla/5.0");
                conn.setConnectTimeout(3500);
                conn.setReadTimeout(3500);
                if (conn.getResponseCode() == 200) {
                    BufferedReader reader = new BufferedReader(new InputStreamReader(conn.getInputStream()));
                    StringBuilder sb = new StringBuilder();
                    String line;
                    while ((line = reader.readLine()) != null) sb.append(line);
                    reader.close();
                    JSONObject root = new JSONObject(sb.toString());
                    JSONArray results = root.getJSONObject("quoteResponse").getJSONArray("result");
                    for (int i = 0; i < results.length(); i++) {
                        JSONObject q = results.getJSONObject(i);
                        String ySym = q.optString("symbol");
                        double price = q.optDouble("regularMarketPrice", Double.NaN);
                        double pct = q.optDouble("regularMarketChangePercent", 0.0);
                        if (!Double.isNaN(price)) {
                            for (QuoteEntry e : items) {
                                if (e.yahooTicker.equalsIgnoreCase(ySym)) {
                                    CACHE.put(e.symbol, new double[]{price, pct});
                                }
                            }
                        }
                    }
                }
                conn.disconnect();
            } catch (Exception ignored) {}
        }

        @Override
        public void onDestroy() {
            items.clear();
        }

        @Override
        public int getCount() {
            return items.size();
        }

        @Override
        public RemoteViews getViewAt(int position) {
            if (position < 0 || position >= items.size()) return null;
            QuoteEntry item = items.get(position);
            RemoteViews rv = new RemoteViews(context.getPackageName(), R.layout.trade_screener_widget_item);
            rv.setTextViewText(R.id.item_symbol, item.symbol);
            rv.setTextViewText(R.id.item_name, item.label);

            String priceStr;
            if (item.symbol.equals("EURUSD")) {
                priceStr = String.format(Locale.US, "%.4f", item.price);
            } else if (item.symbol.endsWith(".NS")) {
                priceStr = String.format(Locale.US, "₹%,.2f", item.price);
            } else if (item.price >= 1000) {
                priceStr = String.format(Locale.US, "$%,.2f", item.price);
            } else {
                priceStr = String.format(Locale.US, "$%.2f", item.price);
            }

            String pctStr = String.format(Locale.US, "%s%.2f%%", item.pct >= 0 ? "+" : "", item.pct);
            rv.setTextViewText(R.id.item_price, priceStr);
            rv.setTextViewText(R.id.item_change, pctStr);
            rv.setTextColor(R.id.item_change, item.pct >= 0 ? Color.parseColor("#089981") : Color.parseColor("#F23645"));

            Intent fillIntent = new Intent();
            fillIntent.putExtra("widget_symbol", item.symbol);
            rv.setOnClickFillInIntent(R.id.widget_item_root, fillIntent);
            return rv;
        }

        @Override
        public RemoteViews getLoadingView() {
            return null;
        }

        @Override
        public int getViewTypeCount() {
            return 1;
        }

        @Override
        public long getItemId(int position) {
            return position;
        }

        @Override
        public boolean hasStableIds() {
            return true;
        }
    }
}
