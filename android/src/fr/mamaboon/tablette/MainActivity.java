package fr.mamaboon.tablette;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.provider.Settings;
import android.view.View;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.IOException;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** The counter or kitchen page of the site, plus what a web page cannot do: reach the printer. The kiosk and the pickup screen (public_) face the customers: whole screen, no printer, back never leaves. */
public class MainActivity extends Activity {
    private WebView vue; private String site, page; private boolean client; private PermissionRequest camera;

    @SuppressLint("SetJavaScriptEnabled")
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b); site = getString(R.string.site); page = getString(R.string.page); client = getResources().getBoolean(R.bool.public_);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        vue = new WebView(this); vue.setBackgroundColor(0xFF033217); setContentView(vue);
        WebSettings r = vue.getSettings(); r.setJavaScriptEnabled(true); r.setDomStorageEnabled(true); r.setMediaPlaybackRequiresUserGesture(false); r.setAllowFileAccess(false); r.setAllowContentAccess(false); r.setTextZoom(100);
        if (!client) vue.addJavascriptInterface(new Pont(), "MBNatif");
        vue.setWebChromeClient(new WebChromeClient() {
            /* the counter reads the QR codes of the tickets: camera only, for our own page only, once the person has said yes to Android */
            @Override public void onPermissionRequest(PermissionRequest q) { runOnUiThread(() -> {
                String[] l = q.getResources(); if (client || !Uri.parse(site).getHost().equals(q.getOrigin().getHost()) || l.length != 1 || !PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(l[0])) { q.deny(); return; }
                if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) q.grant(l); else { if (camera != null) camera.deny(); camera = q; requestPermissions(new String[] { Manifest.permission.CAMERA }, 2); }
            }); }
        });
        vue.setWebViewClient(new WebViewClient() {
            /* only our own address opens inside the app; calls, e-mails and other sites go to their own apps */
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) {
                Uri u = q.getUrl(), s = Uri.parse(site); if ("https".equals(u.getScheme()) && s.getHost().equals(u.getHost())) return false;
                if (q.isForMainFrame() && List.of("https", "tel", "mailto").contains(String.valueOf(u.getScheme()))) try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { /* no phone on this tablet */ }
                return true;
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest q, WebResourceError e) {
                if (q.isForMainFrame()) v.loadDataWithBaseURL(null, "<meta name=viewport content='width=device-width'>" + (client ? "<meta http-equiv=refresh content='20;url=" + site + page + "'>" : "") + "<body style='font:20px sans-serif;background:#033217;color:#fff;text-align:center;padding:18vh 24px'><h1>Pas de connexion</h1><p>Vérifiez le Wi-Fi de la tablette.</p><p><a style='display:inline-block;background:#fff;color:#033217;padding:16px 28px;border-radius:12px;text-decoration:none' href='" + site + page + "'>Réessayer</a></p>", "text/html", "utf-8", null);
            }
        });
        vue.loadUrl(site + page);
        if (client) plein(); else ServiceImpression.lancer(this);
    }

    @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) {
        super.onRequestPermissionsResult(code, p, r); if (code != 2 || camera == null) return; PermissionRequest q = camera; camera = null;
        if (r.length == 1 && r[0] == PackageManager.PERMISSION_GRANTED) q.grant(q.getResources()); else q.deny();
    }

    /* whole screen for the customers' apps; Android shows its bars again after each change of window */
    @SuppressWarnings("deprecation") private void plein() { vue.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION); }
    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f && client) plein(); }

    @Override protected void onPause() { super.onPause(); CookieManager.getInstance().flush(); }
    @Override protected void onDestroy() { vue.destroy(); super.onDestroy(); }
    /* the order being typed must survive a touch on « back » */
    @SuppressWarnings("deprecation") @Override public void onBackPressed() { if (!client) moveTaskToBack(true); else if (vue.canGoBack()) vue.goBack(); }

    private void repondre(String quoi, Object x) { runOnUiThread(() -> { if (!isDestroyed()) vue.evaluateJavascript("window.mbNatif&&window.mbNatif(" + JSONObject.quote(quoi) + "," + x + ")", null); }); }

    /** Called by gourmet/js/tablette.js. */
    private class Pont {
        @JavascriptInterface public String etat() throws JSONException {
            return new JSONObject().put("modele", Build.MANUFACTURER + " " + Build.MODEL).put("version", getString(R.string.version)).put("id", ServiceImpression.memoire(MainActivity.this).getString("id", ""))
                .put("actif", ServiceImpression.enMarche).put("ok", ServiceImpression.ok).put("etat", ServiceImpression.etat).toString();
        }
        @JavascriptInterface public void chercher(int port) {
            new Thread(() -> { JSONArray l = new JSONArray(); try { for (String ip : Moteur.chercher(port)) l.put(new JSONObject().put("ip", ip).put("nom", Moteur.nom(ip))); } catch (IOException | JSONException e) { /* no network: empty list */ } repondre("trouve", l); }).start();
        }
        @JavascriptInterface public void tester(String ip, int port) {
            new Thread(() -> { boolean bien = false; if (Moteur.privee(ip) && port > 0 && port < 65536) try { Moteur.imprimer(ip, port, Moteur.essai(ip)); bien = true; } catch (IOException e) { /* told below */ } repondre("essai", bien); }).start();
        }
        @JavascriptInterface public void demarrer(String cle, String id) {
            if (!cle.matches("mbp_[A-Za-z0-9_-]{30,60}") || !id.matches("[0-9a-f]{16}")) return;
            ServiceImpression.memoire(MainActivity.this).edit().putString("cle", cle).putString("id", id).commit();
            runOnUiThread(() -> { ServiceImpression.lancer(MainActivity.this); autoriser(); });
        }
        @JavascriptInterface public void arreter() {
            ServiceImpression.memoire(MainActivity.this).edit().clear().commit();
            stopService(new Intent(MainActivity.this, ServiceImpression.class));
        }
    }

    /** Asked once the printer is set: show the printing notice, and do not let the battery saver stop it. */
    @SuppressLint("BatteryLife")
    private void autoriser() {
        if (Build.VERSION.SDK_INT >= 33) requestPermissions(new String[] { Manifest.permission.POST_NOTIFICATIONS }, 1);
        if (!getSystemService(PowerManager.class).isIgnoringBatteryOptimizations(getPackageName())) try { startActivity(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getPackageName()))); } catch (ActivityNotFoundException e) { /* not on this tablet */ }
    }
}
