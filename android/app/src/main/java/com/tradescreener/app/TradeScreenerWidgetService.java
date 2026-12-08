package com.tradescreener.app;

import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.widget.RemoteViews;
import android.widget.RemoteViewsService;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public class TradeScreenerWidgetService extends RemoteViewsService {
    public static final Map<String, double[]> CACHE = new ConcurrentHashMap<>();

    @Override
    public RemoteViewsFactory onGetViewFactory(Intent intent) {
        return new WidgetRemoteViewsFactory(this.getApplicationContext());
    }

    static class QuoteEntry {
        final String symbol;
        final String label;
        double price;
        double pct;

        QuoteEntry(String symbol, String label, double defaultPrice, double defaultPct) {
            this.symbol = symbol;
            this.label = label;
            this.price = defaultPrice;
            this.pct = defaultPct;
        }
    }

    static class WidgetRemoteViewsFactory implements RemoteViewsFactory {
        private final Context context;
        private final List<QuoteEntry> items = new ArrayList<>();

        WidgetRemoteViewsFactory(Context context) {
            this.context = context;
            initItems();
        }

        private void initItems() {
            items.clear();
            int wlIdx = context.getSharedPreferences(
                    TradeScreenerWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE
            ).getInt(TradeScreenerWidgetProvider.KEY_WATCHLIST_IDX, 0);

            if (wlIdx == 1) {
                // Crypto
                items.add(new QuoteEntry("BTCUSDT", "BINANCE", 96500.0, 1.25));
                items.add(new QuoteEntry("ETHUSDT", "BINANCE", 3650.0, 0.85));
                items.add(new QuoteEntry("SOLUSDT", "BINANCE", 232.0, 2.10));
                items.add(new QuoteEntry("BNBUSDT", "BINANCE", 642.0, 1.12));
                items.add(new QuoteEntry("XRPUSDT", "BINANCE", 2.18, 1.65));
                items.add(new QuoteEntry("DOGEUSDT", "BINANCE", 0.28, 4.12));
                items.add(new QuoteEntry("ADAUSDT", "BINANCE", 0.89, 2.35));
            } else if (wlIdx == 2) {
                // US Tech
                items.add(new QuoteEntry("AAPL", "NASDAQ · Apple", 242.50, 0.65));
                items.add(new QuoteEntry("NVDA", "NASDAQ · NVIDIA", 145.20, 1.90));
                items.add(new QuoteEntry("TSLA", "NASDAQ · Tesla", 355.80, -0.45));
                items.add(new QuoteEntry("MSFT", "NASDAQ · Microsoft", 438.10, 0.55));
                items.add(new QuoteEntry("GOOGL", "NASDAQ · Alphabet", 176.40, 0.72));
                items.add(new QuoteEntry("AMZN", "NASDAQ · Amazon", 218.60, 1.12));
            } else if (wlIdx == 3) {
                // India NSE
                items.add(new QuoteEntry("RELIANCE.NS", "NSE · Reliance", 1315.40, 0.48));
                items.add(new QuoteEntry("TCS.NS", "NSE · TCS", 4420.00, 0.34));
                items.add(new QuoteEntry("HDFCBANK.NS", "NSE · HDFC Bank", 1845.20, 0.62));
                items.add(new QuoteEntry("INFY.NS", "NSE · Infosys", 1920.50, -0.28));
            } else if (wlIdx == 4) {
                // Forex & Gold
                items.add(new QuoteEntry("XAUUSD", "COMEX · Gold", 2648.50, 0.42));
                items.add(new QuoteEntry("XAGUSD", "COMEX · Silver", 31.42, 0.85));
                items.add(new QuoteEntry("EURUSD", "FX · EUR/USD", 1.0562, 0.14));
                items.add(new QuoteEntry("GBPUSD", "FX · GBP/USD", 1.2742, 0.19));
                items.add(new QuoteEntry("USDJPY", "FX · USD/JPY", 149.85, -0.35));
            } else {
                // All Markets (Default)
                items.add(new QuoteEntry("BTCUSDT", "BINANCE", 96500.0, 1.25));
                items.add(new QuoteEntry("ETHUSDT", "BINANCE", 3650.0, 0.85));
                items.add(new QuoteEntry("SOLUSDT", "BINANCE", 232.0, 2.10));
                items.add(new QuoteEntry("AAPL", "NASDAQ · Apple", 242.50, 0.65));
                items.add(new QuoteEntry("NVDA", "NASDAQ · NVIDIA", 145.20, 1.90));
                items.add(new QuoteEntry("TSLA", "NASDAQ · Tesla", 355.80, -0.45));
                items.add(new QuoteEntry("MSFT", "NASDAQ · Microsoft", 438.10, 0.55));
                items.add(new QuoteEntry("GOOGL", "NASDAQ · Alphabet", 176.40, 0.72));
                items.add(new QuoteEntry("AMZN", "NASDAQ · Amazon", 218.60, 1.12));
                items.add(new QuoteEntry("RELIANCE.NS", "NSE · Reliance", 1315.40, 0.48));
                items.add(new QuoteEntry("TCS.NS", "NSE · TCS", 4420.00, 0.34));
                items.add(new QuoteEntry("INFY.NS", "NSE · Infosys", 1920.50, -0.28));
                items.add(new QuoteEntry("EURUSD", "FX · EUR/USD", 1.0562, 0.14));
                items.add(new QuoteEntry("XAUUSD", "COMEX · Gold", 2648.50, 0.42));
            }
        }

        @Override
        public void onCreate() {}

        @Override
        public void onDataSetChanged() {
            initItems();
            for (QuoteEntry entry : items) {
                double[] cached = CACHE.get(entry.symbol);
                if (cached != null) {
                    entry.price = cached[0];
                    entry.pct = cached[1];
                }
            }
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
            if (item.symbol.equals("EURUSD") || item.symbol.equals("GBPUSD") || item.symbol.equals("DOGEUSDT") || item.symbol.equals("ADAUSDT")) {
                priceStr = String.format(Locale.US, "%.4f", item.price);
            } else if (item.symbol.equals("USDJPY")) {
                priceStr = String.format(Locale.US, "%.2f", item.price);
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
