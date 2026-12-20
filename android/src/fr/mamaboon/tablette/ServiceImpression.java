package fr.mamaboon.tablette;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;

/** Keeps printing while the app is in the background or the screen is off. */
public class ServiceImpression extends Service {
    static volatile String etat = "";
    static volatile boolean ok = true, enMarche = false;
    private Moteur moteur; private Thread fil; private String cleEnCours = "";
    private PowerManager.WakeLock eveil; private WifiManager.WifiLock wifi;

    static SharedPreferences memoire(Context c) { return c.getSharedPreferences("imprimante", MODE_PRIVATE); }
    static void lancer(Context c) { if (!memoire(c).getString("cle", "").isEmpty()) c.startForegroundService(new Intent(c, ServiceImpression.class)); }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public void onCreate() {
        NotificationChannel k = new NotificationChannel("impression", "Impression des tickets", NotificationManager.IMPORTANCE_LOW);
        getSystemService(NotificationManager.class).createNotificationChannel(k);
        eveil = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "mamaboon:impression"); eveil.setReferenceCounted(false);
        wifi = ((WifiManager) getApplicationContext().getSystemService(WIFI_SERVICE)).createWifiLock(WifiManager.WIFI_MODE_FULL_HIGH_PERF, "mamaboon:impression"); wifi.setReferenceCounted(false);
    }

    @Override public int onStartCommand(Intent i, int f, int n) {
        Notification a = avis("Impression des tickets en marche");
        if (Build.VERSION.SDK_INT >= 29) startForeground(1, a, ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE); else startForeground(1, a);
        String cle = memoire(this).getString("cle", "");
        if (cle.isEmpty()) { stopSelf(); return START_NOT_STICKY; }
        if (cle.equals(cleEnCours) && fil != null && fil.isAlive()) return START_STICKY;
        if (moteur != null) { moteur.arreter(); fil.interrupt(); }
        cleEnCours = cle; enMarche = true; eveil.acquire(); wifi.acquire();
        final Moteur[] lui = new Moteur[1];
        lui[0] = moteur = new Moteur(getString(R.string.site), cle, 3000, (t, bien) -> {
            if (lui[0] != moteur || t.equals(etat)) return;
            etat = t; ok = bien; getSystemService(NotificationManager.class).notify(1, avis(t));
        });
        fil = new Thread(lui[0]::boucler, "impression"); fil.start();
        return START_STICKY;
    }

    private Notification avis(String t) {
        PendingIntent p = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
        return new Notification.Builder(this, "impression").setSmallIcon(R.drawable.ic_ticket).setContentTitle(getString(R.string.nom)).setContentText(t).setContentIntent(p).setOngoing(true).setOnlyAlertOnce(true).build();
    }

    @Override public void onDestroy() {
        if (moteur != null) { moteur.arreter(); moteur = null; fil.interrupt(); }
        enMarche = false; etat = ""; ok = true; if (eveil.isHeld()) eveil.release(); if (wifi.isHeld()) wifi.release();
    }
}
