import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const APP_NAME = process.env.APP_NAME || 'Mummble'; // rename the app here, nowhere else
export const DATA = process.env.DATA_DIR || join(ROOT, 'data');
export const MODEL = process.env.MODEL_DIR || join(ROOT, 'model');
export const PORT = +(process.env.PORT || 3000);
export const PUBLIC_URL = (process.env.PUBLIC_URL || `http://localhost:${PORT}`).replace(/\/$/, '');
export const ADMIN = (process.env.ADMIN || '').toLowerCase(); // username that can review reports
export const TRUST_PROXY = process.env.TRUST_PROXY === '1';
export const OPERATOR = process.env.OPERATOR || '[Company legal name]'; // who runs the app, shown in the terms and privacy pages
export const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL || '[support email]';
export const LEGAL_REVIEWED = process.env.LEGAL_REVIEWED === '1'; // hides the "draft" banner on the legal pages
export const MIN_AGE = +(process.env.MIN_AGE || 13);
export const AUTO_HIDE = 3; // reports from different people before a memo is hidden until a moderator looks
export const RESET_MINUTES = 60;
export const GIPHY_KEY = process.env.GIPHY_API_KEY || ''; // a GIPHY key is meant to be used from the browser, so it is sent to logged-in people
export const MIN = 3, FEED = 60, PODCAST = 600, MAX = 3600; // seconds
export const HOME_DAYS = 7, EVERYONE_HOURS = 24, EVERYONE_LIMIT = 30;
export const COLORS = ['#ff7f5c', '#ffcb3d', '#8ed2ff', '#c8b1ff', '#ff9fca', '#7bdcb5', '#ffb071'];
export const PROMPTS = [
  'What is something small that made today better?', 'What did you change your mind about this year?',
  'What is the dumbest thing you did this week?', 'Who should more people know about?',
  'What is your most useless talent?', 'What are you putting off right now?',
  'What did your parents get right?', 'What is the best meal you had lately?',
  'What is a rule you made up for yourself?', 'What would you tell yourself five years ago?',
  'What sound do you love?', 'What is a hill you will die on?',
  'What did you overhear today?', 'What was your first job like?',
  'What are you weirdly good at?', 'What is the worst advice you ever took?',
  'What do you miss about being a kid?', 'What is one thing you would never buy cheap?',
  'What was the last thing that made you laugh out loud?', 'What is a song you are sick of?',
  'What is the best thing about where you live?', 'What do you want to get better at?',
  'What is your go-to excuse?', 'What do people get wrong about your job?',
  'What is a compliment you still think about?', 'What did you almost do?',
  'What is the longest you have waited for something?', 'What are you looking forward to?',
  'What is a tiny thing that annoys you?', 'Who did you talk to today that you want to thank?',
  'What is something you finally finished?',
];
export const promptFor = (t = Date.now()) => PROMPTS[Math.floor(t / 864e5) % PROMPTS.length];
export const colorOf = u => COLORS[[...u].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % COLORS.length];
