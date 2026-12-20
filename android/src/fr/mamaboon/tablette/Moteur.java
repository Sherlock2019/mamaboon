package fr.mamaboon.tablette;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.Socket;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Collections;
import java.util.List;
import java.util.TreeSet;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Print engine: takes the next ticket from the site and sends it to the printer on the shop's network.
 * Plain Java, no Android class, so that android/test.sh runs it on a PC against the real server and a fake printer.
 */
public class Moteur {
    public interface Suivi { void dire(String etat, boolean ok); }

    /** The site no longer knows this tablet's key. */
    static class Refus extends IOException { Refus() { super("cle refusee"); } }

    private final String base, cle;
    private final Suivi suivi;
    private final long pause;
    private final ArrayDeque<String> faits = new ArrayDeque<>();
    private volatile boolean actif = true;

    public Moteur(String base, String cle, long pause, Suivi suivi) { this.base = base; this.cle = cle; this.pause = pause; this.suivi = suivi; }

    public void arreter() { actif = false; }

    public void boucler() {
        while (actif) {
            try {
                String t = http("GET", "/api/imprimante/suivant", null), id = champ(t, "id");
                if (id.isEmpty()) { suivi.dire("Impression prête", true); dormir(pause); continue; }
                String erreur = "";
                /* printed already, but the site did not hear about it: never print it twice */
                if (!faits.contains(id)) {
                    String ip = champ(t, "ip"); int port = Integer.parseInt(champ(t, "port"));
                    try { envoyer(ip, port, decoder(champ(t, "data"))); faits.add(id); if (faits.size() > 200) faits.poll(); }
                    catch (IOException e) { erreur = ip + ":" + port + " injoignable"; }
                }
                signaler(id, erreur);
                suivi.dire(erreur.isEmpty() ? "Dernier ticket imprimé" : "Imprimante " + erreur, erreur.isEmpty());
            } catch (Refus e) { suivi.dire("Tablette retirée : réglez à nouveau l’imprimante", false); return;
            } catch (Exception e) { suivi.dire("Connexion au site impossible, nouvel essai", false); dormir(Math.max(pause, 1000) * 2); }
        }
    }

    private void signaler(String id, String erreur) throws IOException {
        String corps = "{\"id\":\"" + id + "\",\"ok\":" + erreur.isEmpty() + ",\"erreur\":\"" + erreur + "\"}";
        for (int i = 0; ; i++) {
            try { http("POST", "/api/imprimante/fait", corps); return; }
            catch (Refus e) { throw e; }
            catch (IOException e) { if (i == 5 || !actif) throw e; dormir(1500); }
        }
    }

    private void dormir(long ms) { try { Thread.sleep(ms); } catch (InterruptedException e) { actif = false; } }

    private String http(String methode, String chemin, String corps) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(base + chemin).openConnection();
        try {
            c.setRequestMethod(methode); c.setConnectTimeout(10000); c.setReadTimeout(20000); c.setUseCaches(false); c.setInstanceFollowRedirects(false);
            c.setRequestProperty("Authorization", "Bearer " + cle);
            if (corps != null) { c.setDoOutput(true); c.setRequestProperty("Content-Type", "application/json"); try (OutputStream o = c.getOutputStream()) { o.write(corps.getBytes(StandardCharsets.UTF_8)); } }
            int s = c.getResponseCode();
            if (s == 401) throw new Refus();
            /* ticket unknown to the site (too old): nothing more to say about it */
            if (s == 404 && corps != null) return "";
            if (s != 200) throw new IOException("http " + s);
            try (InputStream i = c.getInputStream()) { ByteArrayOutputStream b = new ByteArrayOutputStream(); byte[] z = new byte[8192]; for (int n; (n = i.read(z)) > 0; ) b.write(z, 0, n); return b.toString("UTF-8"); }
        } finally { c.disconnect(); }
    }

    /** The answer is one flat object: {"id":"..","ip":"..","port":9100,"data":".."}. */
    static String champ(String json, String nom) { Matcher m = Pattern.compile("\"" + nom + "\"\\s*:\\s*\"?([^\",}]*)").matcher(json); return m.find() ? m.group(1) : ""; }

    /** java.util.Base64 needs Android 8; the app is for Android 8 and later. */
    static byte[] decoder(String t) { return Base64.getDecoder().decode(t); }

    /** Addresses of a local network only. */
    public static boolean privee(String ip) {
        if (ip == null || !ip.matches("\\d{1,3}(\\.\\d{1,3}){3}")) return false;
        int[] n = new int[4]; String[] p = ip.split("\\."); for (int i = 0; i < 4; i++) if ((n[i] = Integer.parseInt(p[i])) > 255) return false;
        return n[0] == 10 || n[0] == 192 && n[1] == 168 || n[0] == 172 && n[1] >= 16 && n[1] <= 31;
    }

    /** Overridden by the PC test, whose fake printer is on 127.0.0.1. */
    protected void envoyer(String ip, int port, byte[] data) throws IOException { if (!privee(ip)) throw new IOException("adresse"); imprimer(ip, port, data); }

    public static void imprimer(String ip, int port, byte[] data) throws IOException {
        try (Socket s = new Socket()) {
            s.connect(new InetSocketAddress(ip, port), 5000); OutputStream o = s.getOutputStream(); o.write(data); o.flush();
            try { Thread.sleep(500); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
        }
    }

    /** Short test page, without the site. */
    public static byte[] essai(String ip) {
        return ("\u001b@\u001ba\u0001\u001d!\u0011MamaBoon\n\u001d!\u0000Imprimante trouvee\n" + ip + "\n\n\n\n\u001dVB\u0000").getBytes(StandardCharsets.ISO_8859_1);
    }

    /** This tablet's own addresses on local networks. */
    static List<String> adresses() throws IOException {
        List<String> l = new ArrayList<>();
        for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
            if (!n.isUp() || n.isLoopback() || n.isPointToPoint()) continue;
            for (InterfaceAddress a : n.getInterfaceAddresses()) { InetAddress x = a.getAddress(); if (x instanceof Inet4Address && privee(x.getHostAddress())) l.add(x.getHostAddress()); }
        }
        return l;
    }

    /** Devices that answer on the printer port, among the 254 neighbours of each address. */
    public static List<String> chercher(int port) throws IOException {
        List<String> tous = new ArrayList<>();
        for (String moi : adresses()) { String r = moi.substring(0, moi.lastIndexOf('.') + 1); for (int i = 1; i < 255; i++) if (!tous.contains(r + i) && !moi.equals(r + i)) tous.add(r + i); }
        return sonder(tous, port);
    }

    /** Name given by the shop's router, when it has one. */
    public static String nom(String ip) { try { String n = InetAddress.getByName(ip).getCanonicalHostName(); return n.equals(ip) ? "" : n.split("\\.")[0]; } catch (IOException e) { return ""; } }

    static List<String> sonder(List<String> ips, int port) {
        TreeSet<String> vus = new TreeSet<>(); ExecutorService x = Executors.newFixedThreadPool(48);
        for (String ip : ips) x.execute(() -> { try (Socket s = new Socket()) { s.connect(new InetSocketAddress(ip, port), 900); synchronized (vus) { vus.add(ip); } } catch (IOException e) { /* nobody there */ } });
        x.shutdown(); try { x.awaitTermination(30, TimeUnit.SECONDS); } catch (InterruptedException e) { x.shutdownNow(); }
        synchronized (vus) { return new ArrayList<>(vus); }
    }
}
