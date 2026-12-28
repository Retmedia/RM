// Terms, privacy policy and community rules, served at /terms, /privacy and /guidelines.
// These are starting drafts in plain English, not legal advice. Have a lawyer review them
// before launch, then set LEGAL_REVIEWED=1 to hide the draft banner.
import { APP_NAME as A, OPERATOR, SUPPORT_EMAIL, LEGAL_REVIEWED, MIN_AGE, PUBLIC_URL } from './config.js';
const UPDATED = 'December 28, 2026';
const x = s => String(s).replace(/[<>&"']/g, c => `&#${c.charCodeAt(0)};`);
const mail = `<a href="mailto:${x(SUPPORT_EMAIL)}">${x(SUPPORT_EMAIL)}</a>`;

const PAGES = {
  terms: ['Terms of Service', `
<p>These terms are an agreement between you and ${x(OPERATOR)} ("we", "us") about your use of ${x(A)} at ${x(PUBLIC_URL)} and any ${x(A)} app. By making an account you agree to them. If you don't agree, don't use ${x(A)}.</p>
<h2>Who can use it</h2>
<p>You must be at least ${MIN_AGE} years old, and old enough in your country to agree to these terms without a parent's consent. One person per account. Keep your password to yourself; you're responsible for what happens on your account.</p>
<h2>Your memos</h2>
<p>You own what you record. To run the service, you give us a worldwide, non-exclusive, royalty-free license to store, copy, transcribe, play, display and distribute your memos, captions, name and photo inside ${x(A)}, and in any podcast feed you switch on. This license ends when you delete the memo or your account, except for copies other people already saved (for example a video you exported and posted elsewhere) and backups we delete on our normal schedule.</p>
<p>Captions are written automatically and can be wrong. Exported videos are yours to post; the rules of the place you post them apply there.</p>
<h2>What you can't do</h2>
<ul><li>Break the <a href="/guidelines">community rules</a> or the law.</li>
<li>Record or post someone else's voice or private conversation without their permission.</li>
<li>Post content you don't have the rights to, such as copyrighted music.</li>
<li>Spam, impersonate people, run automated accounts, or try to get around blocks, bans or rate limits.</li>
<li>Attack, overload, scrape or reverse engineer the service.</li></ul>
<h2>Moderation</h2>
<p>We may hide or remove content, and suspend or close accounts, that break these terms or the community rules, or that put people at risk. Automatic filters and reports from users help us find it. If you think we got it wrong, write to ${mail}.</p>
<h2>Copyright complaints</h2>
<p>If you believe something on ${x(A)} infringes your copyright, send a notice to ${mail} with the details required by the US Digital Millennium Copyright Act (DMCA). [Registered DMCA agent name and address go here.]</p>
<h2>Ending</h2>
<p>You can delete your account at any time in Settings; your memos are deleted with it. We may stop offering ${x(A)}, or end your access, with notice where we reasonably can.</p>
<h2>No warranty</h2>
<p>${x(A)} is provided "as is". We don't promise it will always be available, error-free or that content on it is accurate. To the fullest extent the law allows, we are not liable for indirect or consequential damages, and our total liability to you is limited to the greater of $100 or what you paid us in the last 12 months.</p>
<h2>Disputes</h2>
<p>These terms are governed by the laws of the State of [State], USA. [Your lawyer should decide on venue and whether to include an arbitration clause.]</p>
<h2>Changes</h2>
<p>We'll post changes here and tell you in the app before important changes take effect. Questions: ${mail}.</p>`],

  privacy: ['Privacy Policy', `
<p>This policy explains what ${x(OPERATOR)} collects when you use ${x(A)}, why, and what you can do about it. We don't sell your personal information and we don't show ads.</p>
<h2>What we collect</h2>
<ul><li><b>Account details:</b> your name, username, email address, password (stored only as a salted hash), and profile photo if you add one.</li>
<li><b>Your memos:</b> the audio you record or upload, its length and waveform, and the captions we generate from it.</li>
<li><b>Activity:</b> who you follow and block, groups you join, which memos you've heard or laughed at, and reports you make.</li>
<li><b>Technical data:</b> your IP address and basic request details, kept briefly to keep the service secure and to limit abuse. We use one cookie to keep you logged in. No advertising or tracking cookies.</li></ul>
<h2>How we use it</h2>
<ul><li>To run ${x(A)}: play memos to the people allowed to hear them, write captions, make videos you ask for, and send password reset emails.</li>
<li>To keep people safe: automatic filters scan names, titles and captions for slurs and threats, and moderators review reported memos.</li>
<li>To fix problems and improve the service.</li></ul>
<p>Captions are made on our own servers. Your audio is not sent to an outside AI company.</p>
<h2>Who can hear you</h2>
<p>Public accounts: people who follow you, and anyone using the Everyone feed for 24 hours after you post. Private accounts: only followers you approve, plus people you reply to. Podcast feeds you switch on are public on the internet.</p>
<h2>Who we share it with</h2>
<p>Service providers who host our servers and send our email, under contracts that limit their use of your data: [hosting provider], [email provider]. We'll share information if the law requires it, or to protect someone from serious harm.</p>
<h2>How long we keep it</h2>
<p>Until you delete it. Deleting a memo deletes its audio and captions. Deleting your account deletes your memos, follows and profile. Backups are overwritten within [30] days.</p>
<h2>Your rights</h2>
<p>You can download your data (Settings, then Download my data), correct it, or delete your account at any time. Depending on where you live (for example California or the EU), you may have extra rights, such as to know what we hold or to object to how we use it. Write to ${mail} and we'll respond within the time the law requires.</p>
<h2>Children</h2>
<p>${x(A)} is not for children under ${MIN_AGE}. If we learn an account belongs to a child under ${MIN_AGE}, we delete it.</p>
<h2>Security</h2>
<p>Connections are encrypted, passwords are hashed, and access to our servers is limited. No system is perfect; if a breach affects you, we'll tell you as the law requires.</p>
<h2>Changes and contact</h2>
<p>We'll post changes here and tell you in the app about important ones. ${x(OPERATOR)}, [mailing address]. ${mail}.</p>`],

  guidelines: ['Community rules', `
<p>${x(A)} is for hearing real people. Keep it that way.</p>
<h2>Not allowed</h2>
<ul><li><b>Hate:</b> attacking people for race, ethnicity, religion, gender, sexual orientation, disability or similar.</li>
<li><b>Harassment and threats:</b> bullying, threats of violence, telling people to hurt themselves.</li>
<li><b>Sexual content:</b> sexual content of any kind involving minors, which we report to the authorities, and explicit sexual content in general.</li>
<li><b>Private information:</b> sharing someone's address, phone number or other private details, or recording people without their permission.</li>
<li><b>Dangerous acts:</b> promoting self-harm, terrorism or violent groups, or selling drugs or weapons.</li>
<li><b>Spam and fakes:</b> repetitive posts, scams, pretending to be someone else.</li>
<li><b>Other people's work:</b> music or recordings you don't have the rights to.</li></ul>
<h2>What happens</h2>
<p>Memos reported by several people are hidden until a moderator looks. Moderators can remove memos and suspend accounts. Serious or repeated breaks lead to a permanent ban.</p>
<h2>If you're in danger</h2>
<p>${x(A)} isn't an emergency service. If you or someone else is in danger, call your local emergency number. In the US you can call or text 988 to reach the Suicide and Crisis Lifeline.</p>
<p>Report a memo with the More button on it. Block anyone from their page. Questions: ${mail}.</p>`],
};

export function page(name) {
  const [title, body] = PAGES[name];
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · ${x(A)}</title>
<style>@font-face{font-family:Gabarito;src:url(/fonts/Gabarito.ttf);font-weight:400 900}:root{color-scheme:dark}body{margin:0;background:#07060b;color:#ece8f4;font:400 17px/1.6 Gabarito,system-ui,sans-serif}
main{max-width:720px;margin:0 auto;padding:48px 22px 80px}h1{font-size:44px;line-height:1.05;letter-spacing:-.03em;margin:8px 0 6px}h2{font-size:21px;margin:32px 0 8px}a{color:#ff9a76}
.top{display:flex;gap:18px;font-weight:600}.top a{text-decoration:none;color:#b7aec6}.top a:first-child{color:#ece8f4;margin-right:auto}.soft{color:#8f879d}
.draft{background:#ffcb3d;color:#1a1420;padding:12px 16px;border-radius:14px;font-weight:600;margin:20px 0}ul{padding-left:22px}li{margin:6px 0}</style></head>
<body><main><nav class="top"><a href="/">${x(A)}</a><a href="/terms">Terms</a><a href="/privacy">Privacy</a><a href="/guidelines">Rules</a></nav>
${LEGAL_REVIEWED ? '' : '<p class="draft">Draft. Not yet reviewed by a lawyer. Words in [brackets] still need filling in.</p>'}
<h1>${title}</h1><p class="soft">Last updated ${UPDATED}</p>${body}</main></body></html>`;
}
