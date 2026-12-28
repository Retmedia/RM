// A first line of automatic moderation. It catches the worst slurs and threats, including
// spellings like "n1gg3r" or "f a g", in names, titles and captions. It is not a full
// moderation service: people will find ways round it, so reports and the review queue still matter.
// Words are stored encoded so the code can be read without reading the list.
// Add your own with BLOCKLIST=word1,word2 (plain text) in the environment.
import { readFileSync, existsSync } from 'node:fs';
const BASE = Buffer.from('bmlnZ2VyLG5pZ2dhLGZhZ2dvdCxmYWcsa2lrZSxzcGljLGNoaW5rLGdvb2ssd2V0YmFjayxiZWFuZXIscmFnaGVhZCx0cmFubnksY29vbixyZXRhcmQsZHlrZSxreXMsa2lsbHlvdXJzZWxmLGdvdG9raWxseW91cnNlbGYsaGVpbGhpdGxlcixzaWVnaGVpbA==', 'base64').toString().split(',');
const extra = (process.env.BLOCKLIST || '').split(',').concat(process.env.BLOCKLIST_FILE && existsSync(process.env.BLOCKLIST_FILE) ? readFileSync(process.env.BLOCKLIST_FILE, 'utf8').split(/[\n,]/) : []);
const LEET = { 0: 'o', 1: 'i', 2: 'z', 3: 'e', 4: 'a', 5: 's', 6: 'g', 7: 't', 8: 'b', 9: 'g', '@': 'a', '$': 's', '!': 'i', '|': 'i', '+': 't' };
const squash = w => w.replace(/(.)\1+/g, '$1'); // "niiiigger" and "nigger" look the same
const norm = s => String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[0-9@$!|+]/g, c => LEET[c] || c);
const LIST = new Set([...BASE, ...extra].map(w => squash(norm(w).replace(/[^a-z]/g, ''))).filter(w => w.length > 1));
const hit = w => LIST.has(w) || (w.endsWith('s') && LIST.has(w.slice(0, -1))) || (w.endsWith('es') && LIST.has(w.slice(0, -2)));

/** True when the text contains a listed word, alone or spelled out with spaces or dots between letters. */
export function bad(text) {
  const words = norm(text).split(/[^a-z]+/).filter(Boolean).map(squash);
  if (words.some(hit)) return true;
  // runs of single letters ("f a g") and short phrases written as one ("go kill yourself")
  for (let i = 0; i < words.length; i++) {
    let joined = '';
    for (let j = i; j < Math.min(words.length, i + 4); j++) { joined = squash(joined + words[j]); if (j > i && hit(joined)) return true; }
  }
  return false;
}
