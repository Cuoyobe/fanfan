package com.cuoyobe.fanfan;

import android.app.*;
import android.content.*;
import android.media.AudioManager;
import android.media.ToneGenerator;
import android.os.*;

/** One active kitchen timer. All state transitions run on the main looper. */
public final class KitchenAlarm extends BroadcastReceiver {
    private static final String CHANNEL = "cooking";
    private static final int ID = 222;
    private static final Handler handler = new Handler(Looper.getMainLooper());
    private static Runnable task;

    static void init(Context c) {
        NotificationChannel channel = new NotificationChannel(CHANNEL, "厨房计时", NotificationManager.IMPORTANCE_HIGH);
        channel.enableVibration(true);
        c.getSystemService(NotificationManager.class).createNotificationChannel(channel);
    }
    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("timer", 0); }

    private static PendingIntent alarm(Context c, long time) {
        return PendingIntent.getBroadcast(c, ID, new Intent(c, KitchenAlarm.class).putExtra("time", time),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
    static void start(Context c, long time, String name) {
        long remaining = time - System.currentTimeMillis();
        if (remaining > 604801000L || time <= 0) return;
        stop(c);
        prefs(c).edit().putLong("deadline", time).putString("name", name).apply();
        // A system fallback in case Android evicts the WebView process.
        AlarmManager am = c.getSystemService(AlarmManager.class);
        if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) {
            try { am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, time, alarm(c, time)); }
            catch (SecurityException e) { am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, time, alarm(c, time)); }
        } else {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, time, alarm(c, time));
        }
        resume(c);
    }

    static void resume(Context c) {
        c.getSystemService(NotificationManager.class).cancel(ID);
        if (task != null) handler.removeCallbacks(task);
        long time = prefs(c).getLong("deadline", 0);
        if (time == 0) return;
        Context app = c.getApplicationContext();
        task = () -> fire(app, time);
        handler.postDelayed(task, Math.max(0, time - System.currentTimeMillis()));
    }

    static void stop(Context c) {
        if (task != null) handler.removeCallbacks(task);
        task = null;
        c.getSystemService(AlarmManager.class).cancel(alarm(c, 0));
        c.getSystemService(NotificationManager.class).cancel(ID);
        prefs(c).edit().clear().apply();
    }

    @Override public void onReceive(Context c, Intent i) {
        fire(c, i.getLongExtra("time", 0));
    }

    static void fire(Context c, long time) {
        if (time == 0 || time != prefs(c).getLong("deadline", 0)) return;
        if (time > System.currentTimeMillis()) { resume(c); return; }
        String name = prefs(c).getString("name", "饭饭");
        stop(c);
        NotificationManager manager = c.getSystemService(NotificationManager.class);
        if (MainActivity.visible || !manager.areNotificationsEnabled()) {
            chime(c, false);
            return;
        }
        PendingIntent open = PendingIntent.getActivity(c, ID, new Intent(c, MainActivity.class),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification note = new Notification.Builder(c, CHANNEL).setSmallIcon(R.drawable.timer)
                .setCategory(Notification.CATEGORY_ALARM).setAutoCancel(true).setContentIntent(open)
                .setContentTitle(name + " · 时间到了").setContentText("看看火候，准备好后再继续。").build();
        try { manager.notify(ID, note); } catch (SecurityException e) { chime(c, false); }
    }

    static void chime(Context c, boolean finished) {
        try {
            Vibrator v = c.getSystemService(Vibrator.class);
            if (v != null && v.hasVibrator())
                v.vibrate(VibrationEffect.createWaveform(new long[]{0, 160, 110, 200}, -1));
            ToneGenerator tone = new ToneGenerator(AudioManager.STREAM_MUSIC, 85);
            tone.startTone(finished ? ToneGenerator.TONE_PROP_ACK : ToneGenerator.TONE_PROP_BEEP2, 400);
            handler.postDelayed(() -> tone.startTone(finished ? ToneGenerator.TONE_PROP_BEEP2 :
                    ToneGenerator.TONE_PROP_ACK, 450), 480);
            handler.postDelayed(tone::release, 1300);
        } catch (RuntimeException ignored) { /* visual cue remains available */ }
    }
}
