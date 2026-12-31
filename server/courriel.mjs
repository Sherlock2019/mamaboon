// Outgoing e-mail (owner, 14 Dec 2026: password reset links, sent from the owner's Gmail).
// Plain SMTP over TLS, no dependency. Settings in /etc/mamaboon.env: MB_SMTP_USER, MB_SMTP_PASS (Gmail app password),
// optional MB_SMTP_HOST (smtp.gmail.com), MB_SMTP_PORT (465), MB_SMTP_FROM (display name).
// Tests set MB_MAIL_DIR instead: each message is written there as a file and nothing is sent.
import tls from 'node:tls';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { marque } from './enseigne.mjs';

const env = process.env;
export const courrielActif = () => !!(env.MB_MAIL_DIR || (env.MB_SMTP_USER && env.MB_SMTP_PASS));

const b64 = s => Buffer.from(s, 'utf8').toString('base64');
const entete = s => /^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${b64(s)}?=`;

function message(a, sujet, texte, repondre, html) {
  const de = env.MB_SMTP_USER || 'test@example.com', nom = env.MB_SMTP_FROM || marque();
  const code = x => b64(x).replace(/.{1,76}/g, '$&\r\n'), corps = code(texte), lim = 'mb' + crypto.randomBytes(12).toString('hex'), partie = (type, x) => [`--${lim}`, `Content-Type: ${type}; charset=UTF-8`, 'Content-Transfer-Encoding: base64', '', code(x)];
  return [`From: ${entete(nom)} <${de}>`, `To: <${a}>`, ...(/^[^\s<>@]+@[^\s<>@]+$/.test(repondre || '') ? [`Reply-To: <${repondre}>`] : []), `Subject: ${entete(sujet)}`, `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomBytes(12).toString('hex')}@mamaboon>`, 'MIME-Version: 1.0', ...(html ? [`Content-Type: multipart/alternative; boundary="${lim}"`, '', ...partie('text/plain', texte), ...partie('text/html', html), `--${lim}--`, ''] : ['Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64', '', corps])].join('\r\n');
}

/** Sends one e-mail: plain text, plus an HTML version when given. Resolves when the server accepted it. */
export async function envoyerCourriel(a, sujet, texte, repondre = '', html = '') {
  if (env.MB_NOM) [sujet, texte, html] = [sujet, texte, html].map(x => String(x || '').replace(/MamaBoon/g, () => marque())); /* another restaurant's BoonOS (resto.mjs) */
  if (!/^[^\s<>@]+@[^\s<>@]+$/.test(a)) throw new Error('adresse invalide');
  const msg = message(a, sujet, texte, repondre, html);
  if (env.MB_MAIL_DIR) { fs.writeFileSync(path.join(env.MB_MAIL_DIR, `${Date.now()}-${crypto.randomBytes(3).toString('hex')}.eml`), msg); return; }
  if (!courrielActif()) throw new Error('e-mail non configuré');
  const host = env.MB_SMTP_HOST || 'smtp.gmail.com', port = Number(env.MB_SMTP_PORT || 465), user = env.MB_SMTP_USER;
  await new Promise((ok, ko) => {
    const s = tls.connect({ host, port, servername: host }), file = [], fin = e => { s.destroy(); e ? ko(e) : ok(); };
    let tampon = '', etape = 0;
    const cmds = [['EHLO mamaboon', 250], ['AUTH PLAIN ' + b64(`\0${user}\0${env.MB_SMTP_PASS}`), 235], [`MAIL FROM:<${user}>`, 250], [`RCPT TO:<${a}>`, 250], ['DATA', 354],
      [msg.replace(/^\./gm, '..') + '\r\n.', 250], ['QUIT', 221]];
    s.setTimeout(20000, () => fin(new Error('SMTP: délai dépassé')));
    s.on('error', fin);
    s.on('data', d => { tampon += d; let i;
      while ((i = tampon.indexOf('\r\n')) >= 0) { const l = tampon.slice(0, i); tampon = tampon.slice(i + 2); file.push(l); if (l[3] === '-') continue;
        const code = +l.slice(0, 3), attendu = etape === 0 ? 220 : cmds[etape - 1][1];
        if (code !== attendu) return fin(new Error(`SMTP ${code}`));
        if (etape === cmds.length) return fin(); s.write(cmds[etape][0] + '\r\n'); etape++; } });
  });
}
