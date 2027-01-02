package com.kindword.app;

import android.Manifest;
import android.accounts.Account;
import android.accounts.AccountManager;
import android.accounts.AuthenticatorException;
import android.accounts.OperationCanceledException;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.provider.Settings;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.JsResult;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;

/**
 * Opens the Kindword website, so changes to the website show in the app by themselves.
 * When the website cannot be reached, the app shows the copy of the pages that is stored inside it.
 */
public class MainActivity extends Activity {
    private static final int CHOOSE_FILE = 1;
    private static final int CHOOSE_ACCOUNT = 2;
    private static final int ALLOW_NEWS = 3;
    private static final String GOOGLE = "com.google";

    private static final int TOO_SLOW = 15 * 1000;
    private static final int LONG_AWAY = 3 * 60 * 60 * 1000;

    private String website; // from apps.json, for example https://example.com/
    private String host;
    private String kind; // site or admin
    private volatile boolean stored; // showing the copy inside the app
    private long openedAt, leftAt;
    private String page = ""; // what a notification opens
    private long askedAt;
    private final Runnable tooSlow = this::showStored;

    private WebView web;
    private ValueCallback<Uri[]> chosen; // waiting for a file from the phone
    private String googleClient; // the Firebase project that a Google login is for

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        Files.clear(this);

        try {
            Bundle details = getPackageManager().getApplicationInfo(getPackageName(), PackageManager.GET_META_DATA).metaData;
            website = details.getString("website");
            kind = details.getString("kind");
            host = Uri.parse(website).getHost();
        } catch (PackageManager.NameNotFoundException e) {
            throw new IllegalStateException(e); // an app always finds itself
        }

        web = new WebView(this);
        setContentView(web);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        web.setWebViewClient(new Pages());
        web.setWebChromeClient(new Dialogs());
        web.addJavascriptInterface(new Bridge(), "KindwordApp");

