package fr.mamaboon.tablette;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Printing starts again by itself when the tablet restarts or the app is updated. */
public class Demarrage extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        String a = i.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(a) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(a)) ServiceImpression.lancer(c);
    }
}
