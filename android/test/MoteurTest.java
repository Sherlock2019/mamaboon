package fr.mamaboon.tablette;

import java.io.IOException;
import java.util.List;

/** Runs the app's print engine on a PC; started by server/test-cuisine.mjs. Arguments: site, key, port of the fake printer on 127.0.0.1. */
public class MoteurTest {
    public static void main(String[] a) {
        int port = Integer.parseInt(a[2]);
        boolean adresses = Moteur.privee("192.168.1.5") && Moteur.privee("10.0.0.9") && Moteur.privee("172.31.2.2") && !Moteur.privee("8.8.8.8") && !Moteur.privee("127.0.0.1") && !Moteur.privee("172.32.0.1") && !Moteur.privee("192.168.1.999") && !Moteur.privee("localhost");
        System.out.println("adresses " + (adresses ? "ok" : "KO"));
        System.out.println("scan " + (Moteur.sonder(List.of("127.0.0.1", "127.0.0.2"), port).contains("127.0.0.1") && Moteur.sonder(List.of("127.0.0.1"), 1).isEmpty() ? "ok" : "KO"));
        new Moteur(a[0], a[1], 200, (t, ok) -> { if (!t.equals("Impression prête")) System.out.println(t); }) {
            @Override protected void envoyer(String ip, int p, byte[] d) throws IOException { if (!privee(ip)) throw new IOException("adresse"); imprimer("127.0.0.1", port, d); }
        }.boucler();
    }
}
