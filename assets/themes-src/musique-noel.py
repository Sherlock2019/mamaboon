"""Christmas music of the site: music box, harp and sleigh bells, made here from two public-domain tunes
(Jingle Bells, J. Pierpont, 1857; We Wish You a Merry Christmas, traditional). No recording is used.
Run:  python musique-noel.py out.wav   (numpy, scipy)   then:  ffmpeg -i out.wav -b:a 96k gourmet/assets/themes/noel-musique.mp3"""
import sys, numpy as np
from scipy.io import wavfile
from scipy.signal import fftconvolve, butter, sosfilt
R = 44100; rng = np.random.default_rng(3)
N = {n: i for i, n in enumerate(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'])}
hz = lambda m: 440 * 2 ** ((m - 69) / 12); midi = lambda s: N[s[:-1]] + 12 * (int(s[-1]) + 1)
def boite(m, v=.5):
    t = np.arange(int(R * 1.9)) / R; f = hz(m); o = sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * d) for k, a, d in [(1, 1, 2.6), (2, .35, 4.2), (3.01, .22, 6.5), (5.4, .10, 13), (8.9, .04, 25)]); return v * o * np.minimum(1, t / .003)
def harpe(m, v=.2):
    t = np.arange(int(R * 1.6)) / R; f = hz(m); o = sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * (2.4 + k)) / k ** 1.6 for k in range(1, 6)); return v * o * np.minimum(1, t / .006)
SOS = butter(4, [5200, 12500], 'band', fs=R, output='sos')
def grelot(v): n = int(R * .13); t = np.arange(n) / R; return v * sosfilt(SOS, rng.standard_normal(n)) * np.exp(-t * 34) * np.minimum(1, t / .004)
AC = {'C': 'C3 E4 G4', 'F': 'F2 A3 C4', 'G': 'G2 B3 D4', 'D': 'D3 F#3 A3', 'E': 'E3 G#3 B3', 'Am': 'A2 C4 E4'}
P = []  # (time, sound, pan)
def jouer(t0, bpm, mel, accords, temps):
    q = 60 / bpm; t = t0
    for note in mel.split():
        n, d = note.split(':'); d = float(d)
        if n != '-': P.append((t, boite(midi(n) + 12, .42), .1)); P.append((t, boite(midi(n), .22), -.1))
        t += d * q
    return t
def fond(t0, bpm, accords, temps):
    q = 60 / bpm
    for i, a in enumerate(accords.split()):
        b, *h = AC[a].split(); T = t0 + i * temps * q; P.append((T, harpe(midi(b), .34), 0))
        for k in range(1, temps):
            for x in h: P.append((T + k * q, harpe(midi(x), .10), .35 if k % 2 else -.35))
        for k in range(temps * 2): P.append((T + k * q / 2, grelot(.30 if k % 2 == 0 else .15), .5 if k % 2 else -.5))
A = 'E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4 F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5 '
J = A + 'E5:1 D5:1 D5:1 E5:1 D5:2 G5:2 ' + A + 'G5:1 G5:1 F5:1 D5:1 C5:4'
W = 'G4:1 C5:1 C5:.5 D5:.5 C5:.5 B4:.5 A4:1 A4:1 A4:1 D5:1 D5:.5 E5:.5 D5:.5 C5:.5 B4:1 G4:1 G4:1 E5:1 E5:.5 F5:.5 E5:.5 D5:.5 C5:1 A4:1 G4:.5 G4:.5 A4:1 D5:1 B4:1 C5:2 '
b1, b2 = 176, 150
jouer(0, b1, J, None, 4); fond(0, b1, 'C C C C F C D G C C C C F C G C', 4); t1 = 16 * 4 * 60 / b1
q2 = 60 / b2; jouer(t1, b2, W + W, None, 3); fond(t1 + q2, b2, 'C F D G E Am G C C F D G E Am G C', 3); fin = t1 + 48 * q2
n = int(fin * R); S = np.zeros((n + 4 * R, 2))
for t, s, p in P:
    i = int(t * R); S[i:i + len(s), 0] += s * (1 - p) * .7; S[i:i + len(s), 1] += s * (1 + p) * .7
r = rng.standard_normal((int(R * 1.3), 2)) * np.exp(-np.arange(int(R * 1.3)) / R * 5)[:, None]; r /= np.sqrt((r ** 2).sum(0))
S = np.stack([S[:, c] + .16 * fftconvolve(S[:, c], r[:, c])[:len(S)] for c in (0, 1)], 1)
S[:len(S) - n] += S[n:]; S = S[:n]  # the last notes ring over the first ones: the loop has no gap
S *= .8 / np.abs(S).max(); wavfile.write(sys.argv[1], R, (S * 32767).astype(np.int16)); print('seconds', round(fin, 1), 'rms dB', round(20 * np.log10(np.sqrt((S ** 2).mean())), 1))
