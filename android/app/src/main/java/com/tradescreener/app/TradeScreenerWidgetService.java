package com.tradescreener.app;

import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.widget.RemoteViews;
import android.widget.RemoteViewsService;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public class TradeScreenerWidgetService extends RemoteViewsService {
    public static final Map<String, double[]> CACHE = new ConcurrentHashMap<>();

    public static class WatchlistDef {
        public final String id;
        public final String name;
        public final List<String> symbols;

        public WatchlistDef(String id, String name, List<String> symbols) {
            this.id = id;
            this.name = name;
            this.symbols = symbols;
        }
    }

    private static final Map<String, String> DEFAULT_LABELS = new HashMap<>();
    private static final Map<String, double[]> DEFAULT_QUOTES = new HashMap<>();

    static {
        DEFAULT_LABELS.put("BTCUSDT", "BINANCE");
        DEFAULT_QUOTES.put("BTCUSDT", new double[]{47200.0, 1.25});
        DEFAULT_LABELS.put("BTCUSDT.P", "BINANCE FUTURES");
        DEFAULT_QUOTES.put("BTCUSDT.P", new double[]{47210.0, 1.28});
        DEFAULT_LABELS.put("ETHUSDT", "BINANCE");
        DEFAULT_QUOTES.put("ETHUSDT", new double[]{1485.0, 0.85});
        DEFAULT_LABELS.put("ETHUSDT.P", "BINANCE FUTURES");
        DEFAULT_QUOTES.put("ETHUSDT.P", new double[]{1486.0, 0.88});
        DEFAULT_LABELS.put("SOLUSDT", "BINANCE");
        DEFAULT_QUOTES.put("SOLUSDT", new double[]{62.20, 2.10});
        DEFAULT_LABELS.put("SOLUSDT.P", "BINANCE FUTURES");
        DEFAULT_QUOTES.put("SOLUSDT.P", new double[]{62.25, 2.12});
        DEFAULT_LABELS.put("BNBUSDT", "BINANCE");
        DEFAULT_QUOTES.put("BNBUSDT", new double[]{459.0, 1.12});
        DEFAULT_LABELS.put("XRPUSDT", "BINANCE");
        DEFAULT_QUOTES.put("XRPUSDT", new double[]{0.807, 1.65});
        DEFAULT_LABELS.put("XRPUSDT.P", "BINANCE FUTURES");
        DEFAULT_QUOTES.put("XRPUSDT.P", new double[]{0.808, 1.66});
        DEFAULT_LABELS.put("DOGEUSDT", "BINANCE");
        DEFAULT_QUOTES.put("DOGEUSDT", new double[]{0.0504, 4.12});
        DEFAULT_LABELS.put("DOGEUSDT.P", "BINANCE FUTURES");
        DEFAULT_QUOTES.put("DOGEUSDT.P", new double[]{0.0505, 4.15});
        DEFAULT_LABELS.put("ADAUSDT", "BINANCE");
        DEFAULT_QUOTES.put("ADAUSDT", new double[]{0.1315, 2.35});
        DEFAULT_LABELS.put("AAPL", "NASDAQ · Apple");
        DEFAULT_QUOTES.put("AAPL", new double[]{242.50, 0.65});
        DEFAULT_LABELS.put("NVDA", "NASDAQ · NVIDIA");
        DEFAULT_QUOTES.put("NVDA", new double[]{145.20, 1.90});
        DEFAULT_LABELS.put("TSLA", "NASDAQ · Tesla");
        DEFAULT_QUOTES.put("TSLA", new double[]{355.80, -0.45});
        DEFAULT_LABELS.put("MSFT", "NASDAQ · Microsoft");
        DEFAULT_QUOTES.put("MSFT", new double[]{438.10, 0.55});
        DEFAULT_LABELS.put("GOOGL", "NASDAQ · Alphabet");
        DEFAULT_QUOTES.put("GOOGL", new double[]{176.40, 0.72});
        DEFAULT_LABELS.put("AMZN", "NASDAQ · Amazon");
        DEFAULT_QUOTES.put("AMZN", new double[]{218.60, 1.12});
        DEFAULT_LABELS.put("META", "NASDAQ · Meta");
        DEFAULT_QUOTES.put("META", new double[]{590.00, 1.05});
        DEFAULT_LABELS.put("RELIANCE", "NSE · Reliance");
        DEFAULT_QUOTES.put("RELIANCE", new double[]{1315.40, 0.48});
        DEFAULT_LABELS.put("RELIANCE.NS", "NSE · Reliance");
        DEFAULT_QUOTES.put("RELIANCE.NS", new double[]{1315.40, 0.48});
        DEFAULT_LABELS.put("TCS", "NSE · TCS");
        DEFAULT_QUOTES.put("TCS", new double[]{4420.00, 0.34});
        DEFAULT_LABELS.put("TCS.NS", "NSE · TCS");
        DEFAULT_QUOTES.put("TCS.NS", new double[]{4420.00, 0.34});
        DEFAULT_LABELS.put("HDFCBANK", "NSE · HDFC Bank");
        DEFAULT_QUOTES.put("HDFCBANK", new double[]{1845.20, 0.62});
        DEFAULT_LABELS.put("INFY", "NSE · Infosys");
        DEFAULT_QUOTES.put("INFY", new double[]{1920.50, -0.28});
        DEFAULT_LABELS.put("INFY.NS", "NSE · Infosys");
        DEFAULT_QUOTES.put("INFY.NS", new double[]{1920.50, -0.28});
        DEFAULT_LABELS.put("XAUUSD", "OANDA · Gold");
        DEFAULT_QUOTES.put("XAUUSD", new double[]{2665.40, 0.78});
        DEFAULT_LABELS.put("XAGUSD", "OANDA · Silver");
        DEFAULT_QUOTES.put("XAGUSD", new double[]{31.42, 0.85});
        DEFAULT_LABELS.put("EURUSD", "OANDA · EUR/USD");
        DEFAULT_QUOTES.put("EURUSD", new double[]{1.0568, 0.24});
        DEFAULT_LABELS.put("GBPUSD", "OANDA · GBP/USD");
        DEFAULT_QUOTES.put("GBPUSD", new double[]{1.2742, 0.19});
        DEFAULT_LABELS.put("USDJPY", "OANDA · USD/JPY");
        DEFAULT_QUOTES.put("USDJPY", new double[]{149.85, -0.35});
        DEFAULT_LABELS.put("SPX", "SP · S&P 500");
        DEFAULT_QUOTES.put("SPX", new double[]{6045.0, 0.55});
        DEFAULT_LABELS.put("NDX", "NASDAQ · Nasdaq 100");
        DEFAULT_QUOTES.put("NDX", new double[]{21015.0, 0.85});
        DEFAULT_LABELS.put("DJI", "DJ · Dow 30");
        DEFAULT_QUOTES.put("DJI", new double[]{44820.0, 0.42});
        DEFAULT_LABELS.put("DXY", "TVC · Dollar Index");
        DEFAULT_QUOTES.put("DXY", new double[]{106.15, -0.18});
        DEFAULT_LABELS.put("NIFTY", "NSE · Nifty 50");
        DEFAULT_QUOTES.put("NIFTY", new double[]{24650.0, 0.64});
    }

    public static List<WatchlistDef> getAvailableWatchlists(Context context) {
        List<WatchlistDef> result = new ArrayList<>();
        String json = context.getSharedPreferences(
                TradeScreenerWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE
        ).getString(TradeScreenerWidgetProvider.KEY_SYNCED_JSON, null);

        List<String> mainSymbols = new ArrayList<>();
        if (json != null && !json.isEmpty()) {
            try {
                JSONObject root = new JSONObject(json);
                JSONArray mainArr = root.optJSONArray("main");
                if (mainArr != null) {
                    for (int i = 0; i < mainArr.length(); i++) {
                        String s = mainArr.optString(i, "").trim();
                        if (!s.isEmpty()) mainSymbols.add(s);
                    }
                }
                if (!mainSymbols.isEmpty()) {
                    result.add(new WatchlistDef("main", "Main Watchlist", mainSymbols));
                }
                JSONArray listsArr = root.optJSONArray("lists");
                if (listsArr != null) {
                    for (int i = 0; i < listsArr.length(); i++) {
                        JSONObject lObj = listsArr.optJSONObject(i);
                        if (lObj == null) continue;
                        String id = lObj.optString("id", "");
                        String name = lObj.optString("name", "");
                        if ("main".equals(id) || name.isEmpty()) continue;
                        JSONArray syms = lObj.optJSONArray("symbols");
                        List<String> symList = new ArrayList<>();
                        if (syms != null) {
                            for (int j = 0; j < syms.length(); j++) {
                                String sym = syms.optString(j, "").trim();
                                if (!sym.isEmpty()) symList.add(sym);
                            }
                        }
                        if (!symList.isEmpty()) {
                            result.add(new WatchlistDef(id, name, symList));
                        }
                    }
                }
            } catch (Exception ignored) {}
        }

        // Built-in category watchlists (Crypto, Perps, Stocks, Forex, Indices)
        result.add(new WatchlistDef("cat_crypto", "Crypto", Arrays.asList("BTCUSDT", "ETHUSDT", "SOLUSDT", "BNBUSDT", "XRPUSDT", "DOGEUSDT", "ADAUSDT")));
        result.add(new WatchlistDef("cat_perps", "Perps (.P)", Arrays.asList("BTCUSDT.P", "ETHUSDT.P", "SOLUSDT.P", "XRPUSDT.P", "DOGEUSDT.P")));
        result.add(new WatchlistDef("cat_stocks", "Stocks", Arrays.asList("NVDA", "AAPL", "TSLA", "MSFT", "GOOGL", "AMZN", "META", "RELIANCE.NS", "TCS.NS", "INFY.NS")));
        result.add(new WatchlistDef("cat_forex", "Forex", Arrays.asList("XAUUSD", "XAGUSD", "EURUSD", "GBPUSD", "USDJPY")));
        result.add(new WatchlistDef("cat_indices", "Indices", Arrays.asList("SPX", "NDX", "DJI", "DXY", "NIFTY")));

        return result;
    }

    public static WatchlistDef getActiveWatchlist(Context context) {
        List<WatchlistDef> lists = getAvailableWatchlists(context);
        int wlIdx = context.getSharedPreferences(
                TradeScreenerWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE
        ).getInt(TradeScreenerWidgetProvider.KEY_WATCHLIST_IDX, 0);
        if (wlIdx < 0 || wlIdx >= lists.size()) wlIdx = 0;
        return lists.get(wlIdx);
    }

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
            WatchlistDef active = getActiveWatchlist(context);
            for (String sym : active.symbols) {
                String upper = sym.toUpperCase();
                String label = DEFAULT_LABELS.getOrDefault(upper, upper.endsWith(".P") ? "BINANCE FUTURES" : "MARKET");
                double[] defQ = DEFAULT_QUOTES.getOrDefault(upper, new double[]{0.0, 0.0});
                items.add(new QuoteEntry(sym, label, defQ[0], defQ[1]));
            }
        }

        @Override
        public void onCreate() {}

        @Override
        public void onDataSetChanged() {
            initItems();
            for (QuoteEntry entry : items) {
                String upper = entry.symbol.toUpperCase();
                double[] cached = CACHE.get(upper);
                if (cached == null && upper.endsWith(".P")) {
                    cached = CACHE.get(upper.substring(0, upper.length() - 2));
                }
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

            String upper = item.symbol.toUpperCase();
            String priceStr;
            if (item.price <= 0) {
                priceStr = "—";
            } else if (upper.equals("EURUSD") || upper.equals("GBPUSD") || upper.equals("AUDUSD") || upper.equals("USDCAD") || upper.equals("USDCHF")) {
                priceStr = String.format(Locale.US, "%.4f", item.price);
            } else if (item.price < 1.0) {
                priceStr = String.format(Locale.US, "$%.4f", item.price);
            } else if (upper.equals("USDJPY")) {
                priceStr = String.format(Locale.US, "%.2f", item.price);
            } else if (upper.endsWith(".NS") || upper.equals("NIFTY")) {
                priceStr = String.format(Locale.US, "₹%,.2f", item.price);
            } else if (upper.equals("SPX") || upper.equals("NDX") || upper.equals("DJI") || upper.equals("DXY")) {
                priceStr = String.format(Locale.US, "%,.2f", item.price);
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