        page = pageOf(getIntent());
        if (state == null || web.restoreState(state) == null) showWebsite();
        else watchOpening();
    }

    private static String pageOf(Intent intent) {
        String page = intent.getStringExtra("page");
        return page != null && page.matches("[\\w-]{1,200}") ? "#" + page : "";
    }

    /** A notification was tapped while the app was open. */
    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        page = pageOf(intent);
        if (page.isEmpty()) return;
        if (SystemClock.elapsedRealtime() - openedAt < 3000) showWebsite(); // it was only just starting
        else web.evaluateJavascript("location.hash = " + JSONObject.quote(page), null);
    }

    private void showWebsite() {
        stored = false;
        watchOpening();
        web.loadUrl(website + page);
    }

    private void watchOpening() {
        openedAt = SystemClock.elapsedRealtime();
        web.removeCallbacks(tooSlow);
        web.postDelayed(tooSlow, TOO_SLOW);
    }

    /** Same address as the website, so people stay logged in and keep their saved jobs. See shouldInterceptRequest. */
    private void showStored() {
        web.removeCallbacks(tooSlow);
        if (stored || isDestroyed()) return;
        stored = true;
        web.stopLoading();
        web.loadUrl(website + page);
    }

    @Override
    protected void onStop() {
        super.onStop();
        leftAt = SystemClock.elapsedRealtime();
    }

    /** After a long time away, open the newest website again. */
    @Override
    protected void onRestart() {
        super.onRestart();
        if (SystemClock.elapsedRealtime() - leftAt > LONG_AWAY) showWebsite();
    }

    /** The person may come back from the phone's settings, where notifications can be changed too. */
    @Override
    protected void onResume() {
        super.onResume();
        tellNews();
    }

    private void tellNews() {
        News.start(this);
        web.evaluateJavascript("window.kindwordNews && kindwordNews('" + News.state(this) + "')", null);
    }

    private void askNews() {
        News.choose(this, true);
        if (News.state(this).equals("on")) {
            tellNews();
        } else if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            askedAt = SystemClock.elapsedRealtime();
            requestPermissions(new String[] {Manifest.permission.POST_NOTIFICATIONS}, ALLOW_NEWS);
        } else {
            openNewsSettings();
        }
    }

    @Override
    public void onRequestPermissionsResult(int request, String[] names, int[] answers) {
        if (request != ALLOW_NEWS) return;
        // After two refusals Android answers at once, without asking. Then only the settings can change it.
        if (News.state(this).equals("off") && SystemClock.elapsedRealtime() - askedAt < 500) openNewsSettings();
        tellNews();
    }

    private void openNewsSettings() {
        open(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName()), "Turn on notifications for this app in the phone's settings.");
    }

    @Override
    protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state);
        web.saveState(state);
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        web.removeCallbacks(tooSlow);
        web.destroy();
        super.onDestroy();
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        if (request == CHOOSE_ACCOUNT) {
            String name = result == RESULT_OK && data != null ? data.getStringExtra(AccountManager.KEY_ACCOUNT_NAME) : null;
            if (name == null || googleClient == null) googleAnswer(null, "canceled");
            else googleToken(new Account(name, GOOGLE), true);
            return;
        }
        if (request != CHOOSE_FILE || chosen == null) return;
        chosen.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
        chosen = null;
    }

    /** Asks the phone for proof, meant only for our Firebase project, that this Google account is theirs. */
    private void googleToken(final Account account, final boolean mayRetry) {
        AccountManager.get(this).getAuthToken(account, "audience:server:client_id:" + googleClient, null, this, future -> {
            try {
                String token = future.getResult().getString(AccountManager.KEY_AUTHTOKEN);
                if (token == null) {
                    googleAnswer(null, "setup");
                } else if (mayRetry && isOld(token)) {
                    // The phone may hand out one it saved earlier, so ask for a new one.
                    AccountManager.get(this).invalidateAuthToken(GOOGLE, token);
                    googleToken(account, false);
                } else {
                    googleAnswer(token, null);
                }
            } catch (OperationCanceledException e) {
                googleAnswer(null, "canceled");
            } catch (IOException e) {
                googleAnswer(null, "network");
            } catch (AuthenticatorException | RuntimeException e) {
                googleAnswer(null, "setup"); // usually: this app's SHA-1 is not in the Firebase project
            }
        }, null);
    }

    private static boolean isOld(String token) {
        try {
            byte[] details = Base64.decode(token.split("\\.")[1], Base64.URL_SAFE);
            return new JSONObject(new String(details, "UTF-8")).getLong("exp") * 1000 < System.currentTimeMillis() + 5 * 60 * 1000;
        } catch (JSONException | IOException | RuntimeException e) {
            return true;
        }
    }

    private void googleAnswer(String token, String problem) {
        if (isDestroyed()) return;
        String answer = (token == null ? "null" : JSONObject.quote(token)) + "," + (problem == null ? "null" : JSONObject.quote(problem));
        web.evaluateJavascript("window.kindwordGoogle && kindwordGoogle(" + answer + ")", null);
    }

    private void open(Intent intent, String problem) {
        try {
            startActivity(intent);
        } catch (ActivityNotFoundException | SecurityException e) {
            Toast.makeText(this, problem, Toast.LENGTH_LONG).show();
        }
    }

    private class Pages extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            if (!stored || !host.equals(url.getHost())) return null; // from the internet
            String path = url.getPath() == null || url.getPath().equals("/") ? "/index.html" : url.getPath();
            try {
                return new WebResourceResponse(type(path), "utf-8", getAssets().open("www" + path));
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.<String, String>emptyMap(), new ByteArrayInputStream(new byte[0]));
            }
        }

        @Override
        public void onPageCommitVisible(WebView view, String url) {
            view.removeCallbacks(tooSlow);
            page = "";
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            String path = String.valueOf(request.getUrl().getPath());
            boolean opening = SystemClock.elapsedRealtime() - openedAt < 2 * TOO_SLOW;
            boolean needed = request.isForMainFrame() || (opening && (path.endsWith(".js") || path.endsWith(".css")));
            if (needed && host.equals(request.getUrl().getHost())) view.post(MainActivity.this::showStored);
        }

        @Override
        public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse answer) {
            if (request.isForMainFrame()) view.post(MainActivity.this::showStored);
        }

        /** Links to other places open in the browser or email app, never inside this app. */
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            if (host.equals(url.getHost()) && "https".equals(url.getScheme())) return false;
            String scheme = String.valueOf(url.getScheme());
            if (scheme.equals("https") || scheme.equals("http")) open(new Intent(Intent.ACTION_VIEW, url), "No browser found on this phone.");
            else if (scheme.equals("mailto")) open(new Intent(Intent.ACTION_SENDTO, url), "No email app found on this phone.");
            return true;
        }

        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            finish(); // the phone ran out of memory; start fresh next time
            return true;
        }

        private String type(String path) {
            switch (path.substring(path.lastIndexOf('.') + 1)) {
                case "html": return "text/html";
                case "js": return "text/javascript";
                case "css": return "text/css";
                case "svg": return "image/svg+xml";
                case "webp": return "image/webp";
                case "woff2": return "font/woff2";
                default: return "application/octet-stream";
            }
        }
    }

    private class Dialogs extends WebChromeClient {
        /** The only file people choose is their résumé. */
        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (chosen != null) chosen.onReceiveValue(null);
            chosen = callback;
            try {
                startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/pdf"), CHOOSE_FILE);
            } catch (ActivityNotFoundException e) {
                chosen = null;
                Toast.makeText(MainActivity.this, "No app on this phone can choose files.", Toast.LENGTH_LONG).show();
                return false;
            }
            return true;
        }

        @Override
        public boolean onJsConfirm(WebView view, String url, String message, final JsResult result) {
            new AlertDialog.Builder(MainActivity.this)
                    .setMessage(message)
                    .setPositiveButton("Yes", (d, w) -> result.confirm())
                    .setNegativeButton("Cancel", (d, w) -> result.cancel())
                    .setOnCancelListener(d -> result.cancel())
                    .show();
            return true;
        }
    }

    /** What the pages can ask the app to do. See src/lib/app.js in kindword-react. */
    private class Bridge {
        /** Tells the website which app this is. */
        @JavascriptInterface
        public String kind() {
            return kind;
        }

        /** ask, on or off. Later changes go to window.kindwordNews(state). */
        @JavascriptInterface
        public String notifications() {
            return News.state(MainActivity.this);
        }

        @JavascriptInterface
        public void askNotifications() {
            runOnUiThread(MainActivity.this::askNews);
        }

        @JavascriptInterface
        public void stopNotifications() {
            runOnUiThread(() -> {
                News.choose(MainActivity.this, false);
                tellNews();
            });
        }

        /** Who to look for news for, or nothing after logging out. */
        @JavascriptInterface
        public void watchNews(String account) {
            News.watch(MainActivity.this, account);
        }

        @JavascriptInterface
        public void checkNews() {
            News.checkSoon(MainActivity.this);
        }

        /** Shows the Google accounts on this phone. The answer goes to window.kindwordGoogle(token, problem). */
        @JavascriptInterface
        public void googleSignIn(String clientId) {
            runOnUiThread(() -> {
                googleClient = clientId;
                try {
                    startActivityForResult(AccountManager.newChooseAccountIntent(null, null, new String[] {GOOGLE}, null, null, null, null), CHOOSE_ACCOUNT);
                } catch (ActivityNotFoundException e) {
                    googleAnswer(null, "setup");
                }
            });
        }

        @JavascriptInterface
        public void share(String text) {
            Intent send = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text);
            runOnUiThread(() -> open(Intent.createChooser(send, null), "No app can share this."));
        }

        @JavascriptInterface
        public void copy(String text) {
            runOnUiThread(() -> getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("Kindword", text)));
        }

        @JavascriptInterface
        public void openFile(String name, final String type, String base64) {
            final boolean pdf = "application/pdf".equals(type);
            try {
                final Uri file = Files.save(MainActivity.this, name, pdf ? ".pdf" : ".csv", Base64.decode(base64, Base64.DEFAULT));
                runOnUiThread(() -> {
                    if (pdf) {
                        open(new Intent(Intent.ACTION_VIEW).setDataAndType(file, type).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION), "Install a PDF reader to open this résumé.");
                    } else {
                        Intent send = new Intent(Intent.ACTION_SEND).setType("text/csv").putExtra(Intent.EXTRA_STREAM, file).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        send.setClipData(ClipData.newRawUri("", file));
                        open(Intent.createChooser(send, "Save or share").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION), "No app can open this file.");
                    }
                });
            } catch (IOException | IllegalArgumentException e) {
                runOnUiThread(() -> Toast.makeText(MainActivity.this, "Could not open the file.", Toast.LENGTH_LONG).show());
            }
        }
    }
}
