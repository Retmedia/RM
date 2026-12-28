// Sends account email (password resets). Uses Resend (resend.com) when RESEND_API_KEY is set.
// Without a key the message is printed to the server log, or written to MAIL_DIR for tests,
// so nothing breaks before you pick an email provider.
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { APP_NAME } from './config.js';
const KEY = process.env.RESEND_API_KEY, FROM = process.env.MAIL_FROM || `${APP_NAME} <noreply@example.com>`, DIR = process.env.MAIL_DIR;
export const mailOn = !!KEY;
export async function sendMail({ to, subject, text }) {
  if (DIR) { mkdirSync(DIR, { recursive: true }); writeFileSync(join(DIR, Date.now() + '-' + randomBytes(3).toString('hex') + '.json'), JSON.stringify({ to, subject, text })); return; }
  if (!KEY) { console.log(`[mail not set up] to ${to}: ${subject}\n${text}`); return; }
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: FROM, to: [to], subject, text }) });
  if (!r.ok) throw new Error(`mail failed: ${r.status} ${(await r.text()).slice(0, 200)}`);
}
