package com.kindword.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.ArrayList;
import java.util.List;

/**
 * Notifications. The phone starts this every now and then, also when the app is closed. It asks the database what
 * changed for the person who is logged in, and shows that. Push asks for a check at once when something happens, and so
 * does the website when it is open.
 */
public class News extends JobService {
    private static final String LOGIN = "https://securetoken.googleapis.com/v1/token?key=";
    private static final String DATABASE = "https://firestore.googleapis.com/v1/projects/";
    private static final String CHANNEL = "news";
    private static final int JOB = 1;
    private static final long MINUTE = 60 * 1000;

    private static final Object ONE_AT_A_TIME = new Object();
    private static String pass, passOwner; // proof of login for the database, valid for an hour
    private static long passUntil;

    /* ---------- what is remembered ---------- */

    // answer   on or off, after the person chose
    // account  who is logged in, as the website gave it: uid, token, key, project, admin
    // seen     what was already there at the last check
    private static SharedPreferences saved(Context context) {
        return context.getSharedPreferences("news", MODE_PRIVATE);
    }

    /** ask, on or off. It is off when the phone's own settings block it. */
    static String state(Context context) {
        String answer = saved(context).getString("answer", "ask");
        return answer.equals("on") && !context.getSystemService(NotificationManager.class).areNotificationsEnabled() ? "off" : answer;
    }

    static void choose(Context context, boolean on) {
        SharedPreferences.Editor edit = saved(context).edit().putString("answer", on ? "on" : "off");
        if (!on) edit.remove("seen"); // turned on again later, it starts with what is there then
        edit.apply();
        start(context);
    }

    /** Called by the website with the person who is logged in, or nothing after logging out. */
    static synchronized void watch(Context context, String account) {
        try {
            String before = saved(context).getString("account", "");
            SharedPreferences.Editor edit = saved(context).edit().putString("account", account);
            if (account.isEmpty() || before.isEmpty() || !new JSONObject(before).getString("uid").equals(new JSONObject(account).getString("uid"))) edit.remove("seen");
            edit.apply();
        } catch (JSONException e) {
            return;
        }
        if (account.isEmpty()) context.getSystemService(NotificationManager.class).cancelAll();
        start(context);
    }

