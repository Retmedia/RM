import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DATA } from './config.js';
for (const d of ['', 'audio', 'photos', 'clips', 'tmp']) mkdirSync(join(DATA, d), { recursive: true });
export const db = new DatabaseSync(join(DATA, 'app.db'));
db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL, name TEXT NOT NULL, pass TEXT NOT NULL, photo INTEGER DEFAULT 0, podcast INTEGER DEFAULT 0, email TEXT DEFAULT '', created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS follows(a INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, b INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, PRIMARY KEY(a,b)) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS follows_b ON follows(b);
CREATE TABLE IF NOT EXISTS blocks(a INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, b INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, PRIMARY KEY(a,b)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS communities(id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL, about TEXT NOT NULL, owner INTEGER REFERENCES users ON DELETE SET NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS members(community INTEGER NOT NULL REFERENCES communities ON DELETE CASCADE, user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, PRIMARY KEY(community,user)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS notes(id TEXT PRIMARY KEY, user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, parent TEXT REFERENCES notes ON DELETE CASCADE, community INTEGER REFERENCES communities ON DELETE SET NULL, title TEXT NOT NULL, prompt TEXT NOT NULL, seconds REAL NOT NULL, bytes INTEGER NOT NULL, peaks TEXT NOT NULL, clip_peaks TEXT NOT NULL, words TEXT NOT NULL DEFAULT '[]', caption TEXT NOT NULL DEFAULT '', captions TEXT NOT NULL, created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS notes_user ON notes(user, created);
CREATE INDEX IF NOT EXISTS notes_created ON notes(created);
CREATE INDEX IF NOT EXISTS notes_parent ON notes(parent);
CREATE INDEX IF NOT EXISTS notes_community ON notes(community, created);
CREATE TABLE IF NOT EXISTS heard(user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, note TEXT NOT NULL REFERENCES notes ON DELETE CASCADE, PRIMARY KEY(user,note)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS laughs(note TEXT NOT NULL REFERENCES notes ON DELETE CASCADE, user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, PRIMARY KEY(note,user)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS reports(user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, note TEXT NOT NULL REFERENCES notes ON DELETE CASCADE, reason TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY(user,note)) WITHOUT ROWID;`);
// Columns and tables added after the first release. Safe to run on every start.
const has = (t, c) => db.prepare(`PRAGMA table_info(${t})`).all().some(r => r.name === c);
const add = (t, c, def) => { if (!has(t, c)) db.exec(`ALTER TABLE ${t} ADD COLUMN ${c} ${def}`); };
add('users', 'private', 'INTEGER NOT NULL DEFAULT 0');
add('users', 'banned', 'INTEGER NOT NULL DEFAULT 0');
add('users', 'terms', 'INTEGER NOT NULL DEFAULT 0'); // when they agreed to the terms
add('users', 'onboarded', 'INTEGER NOT NULL DEFAULT 1'); // accounts made before onboarding existed skip it
add('notes', 'hidden', 'INTEGER NOT NULL DEFAULT 0'); // hidden by reports or a moderator, kept for review
add('notes', 'flag', "TEXT NOT NULL DEFAULT ''"); // why the automatic filter wants a human to look
db.exec(`CREATE TABLE IF NOT EXISTS requests(a INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, b INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, created INTEGER NOT NULL, PRIMARY KEY(a,b)) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS requests_b ON requests(b);
CREATE TABLE IF NOT EXISTS resets(token TEXT PRIMARY KEY, user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, expires INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS users_email ON users(email COLLATE NOCASE);
CREATE INDEX IF NOT EXISTS notes_flag ON notes(flag) WHERE flag<>'' OR hidden=1;
CREATE TABLE IF NOT EXISTS texts(id TEXT PRIMARY KEY, user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, note TEXT NOT NULL REFERENCES notes ON DELETE CASCADE, body TEXT NOT NULL, gif TEXT NOT NULL DEFAULT '', hidden INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS texts_note ON texts(note, created);
CREATE TABLE IF NOT EXISTS text_reports(user INTEGER NOT NULL REFERENCES users ON DELETE CASCADE, text TEXT NOT NULL REFERENCES texts ON DELETE CASCADE, reason TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY(user,text)) WITHOUT ROWID;`);
const cache = new Map();
const st = q => cache.get(q) || (cache.set(q, db.prepare(q)), cache.get(q));
export const get = (q, ...a) => st(q).get(...a), all = (q, ...a) => st(q).all(...a), run = (q, ...a) => st(q).run(...a);
