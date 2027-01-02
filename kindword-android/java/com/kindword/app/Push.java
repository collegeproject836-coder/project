package com.kindword.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.util.Log;

import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.messaging.FirebaseMessaging;
import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

/**
 * Instant news. The website's server (api/ping.js in kindword-react) sends a signal, without any details, to everyone it
 * concerns. The phone then looks for news itself. Without Google services on the phone, News still looks from time to time.
 */
public class Push extends FirebaseMessagingService {
    static void begin(Context context) {
        try {
            Bundle details = context.getPackageManager().getApplicationInfo(context.getPackageName(), PackageManager.GET_META_DATA).metaData;
            String app = details.getString("push-app"); // 1:sender:android:...
            FirebaseApp.initializeApp(context, new FirebaseOptions.Builder()
                    .setApplicationId(app).setGcmSenderId(app.split(":")[1]).setProjectId("college-42b61").setApiKey(details.getString("push-key")).build());
        } catch (PackageManager.NameNotFoundException | RuntimeException e) {
            Log.w("Kindword", "No instant signal", e); // news still comes, only later
        }
    }

    /** Listens to one group of signals, and no longer to the one before. An empty name stops it. */
    static void follow(Context context, String group) {
        SharedPreferences saved = context.getSharedPreferences("push", MODE_PRIVATE);
        String before = saved.getString("group", "");
        try {
            FirebaseMessaging messages = FirebaseMessaging.getInstance();
            if (!before.isEmpty() && !before.equals(group)) messages.unsubscribeFromTopic(before);
            if (!group.isEmpty()) messages.subscribeToTopic(group); // again at every start, in case the last try failed
            saved.edit().putString("group", group).apply();
        } catch (RuntimeException e) {
            Log.w("Kindword", "No instant signal", e); // for example, no Google services on this phone
        }
    }

    @Override
    public void onMessageReceived(RemoteMessage message) {
        News.check(getApplicationContext());
    }

    /** Google gave this phone another address, so it has to join its group again. */
    @Override
    public void onNewToken(String token) {
        follow(this, getSharedPreferences("push", MODE_PRIVATE).getString("group", ""));
    }
}