    /** Checks now and from time to time, or stops when it is off or nobody is logged in. */
    static void start(Context context) {
        JobScheduler jobs = context.getSystemService(JobScheduler.class);
        JSONObject account = account(context);
        if (account == null || !state(context).equals("on")) {
            jobs.cancel(JOB);
            Push.follow(context, "");
            return;
        }
        long every = (account.optBoolean("admin") ? 15 : 30) * MINUTE;
        Push.follow(context, account.optBoolean("admin") ? "admins" : "person-" + account.optString("uid"));
        JobInfo current = jobs.getPendingJob(JOB);
        if (current == null || current.getIntervalMillis() != every) {
            jobs.schedule(new JobInfo.Builder(JOB, new ComponentName(context, News.class))
                    .setPeriodic(every).setPersisted(true).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).build());
        }
        checkSoon(context);
    }

    static void checkSoon(Context context) {
        Context app = context.getApplicationContext();
        new Thread(() -> check(app)).start();
    }

    private static JSONObject account(Context context) {
        try {
            String account = saved(context).getString("account", "");
            return account.isEmpty() ? null : new JSONObject(account);
        } catch (JSONException e) {
            return null;
        }
    }

    @Override
    public boolean onStartJob(JobParameters job) {
        new Thread(() -> {
            check(getApplicationContext());
            jobFinished(job, false);
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters job) {
        return false; // the next turn comes by itself
    }

    /* ---------- looking for news ---------- */

    private static class Item {
        final String title, text, page;

        Item(String title, String text, String page) {
            this.title = title;
            this.text = text;
            this.page = page;
        }
    }

    static void check(Context context) {
        synchronized (ONE_AT_A_TIME) {
            JSONObject account = account(context);
            if (account == null || !state(context).equals("on")) return;
            try {
                String before = saved(context).getString("seen", "");
                JSONObject seen = before.isEmpty() ? null : new JSONObject(before); // null the first time: remember, and stay quiet
                JSONObject now = new JSONObject();
                List<Item> items = new ArrayList<>();
                if (account.optBoolean("admin")) forAdmin(account, seen, now, items);
                else forPerson(account, seen, now, items);
                synchronized (News.class) {
                    // Someone may have logged out, or turned this off, in the meantime.
                    JSONObject still = account(context);
                    if (still == null || !still.getString("uid").equals(account.getString("uid")) || !state(context).equals("on")) return;
                    saved(context).edit().putString("seen", now.toString()).apply();
                    show(context, items, account.optBoolean("admin"));
                }
            } catch (LoggedOut e) {
                watch(context, "");
            } catch (IOException | JSONException | RuntimeException e) {
                // No connection, or an unexpected answer. The next check tries again.
            }
        }
    }

    private static void forPerson(JSONObject account, JSONObject seen, JSONObject now, List<Item> items) throws IOException, JSONException {
        String me = account.getString("uid");
        JSONObject sentBefore = seen == null ? null : seen.getJSONObject("sent"), sent = new JSONObject();
        for (JSONObject a : ask(account, "applications", equal("uid", me), null, 0, "status", "title", "company")) {
            String id = a.getString("id");
            int status = a.optInt("status");
            sent.put(id, status);
            if (sentBefore != null && sentBefore.has(id) && sentBefore.getInt(id) != status && !progress(status).isEmpty()) {
                items.add(new Item(progress(status), a.optString("title") + " at " + a.optString("company"), "application-" + id));
            }
        }
        JSONObject gotBefore = seen == null ? null : seen.getJSONObject("got"), got = new JSONObject();
        for (JSONObject a : ask(account, "applications", equal("jobOwner", me), null, 0, "name", "title")) {
            String id = a.getString("id");
            got.put(id, 1);
            if (gotBefore != null && !gotBefore.has(id)) items.add(new Item(a.optString("name") + " applied to your job", a.optString("title"), "activity-mine"));
        }
        now.put("sent", sent).put("got", got);
    }

    private static String progress(int status) {
        switch (status) {
            case 1: return "Your application was accepted";
            case 2: return "Your application is in review";
            case 3: return "You reached the interview stage";
            case 4: return "You have an offer";
            case -1: return "Your application was not taken forward";
            default: return "";
        }
    }

    private static void forAdmin(JSONObject account, JSONObject seen, JSONObject now, List<Item> items) throws IOException, JSONException {
        for (String list : new String[] {"jobs", "applications"}) {
            String last = seen == null ? "" : seen.getString(list); // when the newest one was added
            JSONObject newer = last.isEmpty() ? null : where("at", "GREATER_THAN", new JSONObject().put("timestampValue", last));
            String newest = last;
            for (JSONObject x : ask(account, list, newer, "at", seen == null ? 1 : 20, "at", "title", "company", "name", "owner")) {
                if (newest.equals(last)) newest = x.getString("at"); // newest first
                if (seen == null || x.optString("owner").equals(account.getString("uid"))) continue;
                if (list.equals("jobs")) items.add(new Item("New job posted", x.optString("title") + " at " + x.optString("company"), "admin-jobs"));
                else items.add(new Item("New application", x.optString("name") + " applied for " + x.optString("title"), "admin-applications"));
            }
            now.put(list, newest);
        }
    }

    /* ---------- asking the database ---------- */

    private static class LoggedOut extends IOException {
    }

    private static JSONObject equal(String field, String value) throws JSONException {
        return where(field, "EQUAL", new JSONObject().put("stringValue", value));
    }

    private static JSONObject where(String field, String op, JSONObject value) throws JSONException {
        return new JSONObject().put("fieldFilter", new JSONObject().put("field", field(field)).put("op", op).put("value", value));
    }

    private static JSONObject field(String name) throws JSONException {
        return new JSONObject().put("fieldPath", name);
    }

    /** Records of a list, with their id and only the given fields. */
    private static List<JSONObject> ask(JSONObject account, String list, JSONObject where, String newestBy, int limit, String... fields) throws IOException, JSONException {
        JSONArray select = new JSONArray();
        for (String name : fields) select.put(field(name));
        JSONObject query = new JSONObject()
                .put("from", new JSONArray().put(new JSONObject().put("collectionId", list)))
                .put("select", new JSONObject().put("fields", select));
        if (where != null) query.put("where", where);
        if (newestBy != null) query.put("orderBy", new JSONArray().put(new JSONObject().put("field", field(newestBy)).put("direction", "DESCENDING")));
        if (limit > 0) query.put("limit", limit);

        String address = DATABASE + account.getString("project") + "/databases/(default)/documents:runQuery";
        JSONArray answer = new JSONArray(send(address, "application/json", new JSONObject().put("structuredQuery", query).toString(), pass(account)));
        List<JSONObject> found = new ArrayList<>();
        for (int i = 0; i < answer.length(); i++) {
            JSONObject record = answer.getJSONObject(i).optJSONObject("document");
            if (record == null) continue;
            String name = record.getString("name");
            JSONObject result = new JSONObject().put("id", name.substring(name.lastIndexOf('/') + 1)), values = record.optJSONObject("fields");
            for (String f : fields) {
                JSONObject value = values == null ? null : values.optJSONObject(f);
                if (value != null && value.keys().hasNext()) result.put(f, value.get(value.keys().next())); // {"stringValue": "..."}
            }
            found.add(result);
        }
        return found;
    }

    private static String pass(JSONObject account) throws IOException, JSONException {
        String uid = account.getString("uid");
        if (uid.equals(passOwner) && System.currentTimeMillis() < passUntil) return pass;
        String token = URLEncoder.encode(account.getString("token"), "UTF-8");
        JSONObject answer = new JSONObject(send(LOGIN + account.getString("key"), "application/x-www-form-urlencoded", "grant_type=refresh_token&refresh_token=" + token, null));
        pass = answer.getString("id_token");
        passOwner = uid;
        passUntil = System.currentTimeMillis() + 50 * MINUTE;
        return pass;
    }

    private static String send(String address, String type, String body, String pass) throws IOException {
        HttpURLConnection call = (HttpURLConnection) new URL(address).openConnection();
        try {
            call.setConnectTimeout(15000);
            call.setReadTimeout(20000);
            call.setDoOutput(true);
            call.setRequestProperty("Content-Type", type);
            if (pass != null) call.setRequestProperty("Authorization", "Bearer " + pass);
            try (OutputStream out = call.getOutputStream()) {
                out.write(body.getBytes("UTF-8"));
            }
            int code = call.getResponseCode();
            String answer = read(code < 400 ? call.getInputStream() : call.getErrorStream());
            if (code == 400 && pass == null && answer.matches("(?s).*(TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN).*")) throw new LoggedOut();
            if (code == 401) passOwner = null; // get a new one next time
            if (code != 200) throw new IOException("Answer " + code);
            return answer;
        } finally {
            call.disconnect();
        }
    }

    private static String read(InputStream in) throws IOException {
        if (in == null) return "";
        ByteArrayOutputStream all = new ByteArrayOutputStream();
        byte[] part = new byte[8192];
        for (int n; (n = in.read(part)) > 0; ) all.write(part, 0, n);
        return all.toString("UTF-8");
    }

    /* ---------- showing it ---------- */

    private static void show(Context context, List<Item> items, boolean admin) {
        if (items.size() > 4) {
            Item all = new Item(items.size() + " new updates", "Open Kindword to see them.", admin ? "admin" : "activity");
            items = new ArrayList<>();
            items.add(all);
        }
        NotificationManager phone = context.getSystemService(NotificationManager.class);
        phone.createNotificationChannel(new NotificationChannel(CHANNEL, "Jobs and applications", NotificationManager.IMPORTANCE_HIGH));
        int icon = context.getResources().getIdentifier("news", "drawable", context.getPackageName());
        for (Item item : items) {
            int id = (item.title + item.text + item.page).hashCode();
            Intent open = new Intent(context, MainActivity.class).setAction("open-" + id).putExtra("page", item.page);
            phone.notify(id, new Notification.Builder(context, CHANNEL)
                    .setSmallIcon(icon).setColor(0xff0a3cc9).setContentTitle(item.title).setContentText(item.text).setAutoCancel(true)
                    .setContentIntent(PendingIntent.getActivity(context, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT))
                    .build());
        }
    }
}
