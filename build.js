#!/usr/bin/env node
/* Zero To Gain Education — static site builder (no dependencies).
   Reads content/*.json (edited from /admin), writes the finished site to dist/.
   Cloudflare Pages: build command `node build.js`, output directory `dist`.
   PREVIEW=1 node build.js  -> links end with index.html (for opening files directly). */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = __dirname, OUT = path.join(ROOT, 'dist'), STATIC = path.join(ROOT, 'static');
const PREVIEW = process.env.PREVIEW === '1';
const J = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'content', f), 'utf8'));
const S = J('settings.json'), NOTICE = J('notice.json'), HOME = J('home.json'), ABOUT = J('about.json'),
  COURSES = J('courses.json'), STUDY = J('study.json'), FAQ = J('faq.json'), CREDITS = J('credits.json'), FORM = J('form.json');
const BRANCHES = fs.existsSync(path.join(ROOT, 'content', 'branches.json')) ? J('branches.json') : { list: [] };
const BR = (BRANCHES.list || []).filter(b => b && b.show !== false && b.name && (b.name.bn || b.name.en));
const LANGS = ['bn', 'en', 'ja'];
const MSG = S.messenger_link || S.facebook || ''; /* m.me link if set, else the Facebook page */
const SITE = (S.site_url || '').replace(/\/+$/, '');

/* ---------- helpers ---------- */
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
let L = 'bn';
const t = o => (o && typeof o === 'object') ? (o[L] || o.bn || o.en || '') : (o || '');
const paras = s => esc(s).split(/\n\s*\n/).map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
const tel = n => 'tel:' + String(n).replace(/[^+\d]/g, '');
const wa = (n, txt) => 'https://wa.me/' + String(n).replace(/\D/g, '') + (txt ? '?text=' + encodeURIComponent(txt) : '');
function rel(lang, page) { const d = (lang !== 'bn' ? 1 : 0) + (page ? 1 : 0); return d ? '../'.repeat(d) : './'; }
let CUR = { lang: 'bn', page: '' };
const A = p => rel(CUR.lang, CUR.page) + String(p).replace(/^\/+/, '');
function U(page, hash, lang) {
  lang = lang || CUR.lang;
  let p = rel(CUR.lang, CUR.page) + (lang !== 'bn' ? lang + '/' : '') + (page ? page + '/' : '');
  if (PREVIEW) p += 'index.html';
  return p + (hash ? '#' + hash : '');
}
const ABS = (page, lang) => SITE + '/' + (lang !== 'bn' ? lang + '/' : '') + (page ? page + '/' : '');

/* ---------- UI strings ---------- */
const UI = {
  home: { bn: 'হোম', en: 'Home', ja: 'ホーム' },
  about: { bn: 'আমাদের সম্পর্কে', en: 'About Us', ja: '私たちについて' },
  intro: { bn: 'প্রতিষ্ঠানের পরিচিতি', en: 'Who we are', ja: '会社概要' },
  chairmanMsg: { bn: 'চেয়ারম্যানের বাণী', en: "Chairman's message", ja: '会長メッセージ' },
  ceoMsg: { bn: 'CEO-র বাণী', en: "CEO's message", ja: 'CEOメッセージ' },
  mission: { bn: 'লক্ষ্য ও উদ্দেশ্য', en: 'Mission & goals', ja: '使命と目標' },
  why: { bn: 'কেন ZTG', en: 'Why ZTG', ja: '選ばれる理由' },
  courses: { bn: 'কোর্সসমূহ', en: 'Courses', ja: 'コース' },
  batches: { bn: 'ব্যাচ ও সার্টিফিকেট', en: 'Batches & certificate', ja: 'クラスと修了証' },
  study: { bn: 'বিদেশে উচ্চশিক্ষা', en: 'Study Abroad', ja: '海外留学' },
  studyJp: { bn: 'জাপানে উচ্চশিক্ষা', en: 'Study in Japan', ja: '日本留学' },
  tabJapan: { bn: 'জাপান', en: 'Japan', ja: '日本' },
  tabChina: { bn: 'চায়না', en: 'China', ja: '中国' },
  mainFocus: { bn: 'প্রধান', en: 'Main focus', ja: 'メイン' },
  formTitleStudy: { bn: 'ফ্রি পরামর্শ বা আবেদনের জন্য ফর্ম', en: 'Form for free advice or to apply', ja: '無料相談・お申し込みフォーム' },
  writeReview: { bn: 'Google-এ রিভিউ দিন', en: 'Review us on Google', ja: 'Googleで口コミを書く' },
  messenger: { bn: 'Messenger', en: 'Messenger', ja: 'Messenger' },
  orSend: { bn: 'অথবা', en: 'or', ja: 'または' },
  formWhere: { bn: 'দ্রুত উত্তর পেতে WhatsApp-এও পাঠাতে পারেন — আপনার পূরণ করা তথ্যসহ মেসেজ স্বয়ংক্রিয়ভাবে তৈরি হয়ে যাবে।', en: 'For a faster reply, send on WhatsApp — a message with your details is prepared for you.', ja: 'お急ぎの方はWhatsAppで送信できます（入力内容が自動でメッセージになります）。' },
  visa: { bn: 'জাপান স্টুডেন্ট ভিসা', en: 'Japan student visa', ja: '日本留学ビザ' },
  process: { bn: 'ভর্তি ও ভিসার ধাপ', en: 'Admission & visa steps', ja: '留学までの流れ' },
  docs: { bn: 'প্রয়োজনীয় কাগজপত্র', en: 'Required documents', ja: '必要書類' },
  job: { bn: 'জব ভিসায় সহায়তা', en: 'Job visa support', ja: '就労ビザのサポート' },
  china: { bn: 'চায়নায় উচ্চশিক্ষা', en: 'Study in China', ja: '中国留学' },
  admission: { bn: 'ভর্তি', en: 'Admission', ja: '入学' },
  apply: { bn: 'অনলাইনে আবেদন', en: 'Apply online', ja: 'オンライン申込' },
  faq: { bn: 'সাধারণ প্রশ্ন (FAQ)', en: 'FAQ', ja: 'よくある質問' },
  contact: { bn: 'যোগাযোগ', en: 'Contact', ja: 'お問い合わせ' },
  mapNav: { bn: 'ঠিকানা ও ম্যাপ', en: 'Address & map', ja: '所在地・地図' },
  branchesNav: { bn: 'আমাদের শাখাসমূহ', en: 'Our branches', ja: '拠点一覧' },
  headOffice: { bn: 'প্রধান কার্যালয়', en: 'Head office', ja: '本部' },
  branchTag: { bn: 'শাখা', en: 'Branch', ja: '支部' },
  comingSoon: { bn: 'শীঘ্রই চালু হচ্ছে', en: 'Opening soon', ja: '近日開設' },
  branchManager: { bn: 'শাখা প্রধান', en: 'Branch manager', ja: '支部責任者' },
  nearestBranch: { bn: 'আপনার সুবিধাজনক শাখা', en: 'Preferred branch', ja: 'ご希望の拠点' },
  mapBtn: { bn: 'ম্যাপে দেখুন', en: 'View on map', ja: '地図を見る' },
  phoneNav: { bn: 'ফোন ও WhatsApp', en: 'Phone & WhatsApp', ja: '電話・WhatsApp' },
  applyNow: { bn: 'ভর্তি হোন', en: 'Apply now', ja: '今すぐ申込' },
  callNow: { bn: 'কল করুন', en: 'Call now', ja: '電話する' },
  whatsapp: { bn: 'WhatsApp', en: 'WhatsApp', ja: 'WhatsApp' },
  details: { bn: 'বিস্তারিত দেখুন', en: 'View details', ja: '詳しく見る' },
  allCourses: { bn: 'সব কোর্স দেখুন', en: 'See all courses', ja: 'すべてのコース' },
  readMore: { bn: 'আরও পড়ুন', en: 'Read more', ja: '続きを読む' },
  contactDetails: { bn: 'বিস্তারিত জানতে যোগাযোগ করুন', en: 'Contact us for details', ja: '詳細はお問い合わせください' },
  freeCounsel: { bn: 'ফ্রি কাউন্সেলিং নিন', en: 'Get free counselling', ja: '無料カウンセリング' },
  ourCourses: { bn: 'আমাদের কোর্সসমূহ', en: 'Our courses', ja: '開講コース' },
  journey: { bn: 'জাপানে পৌঁছানোর ৬টি ধাপ', en: '6 steps to Japan', ja: '日本までの6ステップ' },
  leaders: { bn: 'পরিচালনা পর্ষদ', en: 'Leadership', ja: '経営陣' },
  galleryTitle: { bn: 'স্বপ্নের দেশ জাপান', en: 'Japan, the land of dreams', ja: '夢の国・日本' },
  email: { bn: 'ইমেইল', en: 'Email', ja: 'メール' },
  address: { bn: 'ঠিকানা', en: 'Address', ja: '住所' },
  hours: { bn: 'অফিস সময়', en: 'Office hours', ja: '営業時間' },
  directions: { bn: 'Google Maps-এ দিক নির্দেশনা', en: 'Directions on Google Maps', ja: 'Googleマップで道順' },
  follow: { bn: 'আমাদের ফলো করুন', en: 'Follow us', ja: 'フォローする' },
  quick: { bn: 'দ্রুত লিংক', en: 'Quick links', ja: 'クイックリンク' },
  rights: { bn: 'সর্বস্বত্ব সংরক্ষিত', en: 'All rights reserved', ja: 'All rights reserved' },
  photoCredits: { bn: 'ছবির ক্রেডিট', en: 'Photo credits', ja: '写真クレジット' },
  waTip: { bn: 'প্রশ্ন আছে? WhatsApp-এ লিখুন 👋', en: 'Questions? Message us on WhatsApp 👋', ja: 'ご質問はWhatsAppでどうぞ 👋' },
  tapFlip: { bn: 'কার্ডে চাপ দিন বা মাউস রাখুন — অর্থ দেখুন', en: 'Tap or hover a card to see the meaning', ja: 'カードをタップすると意味が見られます' },
  thanksT: { bn: 'ধন্যবাদ! আপনার আবেদন পেয়েছি', en: 'Thank you! We received your application', ja: 'お申し込みありがとうございます' },
  thanksP: { bn: 'আমাদের টিম খুব শীঘ্রই আপনার সাথে যোগাযোগ করবে। জরুরি প্রয়োজনে সরাসরি কল বা WhatsApp করুন।', en: 'Our team will contact you very soon. For anything urgent, call or WhatsApp us directly.', ja: '担当者より近日中にご連絡いたします。お急ぎの場合はお電話またはWhatsAppでご連絡ください。' },
  backHome: { bn: 'হোমে ফিরে যান', en: 'Back to home', ja: 'ホームへ戻る' },
  notFound: { bn: 'পেজটি পাওয়া যায়নি', en: 'Page not found', ja: 'ページが見つかりません' },
  duration: { bn: 'সময়কাল', en: 'Duration', ja: '期間' },
  batchTitle: { bn: 'ব্যাচ', en: 'Batches', ja: 'クラス' },
  certTitle: { bn: 'কোর্স শেষে সার্টিফিকেট', en: 'Certificate on completion', ja: '修了証書' },
  studentVisaOnly: { bn: 'আমাদের মূল সেবা: জাপান স্টুডেন্ট ভিসা', en: 'Our core service: Japan student visa', ja: '主なサービス：日本留学ビザ' },
};
const u = k => t(UI[k]);

/* ---------- icons ---------- */
const IC = {
  phone: 'M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z',
  mail: 'M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z',
  pin: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 010-5 2.5 2.5 0 010 5z',
  clock: 'M12 2a10 10 0 100 20 10 10 0 000-20zm1 11H8v-2h3V6h2v7z',
  up: 'M12 4l-8 8h5v8h6v-8h5z',
  link: 'M3.9 12a3.1 3.1 0 013.1-3.1h4V7H7a5 5 0 000 10h4v-1.9H7A3.1 3.1 0 013.9 12zM8 13h8v-2H8v2zm9-6h-4v1.9h4a3.1 3.1 0 010 6.2h-4V17h4a5 5 0 000-10z',
  fb: 'M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z',
  tiktok: 'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z',
  wa: 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z',
};
const ico = (k, cls) => `<svg class="ico ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[k]}"/></svg>`;
const caret = '<svg class="caret" viewBox="0 0 10 10" aria-hidden="true"><path d="M1 3l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
const FLAG_BD = '<svg class="flag" viewBox="0 0 20 12" role="img" aria-label="Bangladesh"><rect width="20" height="12" fill="#006A4E"/><circle cx="9" cy="6" r="4" fill="#F42A41"/></svg>';
const FLAG_JP = '<svg class="flag" viewBox="0 0 20 12" role="img" aria-label="Japan"><rect width="20" height="12" fill="#fff"/><circle cx="10" cy="6" r="3.6" fill="#BC002D"/></svg>';
const FLAG_CN = '<svg class="flag" viewBox="0 0 30 20" role="img" aria-label="China"><rect width="30" height="20" fill="#DE2910"/><polygon points="5,2.5 5.9,5.2 8.7,5.2 6.4,6.9 7.3,9.6 5,7.9 2.7,9.6 3.6,6.9 1.3,5.2 4.1,5.2" fill="#FFDE00"/></svg>';

/* ---------- hero scene (animated SVG) ---------- */
function heroScene() {
  return `<svg class="scene" viewBox="0 0 600 600" role="img" aria-label="${esc(t({ bn: 'বাংলাদেশ থেকে জাপান — ফুজি পাহাড়, লাল সূর্য ও সাকুরা', en: 'Bangladesh to Japan — Mount Fuji, the rising sun and sakura', ja: 'バングラデシュから日本へ — 富士山・日の出・桜' }))}">
<defs>
 <clipPath id="win"><circle cx="300" cy="300" r="270"/></clipPath>
 <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DDEEFF"/><stop offset=".6" stop-color="#F4F9FF"/><stop offset="1" stop-color="#FFF4F6"/></linearGradient>
 <radialGradient id="sunG" cx=".4" cy=".35"><stop offset="0" stop-color="#F0566F"/><stop offset="1" stop-color="#C8102E"/></radialGradient>
 <radialGradient id="glow"><stop offset="0" stop-color="#FF8FA3" stop-opacity=".55"/><stop offset="1" stop-color="#FF8FA3" stop-opacity="0"/></radialGradient>
 <linearGradient id="fuji" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3E6FB0"/><stop offset="1" stop-color="#1C4E8C"/></linearGradient>
 <linearGradient id="hill1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4CB386"/><stop offset="1" stop-color="#1E8A5E"/></linearGradient>
 <linearGradient id="hill2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2F9C6E"/><stop offset="1" stop-color="#006A4E"/></linearGradient>
 <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5FB6D0"/><stop offset="1" stop-color="#1C5393"/></linearGradient>
 <pattern id="seig" width="40" height="20" patternUnits="userSpaceOnUse"><g fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.4"><path d="M0 20a20 20 0 0140 0"/><path d="M6 20a14 14 0 0128 0"/><path d="M12 20a8 8 0 0116 0"/><path d="M-20 10a20 20 0 0140 0"/><path d="M20 10a20 20 0 0140 0"/></g></pattern>
</defs>
<circle cx="300" cy="300" r="286" fill="#fff"/>
<circle cx="300" cy="300" r="286" fill="none" stroke="#E5EAF1" stroke-width="2"/>
<g clip-path="url(#win)">
 <rect width="600" height="600" fill="url(#sky)"/>
 <circle class="sunglow" cx="300" cy="215" r="150" fill="url(#glow)"/>
 <circle class="sun" cx="300" cy="215" r="84" fill="url(#sunG)"/>
 <g fill="#fff" opacity=".95">
  <g class="cloud"><ellipse cx="80" cy="140" rx="46" ry="15"/><ellipse cx="108" cy="130" rx="30" ry="16"/><ellipse cx="60" cy="134" rx="22" ry="12"/></g>
  <g class="cloud c2"><ellipse cx="40" cy="250" rx="54" ry="13"/><ellipse cx="66" cy="241" rx="28" ry="14"/></g>
  <g class="cloud c3" opacity=".8"><ellipse cx="0" cy="95" rx="38" ry="11"/><ellipse cx="20" cy="88" rx="22" ry="11"/></g>
 </g>
 <path d="M10 470 L248 252 Q300 222 352 252 L590 470 Z" fill="url(#fuji)"/>
 <path d="M248 252 Q300 222 352 252 L392 290 L366 282 L346 300 L322 278 L300 302 L278 279 L254 300 L234 283 L208 290 Z" fill="#fff"/>
 <path d="M300 230 L300 470" stroke="#fff" stroke-opacity=".07" stroke-width="60"/>
 <path d="M-10 470 Q120 400 240 450 T610 430 L610 600 L-10 600 Z" fill="url(#hill1)"/>
 <g fill="#C8102E">
  <rect x="96" y="380" width="8" height="72"/><rect x="146" y="380" width="8" height="72"/>
  <path d="M80 372 Q125 362 170 372 L172 380 L78 380 Z"/><rect x="88" y="390" width="74" height="6"/>
 </g>
 <path d="M-10 505 Q160 455 330 500 T610 480 L610 600 L-10 600 Z" fill="url(#hill2)"/>
 <g transform="translate(430 370)">
  <rect x="17" y="0" width="16" height="6" fill="#7A2E1F"/>
  <path d="M0 10 L50 10 L44 20 L6 20 Z" fill="#9C3A26"/><rect x="10" y="20" width="30" height="16" fill="#C8102E"/>
  <path d="M-4 36 L54 36 L46 46 L4 46 Z" fill="#9C3A26"/><rect x="8" y="46" width="34" height="18" fill="#C8102E"/>
  <path d="M-8 64 L58 64 L50 74 L0 74 Z" fill="#9C3A26"/><rect x="6" y="74" width="38" height="30" fill="#C8102E"/>
  <rect x="20" y="84" width="10" height="20" fill="#7A2E1F"/>
 </g>
 <rect y="520" width="600" height="80" fill="url(#sea)"/>
 <rect y="520" width="600" height="80" fill="url(#seig)"/>
 <path class="wave" d="M-40 528 Q-10 516 20 528 T80 528 T140 528 T200 528 T260 528 T320 528 T380 528 T440 528 T500 528 T560 528 T620 528 T680 528" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="3"/>
 <path class="wave w2" d="M-40 548 Q-10 538 20 548 T80 548 T140 548 T200 548 T260 548 T320 548 T380 548 T440 548 T500 548 T560 548 T620 548 T680 548" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="2"/>
 <g class="branch">
  <path d="M600 40 Q520 70 470 60 Q430 54 400 80" fill="none" stroke="#6B4423" stroke-width="6" stroke-linecap="round"/>
  <path d="M520 62 Q500 96 470 110" fill="none" stroke="#6B4423" stroke-width="4" stroke-linecap="round"/>
  ${[[470, 60], [440, 66], [405, 80], [500, 96], [472, 110], [530, 58], [560, 50], [455, 88]].map(([x, y], i) =>
    `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map(r => `<ellipse rx="5.5" ry="8" cy="-7" transform="rotate(${r + i * 9})" fill="${i % 2 ? '#F9C7D3' : '#F7B3C4'}"/>`).join('')}<circle r="3" fill="#E36F8E"/></g>`).join('')}
 </g>
</g>
<path id="route" class="plane-path" d="M70 430 C 120 120, 420 40, 530 150" fill="none" stroke="#C8102E" stroke-opacity=".55" stroke-width="2.5"/>
<g>
 <circle cx="70" cy="430" r="26" fill="#fff" stroke="#E5EAF1" stroke-width="2"/><circle cx="70" cy="430" r="20" fill="#006A4E"/><circle cx="66" cy="430" r="9" fill="#F42A41"/>
 <circle cx="530" cy="150" r="26" fill="#fff" stroke="#E5EAF1" stroke-width="2"/><circle cx="530" cy="150" r="20" fill="#fff" stroke="#eee"/><circle cx="530" cy="150" r="8.5" fill="#BC002D"/>
</g>
<g>
 <g transform="rotate(90) scale(1.5) translate(-12 -12)"><path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" fill="#0F2F5E" stroke="#fff" stroke-width=".8"/></g>
 <animateMotion dur="7s" repeatCount="indefinite" rotate="auto" keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines=".45 0 .55 1"><mpath href="#route"/></animateMotion>
</g>
</svg>`;
}
const fujiSmall = `<svg class="fuji" viewBox="0 0 400 160" aria-hidden="true"><path d="M0 160 L160 30 Q200 10 240 30 L400 160 Z" fill="#fff"/></svg>`;

/* ---------- layout ---------- */
const PAGES = {
  '': { title: UI.home }, about: { title: UI.about, jp: '私たち' }, courses: { title: UI.courses, jp: '日本語' },
  'study-in-japan': { title: UI.study, jp: '留学' }, admission: { title: UI.admission, jp: '入学' },
  contact: { title: UI.contact, jp: '連絡' }, 'thank-you': { title: { bn: 'ধন্যবাদ', en: 'Thank you', ja: 'ありがとう' } },
  credits: { title: UI.photoCredits },
};
function navHTML(page) {
  const item = (pg, label, sub) => {
    const active = page === pg ? ' class="active"' : '';
    if (!sub) return `<li><a href="${U(pg)}"${active}>${esc(label)}</a></li>`;
    return `<li class="has-dd"><a href="${U(pg)}"${active} aria-haspopup="true">${esc(label)} ${caret}</a><ul class="dropdown">${sub.map(([e, l, h, pg2]) => `<li><a href="${U(pg2 == null ? pg : pg2, h)}"><span class="e">${e}</span>${esc(l)}</a></li>`).join('')}</ul></li>`;
  };
  return `<nav class="nav" id="nav" aria-label="Main"><ul>
  ${item('', u('home'))}
  ${item('about', u('about'), [['🏫', u('intro'), 'intro'], ['👤', u('chairmanMsg'), 'chairman'], ['🇯🇵', u('ceoMsg'), 'ceo'], ['🎯', u('mission'), 'mission'], ['⭐', u('why'), 'why', '']])}
  ${item('courses', u('courses'), COURSES.list.map(c => ['📘', t(c.name), c.id]).concat([['🎓', u('batches'), 'batches']]))}
  ${item('study-in-japan', u('study'), [['🇯🇵', u('studyJp'), 'japan'], ['🧭', u('process'), 'process'], ['📄', u('docs'), 'docs'], ['💼', u('job'), 'job'], ['🇨🇳', u('china'), 'china']])}
  ${item('admission', u('admission'), [['📝', u('apply'), 'apply'], ['❓', u('faq'), 'faq']])}
  ${item('contact', u('contact'), [['📍', u('mapNav'), 'map'], ['📞', u('phoneNav'), 'phones']].concat(BR.length ? [['🏢', u('branchesNav'), 'branches']] : []))}
  </ul></nav>`;
}
function head(page, title, desc) {
  const langs = LANGS.map(l => `<link rel="alternate" hreflang="${l}" href="${ABS(page, l)}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${ABS(page, 'bn')}">`;
  const org = {
    '@context': 'https://schema.org', '@type': ['EducationalOrganization', 'LocalBusiness'], name: S.site_name,
    alternateName: 'ZTG', url: SITE + '/', logo: SITE + '/img/logo.png', image: SITE + '/img/og-image.jpg',
    description: t(S.short_desc), email: S.email, telephone: S.phone_main, slogan: t(S.tagline),
    foundingDate: '2026-08-01',
    address: { '@type': 'PostalAddress', streetAddress: 'Puran Bus Stand, Madaripur Sadar', addressLocality: 'Madaripur', postalCode: '7900', addressCountry: 'BD' },
    geo: { '@type': 'GeoCoordinates', latitude: +S.map_lat, longitude: +S.map_lng }, hasMap: S.map_link,
    openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'], opens: '09:00', closes: '17:00' }],
    founder: [{ '@type': 'Person', name: 'Siraj Munshi', jobTitle: 'Chairman' }, { '@type': 'Person', name: 'Suman Munshi', jobTitle: 'CEO' }],
    sameAs: [S.facebook, S.tiktok].filter(Boolean),
    contactPoint: [{ '@type': 'ContactPoint', telephone: S.phone_main, contactType: 'customer service', areaServed: 'BD', availableLanguage: ['Bengali', 'English', 'Japanese'] }, { '@type': 'ContactPoint', telephone: S.phone_japan, contactType: 'customer service', areaServed: 'JP' }],
  };
  return `<!DOCTYPE html>
<html lang="${L}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${ABS(page, L)}">
${langs}
<meta name="theme-color" content="#0F2F5E">
${S.google_verification ? `<meta name="google-site-verification" content="${esc(S.google_verification)}">` : ''}
<meta property="og:type" content="website"><meta property="og:site_name" content="${esc(S.site_name)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${ABS(page, L)}"><meta property="og:image" content="${SITE}/img/og-image.jpg">
<meta property="og:locale" content="${{ bn: 'bn_BD', en: 'en_US', ja: 'ja_JP' }[L]}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="${A('img/favicon.png')}"><link rel="apple-touch-icon" href="${A('img/apple-touch-icon.png')}">
<link rel="manifest" href="${A('site.webmanifest')}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Noto+Sans+JP:wght@400;500;700&family=Noto+Serif+JP:wght@600;700&family=Poppins:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${A('css/style.css')}">
<script type="application/ld+json">${JSON.stringify(org)}</script>
<script>document.documentElement.classList.add('js')</script>
</head>
<body>
<a class="skip" href="#main">${esc(t({ bn: 'মূল লেখায় যান', en: 'Skip to content', ja: '本文へ' }))}</a>
<canvas id="sakura" aria-hidden="true"></canvas>`;
}
function ticker() {
  if (!NOTICE.enabled || !NOTICE.items || !NOTICE.items.length) return '';
  const items = NOTICE.items.map(i => `<span class="ticker__item">${esc(t(i))}</span>`).join('');
  return `<div class="ticker" role="marquee" aria-label="${esc(t(NOTICE.label))}"><div class="ticker__label"><span class="dot"></span>📢 ${esc(t(NOTICE.label))}</div><div class="ticker__track"><div class="ticker__move">${items}${items}</div></div></div>`;
}
function header(page) {
  const langLinks = LANGS.map(l => `<a href="${U(page, '', l)}" lang="${l}" class="${l === L ? 'on' : ''}" hreflang="${l}">${{ bn: 'বাং', en: 'EN', ja: '日本' }[l]}</a>`).join('');
  return `${ticker()}
<div class="topbar"><div class="container">
 <div class="topbar__left">
  <a href="${tel(S.phone_main)}">${ico('phone')} ${esc(S.phone_main_display)}</a>
  <a href="mailto:${esc(S.email)}" class="hide-sm">${ico('mail')} ${esc(S.email)}</a>
  <span class="hide-sm">${ico('clock')} ${esc(t(S.hours))}</span>
 </div>
 <div class="topbar__right"><span class="hide-sm">🇯🇵 ${esc(S.phone_japan_display)}</span>
  <div class="topbar__social">
   <a href="${esc(S.facebook)}" target="_blank" rel="noopener" aria-label="Facebook">${ico('fb')}</a>
   <a href="${esc(S.tiktok)}" target="_blank" rel="noopener" aria-label="TikTok">${ico('tiktok')}</a>
   <a href="${wa(S.phone_main, t(S.whatsapp_text))}" target="_blank" rel="noopener" aria-label="WhatsApp">${ico('wa')}</a>
  </div></div>
</div></div>
<header class="header"><div class="container header__in">
 <a class="brand" href="${U('')}" aria-label="Zero To Gain Education — ${esc(u('home'))}">
  <img src="${A('img/logo.png')}" alt="Zero To Gain Education logo" width="54" height="54">
  <span class="brand__name">Zero To Gain<br>Education<small>${esc(t(S.tagline))}</small></span>
  <span class="flags">${FLAG_BD}${FLAG_JP}</span>
 </a>
 ${navHTML(page)}
 <div class="lang" aria-label="Language">${langLinks}</div>
 <a class="btn btn--red" href="${U('admission', 'apply')}">${esc(u('applyNow'))}</a>
 <button class="burger" aria-label="Menu" aria-controls="nav" aria-expanded="false"><span></span></button>
</div></header>
<div class="menu-shade"></div>`;
}
function footer() {
  return `<footer class="footer"><div class="wm" aria-hidden="true">日本</div><div class="container"><div class="fgrid4">
 <div>
  <div class="fbrand"><img src="${A('img/logo.png')}" alt="" width="60" height="60"><div><b>Zero To Gain Education</b><small>${esc(t(S.tagline))}</small></div></div>
  <p style="font-size:15px">${esc(t(S.short_desc))}</p>
  <div class="badge-lic">✅<div><b>${esc(t(S.licence_badge))}</b>${esc(t(S.licence_sub))}</div></div>
  <div class="fsocial">
   <a href="${esc(S.facebook)}" target="_blank" rel="noopener" aria-label="Facebook">${ico('fb')}</a>
   <a href="${esc(S.tiktok)}" target="_blank" rel="noopener" aria-label="TikTok">${ico('tiktok')}</a>
   <a href="${wa(S.phone_main, t(S.whatsapp_text))}" target="_blank" rel="noopener" aria-label="WhatsApp">${ico('wa')}</a>
   <a href="${esc(S.tinyurl)}" target="_blank" rel="noopener" aria-label="Link">${ico('link')}</a>
  </div>${S.google_review_link ? `<p style="margin-top:14px"><a class="btn btn--red btn--sm" href="${esc(S.google_review_link)}" target="_blank" rel="noopener">⭐ ${esc(u('writeReview'))}</a></p>` : ''}
 </div>
 <div><h4>${esc(u('quick'))}</h4><ul>
  <li><a href="${U('about')}">${esc(u('about'))}</a></li><li><a href="${U('courses')}">${esc(u('courses'))}</a></li>
  <li><a href="${U('study-in-japan')}">${esc(u('study'))}</a></li><li><a href="${U('admission', 'apply')}">${esc(u('apply'))}</a></li>
  <li><a href="${U('admission', 'faq')}">${esc(u('faq'))}</a></li><li><a href="${U('contact')}">${esc(u('contact'))}</a></li>
 </ul></div>
 <div><h4>${esc(u('courses'))}</h4><ul>${COURSES.list.map(c => `<li><a href="${U('courses', c.id)}">${esc(t(c.name))}</a></li>`).join('')}<li><a href="${U('study-in-japan', 'japan')}">${esc(u('studyJp'))}</a></li><li><a href="${U('study-in-japan', 'china')}">${esc(u('china'))}</a></li></ul></div>
 <div><h4>${esc(u('contact'))}</h4><ul>
  <li>📍 ${esc(t(S.address))}</li>
  <li>📞 <a href="${tel(S.phone_main)}">${esc(S.phone_main_display)}</a></li>
  <li>🇯🇵 <a href="${tel(S.phone_japan)}">${esc(S.phone_japan_display)}</a></li>
  <li>✉️ <a href="mailto:${esc(S.email)}">${esc(S.email)}</a></li>
  <li>🕘 ${esc(t(S.hours))}</li>${BR.length > 1 ? `
  <li>🏢 <a href="${U('contact', 'branches')}">${esc(u('branchesNav'))}</a>${L === 'ja' ? '：' : ': '}${BR.map(b => esc(t(b.name).replace(/\s*[(（].*?[)）]\s*/g, ''))).join(' · ')}</li>` : ''}
 </ul></div>
</div>
<div class="fbottom"><span>© ${new Date().getFullYear()} Zero To Gain Education. ${esc(u('rights'))}. · ${esc(t(S.founded))}</span><span><a href="${U('credits')}">${esc(u('photoCredits'))}</a></span></div>
</div></footer>
<div class="wa-tip">${esc(u('waTip'))}</div>
<div class="fab">
 <a class="top" href="#" aria-label="Top">${ico('up')}</a>
 <a class="call" href="${tel(S.phone_main)}" aria-label="${esc(u('callNow'))}">${ico('phone')}</a>
 ${MSG ? `<a class="msg" href="${esc(MSG)}" target="_blank" rel="noopener" aria-label="Messenger"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C6.36 2 2 6.13 2 11.7c0 2.91 1.19 5.44 3.14 7.17.16.14.26.35.27.57l.05 1.78a.8.8 0 0 0 1.12.71l1.98-.87c.17-.08.36-.09.54-.04.91.25 1.87.38 2.9.38 5.64 0 10-4.13 10-9.7S17.64 2 12 2zm6 7.46-2.94 4.66a1.5 1.5 0 0 1-2.17.4l-2.34-1.75a.6.6 0 0 0-.72 0l-3.16 2.4c-.42.32-.97-.18-.69-.63l2.94-4.66a1.5 1.5 0 0 1 2.17-.4l2.34 1.75a.6.6 0 0 0 .72 0l3.16-2.4c.42-.32.97.18.69.63z"/></svg></a>` : ''}
 <a class="wa" href="${wa(S.phone_main, t(S.whatsapp_text))}" target="_blank" rel="noopener" aria-label="WhatsApp">${ico('wa')}</a>
</div>
<script src="${A('js/main.js')}" defer></script>
</body></html>`;
}
function pageHero(page, title, text, crumb) {
  return `<section class="phero"><div class="sunmini"></div><div class="kana-bg" aria-hidden="true"></div><div class="bigjp" aria-hidden="true">${esc((PAGES[page] || {}).jp || '')}</div><div class="container">
  <div class="crumbs"><a href="${U('')}">${esc(u('home'))}</a> <span>›</span> <span>${esc(crumb || title)}</span></div>
  <h1>${esc(title)}</h1>${text ? `<p>${esc(text)}</p>` : ''}</div></section>`;
}
const secHead = (eyebrowJp, title, text) => `<div class="sec-head reveal"><span class="eyebrow"><span class="jp">${eyebrowJp}</span></span><h2>${esc(title)}</h2>${text ? `<p>${esc(text)}</p>` : ''}</div>`;
const contactBtns = (num, cls) => `<a class="btn btn--navy btn--sm" href="${tel(num)}">${ico('phone')} ${esc(u('callNow'))}</a><a class="btn btn--green btn--sm" href="${wa(num, t(S.whatsapp_text))}" target="_blank" rel="noopener">${ico('wa')} WhatsApp</a>`;

/* ---------- shared blocks ---------- */
const courseCards = () => `<div class="courses">${COURSES.list.map((c, i) => `
 <article class="course course--${esc(c.color)} reveal" data-d="${i * 110}" id="${esc(c.id)}">
  <div class="course__top"><div class="course__code">${esc(c.code)}</div><h3>${esc(t(c.name))}</h3><span class="course__dur">⏱ ${esc(t(c.duration))}</span></div>
  <div class="course__body"><p>${esc(t(c.desc))}</p><ul class="ticks">${c.points.map(p => `<li>${esc(t(p))}</li>`).join('')}</ul>
  <a class="btn btn--ghost btn--sm" href="${U('admission', 'apply')}">${esc(u('applyNow'))} →</a></div>
 </article>`).join('')}</div>`;
const steps = () => { const kj = ['相談', '日本語', '学校', '書類', '許可', '出発']; return `<div class="steps">${STUDY.steps.map((s, i) => `<div class="step reveal" data-d="${(i % 3) * 120}" data-kanji="${kj[i] || ''}"><div class="step__n"></div><h3>${esc(t(s.title))}</h3><p>${esc(t(s.text))}</p></div>`).join('')}</div>`; };
const personLinks = (p, withFb) => [p.phone ? `<a class="btn btn--navy btn--sm" href="${tel(p.phone)}">${ico('phone')} ${esc(p.phone_display || p.phone)}</a>` : '', p.whatsapp ? `<a class="btn btn--green btn--sm" href="${wa(p.whatsapp, t(S.whatsapp_text))}" target="_blank" rel="noopener">${ico('wa')} WhatsApp</a>` : '', (withFb && p.facebook) ? `<a class="btn btn--ghost btn--sm" href="${esc(p.facebook)}" target="_blank" rel="noopener">${ico('fb')} Facebook</a>` : '', p.email ? `<a class="btn btn--ghost btn--sm" href="mailto:${esc(p.email)}">${ico('mail')} ${esc(p.email)}</a>` : ''].join('');
const leaderCards = () => [['chairman', ABOUT.chairman, 'from-left'], ['ceo', ABOUT.ceo, 'from-right']].map(([id, p, dir]) => `
 <article class="leader reveal ${dir}"><div class="leader__photo"><img src="${A(p.photo)}" alt="${esc(t(p.name))} — ${esc(t(p.role))}" loading="lazy" width="320" height="400"></div>
  <div><span class="leader__role">${esc(t(p.role))}</span><h3>${esc(t(p.name))}</h3><p>${esc(t(p.message).split(/\n\s*\n/).filter(x => !/^(আসসালামু|Assalamu|アッサラーム)/.test(x))[0].slice(0, 210))}…</p>
  <div class="leader__links"><a class="btn btn--ghost btn--sm" href="${U('about', id)}">${esc(u('readMore'))} →</a>${personLinks(p, true)}</div></div>
 </article>`).join('');
const ctaBand = () => `<section class="section" style="padding-top:20px"><div class="container"><div class="cta reveal zoom"><div class="sun"></div>${fujiSmall}
 <div><h2>${esc(t(HOME.cta_title))}</h2><p>${esc(t(HOME.cta_text))}</p></div>
 <div class="cta__btns"><a class="btn btn--red" href="${U('admission', 'apply')}">📝 ${esc(u('apply'))}</a><a class="btn btn--green" href="${wa(S.phone_main, t(S.whatsapp_text))}" target="_blank" rel="noopener">${ico('wa')} WhatsApp</a><a class="btn btn--ghost" href="${tel(S.phone_main)}">${ico('phone')} ${esc(S.phone_main_display)}</a></div>
</div></div></section>`;
const galleryPhotos = [['osaka-castle.jpg', { bn: 'ওসাকা ক্যাসেল', en: 'Osaka Castle', ja: '大阪城' }], ['japan-university.jpg', { bn: 'জাপানের বিশ্ববিদ্যালয় ক্যাম্পাস', en: 'University campus, Japan', ja: '日本の大学キャンパス' }], ['kobe-port.jpg', { bn: 'কোবে পোর্ট টাওয়ার', en: 'Kobe Port Tower', ja: '神戸ポートタワー' }], ['meiji-jingu.jpg', { bn: 'মেইজি জিংগু, টোকিও', en: 'Meiji Jingu, Tokyo', ja: '明治神宮' }], ['osaka-garden.jpg', { bn: 'ওসাকা ক্যাসেল গার্ডেন', en: 'Osaka Castle garden', ja: '大阪城の庭園' }], ['yokohama.jpg', { bn: 'মিনাতো মিরাই, ইয়োকোহামা', en: 'Minato Mirai, Yokohama', ja: 'みなとみらい' }], ['ritsumeikan.jpg', { bn: 'রিৎসুমেইকান বিশ্ববিদ্যালয়, কিয়োটো', en: 'Ritsumeikan University, Kyoto', ja: '立命館大学' }], ['kansai-airport.jpg', { bn: 'কানসাই এয়ারপোর্ট, ওসাকা', en: 'Kansai Airport, Osaka', ja: '関西国際空港' }], ['osaka-city.jpg', { bn: 'ওসাকা শহর', en: 'Osaka city', ja: '大阪の街' }]];
const gallery = () => { const all = (HOME.gallery || []).filter(g => g && g.image).map(g => [g.image, g.caption || {}]).concat(galleryPhotos.map(([f, c]) => ['img/photos/' + f, c])); const figs = all.map(([f, c]) => `<figure><img src="${A(f)}" alt="${esc(t(c))}" width="320" height="220" decoding="async"><figcaption>${esc(t(c))}</figcaption></figure>`).join(''); return `<div class="gallery reveal"><div class="gallery__row">${figs}${figs.replace(/alt="[^"]*"/g, 'alt="" aria-hidden="true"')}</div></div>`; };
const VIDEOS = [['ztg-hello-japan', { bn: 'ようこそ — জাপানে স্বাগতম', en: 'ようこそ — Welcome to Japan', ja: 'ようこそ日本へ' }], ['ztg-learn-kana', { bn: 'あいうえお — জাপানি অক্ষর শেখা', en: 'あいうえお — Learn the Japanese letters', ja: 'あいうえお — ひらがなを学ぼう' }]].filter(([f]) => fs.existsSync(path.join(STATIC, 'video', f + '.mp4')));
const videoBlock = () => VIDEOS.length ? `<section class="section"><div class="container">${secHead('動画', t(HOME.video_title))}<div class="videos">${VIDEOS.map(([f, c], i) => `<figure class="video reveal" data-d="${i * 150}"><video data-autoplay muted loop playsinline preload="none" poster="${A('video/' + f + '.jpg')}"><source src="${A('video/' + f + '.mp4')}" type="video/mp4"></video><figcaption><span class="jp">▶</span>${esc(t(c))}</figcaption></figure>`).join('')}</div></div></section>` : '';

/* ---------- pages ---------- */
function pHome() {
  const title = t(HOME.hero_title).split('\n');
  return `<main id="main">
<section class="hero"><div class="kana-bg" aria-hidden="true"></div><div class="container hero__grid">
 <div>
  <span class="kicker"><span class="flags">${FLAG_BD}${FLAG_JP}</span>${esc(t(HOME.hero_kicker))}</span>
  <h1><span class="line"><span>${esc(title[0] || '')}</span></span><span class="line"><span class="hl">${esc(title[1] || '')}</span></span></h1>
  <p class="hero__text">${esc(t(HOME.hero_text))}</p>
  <div class="hero__cta"><a class="btn btn--red" href="${U('admission', 'apply')}">📝 ${esc(u('applyNow'))}</a><a class="btn btn--ghost" href="${U('courses')}">📘 ${esc(u('ourCourses'))}</a><a class="btn btn--green" href="${wa(S.phone_main, t(S.whatsapp_text))}" target="_blank" rel="noopener">${ico('wa')} WhatsApp</a></div>
  <div class="hero__trust"><span class="chip">✅ <span>${esc(t(S.licence_badge))}</span></span><span class="chip">🇯🇵 <span>${esc(t({ bn: 'জাপানে CEO', en: 'CEO in Japan', ja: '日本在住CEO' }))}</span></span><span class="chip">🎓 <span>${esc(t({ bn: 'সার্টিফিকেট', en: 'Certificate', ja: '修了証' }))}</span></span></div>
  <div class="tagline">${esc(t(S.tagline))}</div>
 </div>
 <div class="hero__art">${heroScene()}
  <div class="art-card a1"><span class="big">夢</span><div>${esc(t({ bn: 'স্বপ্ন', en: 'Dream', ja: 'ゆめ' }))}<small>yume</small></div></div>
  <div class="art-card a2"><span class="big">学</span><div>${esc(t({ bn: 'শিক্ষা', en: 'Learning', ja: 'まなび' }))}<small>manabi</small></div></div>
 </div>
</div>
<div class="container"><div class="features" style="margin-top:46px">${HOME.features.map((f, i) => `<div class="feature reveal" data-d="${i * 100}"><div class="em">${f.icon}</div><h3>${esc(t(f.title))}</h3><p>${esc(t(f.text))}</p></div>`).join('')}</div></div>
</section>

<section class="section"><div class="container split">
 <div class="photo-stack reveal from-left"><figure class="p1"><img src="${A('img/photos/japan-university.jpg')}" alt="${esc(t({ bn: 'জাপানের বিশ্ববিদ্যালয়', en: 'A university in Japan', ja: '日本の大学' }))}" loading="lazy"></figure><figure class="p2"><img src="${A('img/photos/japanese-homework.jpg')}" alt="${esc(t({ bn: 'জাপানি ভাষার খাতা', en: 'Japanese study notebook', ja: '日本語のノート' }))}" loading="lazy"></figure><div class="stamp"><span>夢</span></div></div>
 <div class="reveal from-right"><span class="leader__role">${esc(u('intro'))}</span><h2 style="font-size:clamp(26px,3vw,38px)">${esc(t(ABOUT.intro_title))}</h2><div class="lead">${paras(t(ABOUT.intro).split(/\n\s*\n/)[0])}</div>
  <p style="color:var(--muted)">${esc(t(ABOUT.mission))}</p>
  <div style="display:flex;gap:12px;flex-wrap:wrap"><a class="btn btn--navy" href="${U('about')}">${esc(u('readMore'))} →</a><a class="btn btn--ghost" href="${U('study-in-japan')}">🎌 ${esc(u('study'))}</a></div></div>
</div></section>

<section class="section section--soft"><div class="seigaiha"></div><div class="container" style="position:relative">${secHead('日本語コース', u('ourCourses'), t(COURSES.intro))}${courseCards()}
 <p style="text-align:center;margin-top:34px"><a class="btn btn--navy" href="${U('courses')}">${esc(u('allCourses'))} →</a></p></div></section>

<section class="section section--sakura"><div class="container">${secHead('今日の日本語', t(HOME.words_title))}
 <div class="words">${HOME.words.map((w, i) => `<div class="word reveal" data-d="${(i % 4) * 90}" tabindex="0" role="button" aria-label="${esc(w.jp + ' — ' + t(w.mean))}"><div class="word__in"><div class="word__f"><span class="jp">${esc(w.jp)}</span><span class="ro">${esc(w.ro)}</span></div><div class="word__b">${esc(t(w.mean))}<small>${esc(w.ro)}</small></div></div></div>`).join('')}</div>
 <p class="hint">👆 ${esc(u('tapFlip'))}</p></div></section>

<section class="section"><div class="container">${secHead('留学の流れ', u('journey'), t(STUDY.intro))}${steps()}
 <p style="text-align:center;margin-top:34px"><a class="btn btn--red" href="${U('study-in-japan')}">🎌 ${esc(u('study'))} →</a></p></div></section>

<section class="section section--soft"><div class="container">${secHead('選ばれる理由', t(HOME.why_title))}<div class="why">${HOME.why.map((w, i) => `<div class="why__item reveal" data-d="${i * 100}"><div class="em">${w.icon}</div><h3>${esc(t(w.title))}</h3><p>${esc(t(w.text))}</p></div>`).join('')}</div></div></section>

<section class="section"><div class="container">${secHead('経営陣', u('leaders'))}<div class="leaders">${leaderCards()}</div></div></section>

${videoBlock()}

<section class="section section--green" style="padding-bottom:70px"><div class="container">${secHead('日本', u('galleryTitle'))}</div>${gallery()}
 <div class="container" style="margin-top:40px"><div class="china reveal">${FLAG_CN}<div><b>${esc(u('china'))}:</b> ${esc(t(STUDY.china_text))} <a href="${U('study-in-japan', 'china')}" style="font-weight:700;white-space:nowrap">${esc(u('details'))} →</a></div></div></div></section>

${ctaBand()}
${contactSection()}
</main>`;
}
function contactSection(full) {
  return `<section class="section${full ? '' : ' section--soft'}" id="phones"><div class="container">${full ? '' : secHead('お問い合わせ', u('contact'))}
 <div class="contact-grid">
  <div class="contact-cards">
   <div class="ccard reveal"><div class="em">📞</div><div><h4>${esc(t(S.phone_main_label))}</h4><div class="v">${esc(S.phone_main_display)}</div><div class="acts">${contactBtns(S.phone_main)}</div></div></div>
   <div class="ccard reveal" data-d="80"><div class="em">🇯🇵</div><div><h4>${esc(t(S.phone_japan_label))}</h4><div class="v">${esc(S.phone_japan_display)}</div><div class="acts">${contactBtns(S.phone_japan)}</div></div></div>
   <div class="ccard reveal" data-d="160"><div class="em">✉️</div><div><h4>${esc(u('email'))}</h4><div class="v"><a href="mailto:${esc(S.email)}">${esc(S.email)}</a></div></div></div>
   <div class="ccard reveal" data-d="240"><div class="em">📍</div><div><h4>${esc(u('address'))}</h4><div class="v bn">${esc(t(S.address))}</div></div></div>
   <div class="ccard reveal" data-d="320"><div class="em">🕘</div><div><h4>${esc(u('hours'))}</h4><div class="v bn">${esc(t(S.hours))}</div></div></div>
   ${(S.google_review_link || MSG) ? `<div class="ccard reveal" data-d="400"><div class="em">⭐</div><div><h4>${esc(t({ bn: 'রিভিউ ও মেসেজ', en: 'Reviews & messages', ja: '口コミ・メッセージ' }))}</h4><div class="acts">${S.google_review_link ? `<a class="btn btn--red btn--sm" href="${esc(S.google_review_link)}" target="_blank" rel="noopener">⭐ ${esc(u('writeReview'))}</a>` : ''}${MSG ? `<a class="btn btn--ghost btn--sm" href="${esc(MSG)}" target="_blank" rel="noopener">💬 Messenger</a>` : ''}</div></div></div>` : ''}
  </div>
  <div class="map reveal from-right" id="map"><iframe title="${esc(u('mapNav'))}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=${esc(S.map_lat)},${esc(S.map_lng)}&amp;z=17&amp;hl=${L}&amp;output=embed"></iframe>
   <a class="btn btn--red btn--sm pinbtn" href="${esc(S.map_link)}" target="_blank" rel="noopener">${ico('pin')} ${esc(u('directions'))}</a></div>
 </div></div></section>`;
}
function pAbout() {
  const msg = (id, p, bg) => `<section class="section ${bg || ''}" id="${id}"><div class="container">${secHead(id === 'ceo' ? 'メッセージ' : 'ご挨拶', id === 'ceo' ? u('ceoMsg') : u('chairmanMsg'))}
  <div class="message"><div class="message__photo reveal from-left"><div class="frame"><img src="${A(p.photo)}" alt="${esc(t(p.name))}" width="640" height="800" loading="lazy"></div><div class="cap"><b>${esc(t(p.name))}</b><span>${esc(t(p.role))}</span></div>
   <div class="person-links">${personLinks(p, true)}</div></div>
  <div class="message__body reveal from-right">${paras(t(p.message))}<div class="signature">— ${esc(t(p.name))}<br><small style="font-size:14px;color:var(--red)">${esc(t(p.role))}, Zero To Gain Education</small></div></div></div></div></section>`;
  return `<main id="main">${pageHero('about', u('about'), t(S.short_desc))}
<section class="section" id="intro"><div class="container split">
 <div class="reveal from-left"><span class="leader__role">${esc(u('intro'))}</span><h2 style="font-size:clamp(26px,3vw,38px)">${esc(t(ABOUT.intro_title))}</h2><div class="lead">${paras(t(ABOUT.intro))}</div>
  <div class="hero__trust" style="opacity:1;animation:none"><span class="chip">✅ ${esc(t(S.licence_badge))} <small>(${esc(t(S.licence_sub))})</small></span><span class="chip">📅 ${esc(t(S.founded))}</span></div></div>
 <div class="photo-stack reveal from-right"><figure class="p1"><img src="${A('img/photos/meiji-jingu.jpg')}" alt="" loading="lazy"></figure><figure class="p2"><img src="${A('img/photos/kobe-port.jpg')}" alt="" loading="lazy"></figure><div class="stamp"><span>志</span></div></div>
</div></section>
${msg('chairman', ABOUT.chairman, 'section--soft')}
${msg('ceo', ABOUT.ceo)}
${ABOUT.governance ? `<section class="section section--soft" style="padding:60px 0"><div class="container" style="max-width:980px"><div class="panel reveal"><span class="leader__role">🏛️ ${esc(t(ABOUT.governance_title))}</span><p class="lead" style="margin:8px 0 0">${esc(t(ABOUT.governance))}</p></div></div></section>` : ''}
<section class="section section--sakura" id="mission"><div class="container">${secHead('使命', t(ABOUT.mission_title))}
 <p class="mission-quote reveal">“${esc(t(ABOUT.mission))}”</p>
 <div class="goals">${ABOUT.goals.map((g, i) => `<div class="goal reveal" data-d="${(i % 3) * 110}"><div class="em">${g.icon}</div><div><h3>${esc(t(g.title))}</h3><p>${esc(t(g.text))}</p></div></div>`).join('')}</div></div></section>
<section class="section"><div class="container">${secHead('講師', t(ABOUT.instructor_title))}<div class="why" style="grid-template-columns:1fr;max-width:620px;margin:0 auto"><div class="why__item reveal"><div class="em">🧑‍🏫</div><h3>${esc(t(ABOUT.instructor_title))}</h3><p>${esc(t(ABOUT.instructor_text))}</p></div></div></div></section>
<section class="section section--soft" id="why"><div class="container">${secHead('選ばれる理由', t(HOME.why_title))}<div class="why">${HOME.why.map((w, i) => `<div class="why__item reveal" data-d="${i * 100}"><div class="em">${w.icon}</div><h3>${esc(t(w.title))}</h3><p>${esc(t(w.text))}</p></div>`).join('')}</div></div></section>
${ctaBand()}</main>`;
}
function pCourses() {
  return `<main id="main">${pageHero('courses', u('courses'), t(COURSES.intro))}
<section class="section"><div class="container">${courseCards()}</div></section>
<section class="section section--soft" id="batches"><div class="container">${secHead('クラス', u('batchTitle'), t(COURSES.batch_note))}
 <div class="batches">${COURSES.batches.map((b, i) => `<div class="batch reveal" data-d="${i * 120}"><div class="em">${b.icon}</div><h3>${esc(t(b.name))}</h3><p style="color:var(--muted);margin:6px 0 0;font-size:15px">${esc(u('contactDetails'))}</p></div>`).join('')}</div>
 <div class="cert reveal" style="margin-top:28px"><div class="em">🎓</div><div><h3 style="margin-bottom:4px">${esc(u('certTitle'))}</h3><p style="margin:0;color:var(--muted)">${esc(t(COURSES.certificate))}</p></div></div>
</div></section>
<section class="section section--sakura"><div class="container">${secHead('今日の日本語', t(HOME.words_title))}<div class="words">${HOME.words.map((w, i) => `<div class="word reveal" data-d="${(i % 4) * 90}" tabindex="0" role="button"><div class="word__in"><div class="word__f"><span class="jp">${esc(w.jp)}</span><span class="ro">${esc(w.ro)}</span></div><div class="word__b">${esc(t(w.mean))}<small>${esc(w.ro)}</small></div></div></div>`).join('')}</div><p class="hint">👆 ${esc(u('tapFlip'))}</p></div></section>
${videoBlock()}
${ctaBand()}</main>`;
}
function pStudy() {
  const CH = STUDY.china || {};
  return `<main id="main">${pageHero('study-in-japan', u('study'), t({ bn: 'জাপান (প্রধান) ও চায়নায় উচ্চশিক্ষা — নিচে দেশ বেছে নিন।', en: 'Higher education in Japan (our main focus) and China — choose a country below.', ja: '日本（メイン）と中国への留学 — 下から国を選んでください。' }))}
<div class="ctabs-wrap"><div class="container"><div class="ctabs" role="tablist">
 <a class="ctab on" href="#japan" data-tab="japan" role="tab" aria-selected="true">${FLAG_JP}<span>${esc(u('tabJapan'))}<small>${esc(u('mainFocus'))}</small></span></a>
 <a class="ctab" href="#china" data-tab="china" role="tab" aria-selected="false">${FLAG_CN}<span>${esc(u('tabChina'))}<small>${esc(t({ bn: 'স্কলারশিপ সহায়তা', en: 'Scholarship support', ja: '奨学金サポート' }))}</small></span></a>
</div></div></div>
<div class="tabpanel on" id="japan" data-panel="japan" role="tabpanel">
<section class="section" id="visa"><div class="container split">
 <div class="reveal from-left"><span class="leader__role">🎌 ${esc(u('studentVisaOnly'))}</span><h2 style="font-size:clamp(26px,3vw,38px)">${esc(u('visa'))}</h2><p class="lead">${esc(t(STUDY.intro))}</p>
  <ul class="ticks">${[{ bn: 'জাপানের ল্যাঙ্গুয়েজ স্কুলে ভর্তি', en: 'Admission to Japanese language schools', ja: '日本語学校への入学' }, { bn: 'কলেজ (সেনমন গাক্কো) ও বিশ্ববিদ্যালয়ে ভর্তি', en: 'Vocational college (senmon gakko) & university admission', ja: '専門学校・大学への進学' }, { bn: 'ডকুমেন্ট প্রস্তুতি — কী লাগবে তার পরামর্শ, সংগ্রহ, সাজানো ও যাচাই', en: 'Document preparation — what you need, gathering, organising and checking', ja: '書類準備 — 必要書類の案内・収集・整理・確認' }, { bn: 'COE ও ভিসা প্রক্রিয়ায় সহায়তা', en: 'COE & visa process support', ja: 'COE・ビザ手続きのサポート' }, { bn: 'প্রি-ডিপারচার ব্রিফিং', en: 'Pre-departure briefing', ja: '渡航前オリエンテーション' }].map(x => `<li>${esc(t(x))}</li>`).join('')}</ul>
  <a class="btn btn--red" href="#study-form">📝 ${esc(u('freeCounsel'))}</a></div>
 <div class="photo-stack reveal from-right"><figure class="p1"><img src="${A('img/photos/ritsumeikan.jpg')}" alt="" loading="lazy"></figure><figure class="p2"><img src="${A('img/photos/kansai-airport.jpg')}" alt="" loading="lazy"></figure><div class="stamp"><span>留学</span></div></div>
</div></section>
<section class="section section--soft" id="process"><div class="container">${secHead('留学の流れ', u('process'))}${steps()}</div></section>
<section class="section" id="docs"><div class="container" style="max-width:960px">${secHead('必要書類', t(STUDY.docs_title))}
 <ul class="docs">${STUDY.docs.map((d, i) => `<li class="reveal" data-d="${(i % 2) * 100}">${esc(t(d))}</li>`).join('')}</ul>
 <div class="note reveal">ℹ️ <span>${esc(t(STUDY.docs_note))}</span></div></div></section>
<section class="section section--soft" id="job"><div class="container" style="max-width:980px"><div class="panel panel--job reveal"><span class="leader__role">💼 ${esc(t({ bn: 'ESD · SSW · ইন্টারন্যাশনাল জব ভিসা', en: 'ESD · SSW · International Job Visa', ja: '育成就労・特定技能・就労ビザ' }))}</span><h3>${esc(t(STUDY.job_title))}</h3><p class="lead">${esc(t(STUDY.job_text))}</p><div style="display:flex;gap:10px;flex-wrap:wrap">${contactBtns(S.phone_main)}</div></div></div></section>
</div>
<div class="tabpanel" id="china" data-panel="china" role="tabpanel">
<section class="section"><div class="container split">
 <div class="reveal from-left"><span class="leader__role">🇨🇳 ${esc(u('china'))}</span><h2 style="font-size:clamp(26px,3vw,38px)">${esc(t(STUDY.china_title))}</h2><p class="lead">${esc(t(CH.intro))}</p>
  <h3 style="margin-top:22px">${esc(t(CH.req_title))}</h3><ul class="ticks">${(CH.reqs || []).map(x => `<li>${esc(t(x))}</li>`).join('')}</ul>
  <a class="btn btn--red" href="#study-form">📝 ${esc(u('freeCounsel'))}</a></div>
 <div class="china-art reveal from-right" aria-hidden="true"><div class="cn-flag">${FLAG_CN}</div><span class="cn-big">留学</span><span class="cn-sub">中国 · China</span></div>
</div></section>
<section class="section section--soft"><div class="container"><div class="why">${(CH.programs || []).map((p, i) => `<div class="why__item reveal" data-d="${i * 100}"><div class="em">${p.icon}</div><h3>${esc(t(p.title))}</h3><p>${esc(t(p.text))}</p></div>`).join('')}</div>
 <div class="note reveal" style="margin-top:26px;max-width:980px;margin-left:auto;margin-right:auto">ℹ️ <span>${esc(t(CH.note))}</span></div></div></section>
</div>
<section class="section" id="study-form"><div class="container form-wrap">${formHTML('study')}
 <aside class="side-card reveal from-right"><h3>${esc(u('freeCounsel'))}</h3><p style="color:#dce8f8">${esc(t(HOME.cta_text))}</p>
  <div style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn btn--red btn--sm" href="${tel(S.phone_main)}">${ico('phone')} ${esc(S.phone_main_display)}</a><a class="btn btn--green btn--sm" href="${wa(S.phone_main, t(S.whatsapp_text))}" target="_blank" rel="noopener">${ico('wa')} WhatsApp</a></div>
  <div class="note" style="margin-top:22px;background:rgba(255,255,255,.08);color:#fff">💙 <span>${esc(t(STUDY.disclaimer))}</span></div></aside>
</div></section>
${ctaBand()}</main>`;
}
function formHTML(where) {
  const thank = SITE + '/' + (L !== 'bn' ? L + '/' : '') + 'thank-you/';
  const choose = t({ bn: 'বেছে নিন', en: 'Choose', ja: '選択' });
  let fields = (FORM.fields || []).map((f, k) => {
    const id = `f-${where}-${k}`, lab = esc(t(f.label)) + (f.required ? ' <span class="req">*</span>' : ''), req = f.required ? ' required' : '', nm = esc(f.name || ('Field ' + (k + 1)));
    const cls = 'field' + (f.full || f.type === 'textarea' || f.type === 'radio' ? ' full' : '');
    const opts = (f.options || []).map(o => t(o)).filter(Boolean);
    let inp;
    if (f.type === 'select') inp = `<select id="${id}" name="${nm}"${req}><option value="">${esc(choose)}</option>${opts.map(o => `<option>${esc(o)}</option>`).join('')}</select>`;
    else if (f.type === 'radio') return `<div class="${cls}"><span class="flabel">${lab}</span><div class="radios">${opts.map((o, i) => `<label><input type="radio" name="${nm}" value="${esc(o)}"${i === 0 && f.required ? ' required' : ''}> ${esc(o)}</label>`).join('')}</div></div>`;
    else if (f.type === 'textarea') inp = `<textarea id="${id}" name="${nm}"${req}></textarea>`;
    else { const ty = ['tel', 'email', 'number', 'date'].includes(f.type) ? f.type : 'text'; inp = `<input id="${id}" name="${nm}" type="${ty}"${req}${f.placeholder ? ` placeholder="${esc(f.placeholder)}"` : ''}${ty === 'tel' ? ' inputmode="tel" autocomplete="tel"' : ''}${/name/i.test(f.name) ? ' autocomplete="name"' : ''}${ty === 'email' ? ' autocomplete="email"' : ''}>`; }
    return `<div class="${cls}"><label for="${id}">${lab}</label>${inp}</div>`;
  });
  const brOpts = BR.filter(b => b.type !== 'coming');
  if (brOpts.length > 1) { const brField = `<div class="field"><label for="f-${where}-br">${esc(u('nearestBranch'))}</label><select id="f-${where}-br" name="Branch"><option value="">${esc(choose)}</option>${brOpts.map(b => `<option>${esc(t(b.name))}</option>`).join('')}</select></div>`; const mi = (FORM.fields || []).findIndex(f => f.type === 'textarea'); fields.splice(mi < 0 ? fields.length : mi, 0, brField); }
  fields = fields.join('');
  return `<form class="form admission reveal from-left" action="${esc(S.form_endpoint)}" method="POST" data-wa="${esc(String(S.phone_main).replace(/\D/g, ''))}">
  <h3>📝 ${esc(t(FORM.title))}</h3>
  <input type="hidden" name="_subject" value="New enquiry — ZTG website (${where}, ${L.toUpperCase()})">
  <input type="hidden" name="_template" value="table"><input type="hidden" name="_next" value="${esc(thank)}">
  <input type="text" name="_honey" style="display:none" tabindex="-1" autocomplete="off">
  <div class="fgrid">${fields}</div>
  <div class="form-acts"><button class="btn btn--red" type="submit" data-sending="${esc(t({ bn: 'পাঠানো হচ্ছে...', en: 'Sending...', ja: '送信中...' }))}">${esc(t(FORM.send_email))}</button><button class="btn btn--green wa-send" type="button">${ico('wa')} ${esc(t(FORM.send_whatsapp))}</button>${MSG ? `<a class="btn btn--ghost" href="${esc(MSG)}" target="_blank" rel="noopener">💬 ${esc(u('messenger'))}</a>` : ''}</div>
  <small class="privacy">${esc(t(FORM.privacy))}</small>
 </form>`;
}
function pAdmission() {
  return `<main id="main">${pageHero('admission', u('admission'), t({ bn: 'নিচের ফর্মটি পূরণ করুন — আমাদের টিম খুব শীঘ্রই আপনার সাথে যোগাযোগ করবে।', en: 'Fill in the form below — our team will contact you very soon.', ja: '下のフォームにご記入ください。担当者よりご連絡いたします。' }))}
<section class="section" id="apply"><div class="container form-wrap">
 ${formHTML('admission')}
 <aside class="side-card reveal from-right"><h3>${esc(t({ bn: 'ভর্তির সহজ নিয়ম', en: 'Easy admission steps', ja: 'かんたん入学手続き' }))}</h3>
  <ol>${[{ bn: 'অনলাইনে ফর্ম পূরণ করুন অথবা অফিসে আসুন', en: 'Fill in the online form or visit our office', ja: 'フォーム送信または来校' }, { bn: 'ফ্রি কাউন্সেলিং — আপনার জন্য সঠিক কোর্স ও পরিকল্পনা', en: 'Free counselling — the right course and plan for you', ja: '無料カウンセリングで最適なコースを' }, { bn: 'ব্যাচ বেছে নিয়ে ভর্তি নিশ্চিত করুন', en: 'Choose your batch and confirm admission', ja: 'クラスを選んで入学確定' }, { bn: 'ক্লাস শুরু — জাপানের পথে প্রথম ধাপ!', en: 'Classes begin — your first step to Japan!', ja: '授業開始 — 日本への第一歩！' }].map(x => `<li>${esc(t(x))}</li>`).join('')}</ol>
  <p style="color:#dce8f8;font-size:15px">${esc(u('contactDetails'))}:</p>
  <div style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn btn--red btn--sm" href="${tel(S.phone_main)}">${ico('phone')} ${esc(S.phone_main_display)}</a><a class="btn btn--green btn--sm" href="${wa(S.phone_main, t(S.whatsapp_text))}" target="_blank" rel="noopener">${ico('wa')} WhatsApp</a></div>
 </aside>
</div></section>
<section class="section section--soft" id="faq"><div class="container">${secHead('よくある質問', u('faq'))}<div class="faq">${FAQ.items.map((f, i) => `<details class="reveal" data-d="${i * 60}"${i === 0 ? ' open' : ''}><summary>${esc(t(f.q))}</summary><p>${esc(t(f.a))}</p></details>`).join('')}</div></div></section>
</main>`;
}
function branchesSection() {
  if (!BR.length) return '';
  const mapUrl = b => b.map_link || ('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(t(b.address) || t(b.name)));
  const tag = b => b.type === 'head' ? `<span class="br-tag br-tag--head">⭐ ${esc(u('headOffice'))}</span>` : b.type === 'coming' ? `<span class="br-tag br-tag--soon">🕒 ${esc(u('comingSoon'))}</span>` : `<span class="br-tag">🏢 ${esc(u('branchTag'))}</span>`;
  const card = (b, i) => {
    const ph = b.phone || '', waN = b.whatsapp || b.phone || '';
    const acts = [ph ? `<a class="btn btn--navy btn--sm" href="${tel(ph)}">${ico('phone')} ${esc(u('callNow'))}</a>` : '', waN ? `<a class="btn btn--green btn--sm" href="${wa(waN, t(S.whatsapp_text))}" target="_blank" rel="noopener">${ico('wa')} WhatsApp</a>` : '', (b.map_link || t(b.address)) ? `<a class="btn btn--ghost btn--sm" href="${esc(mapUrl(b))}" target="_blank" rel="noopener">${ico('pin')} ${esc(u('mapBtn'))}</a>` : ''].join('');
    return `<article class="branch-card reveal" data-d="${(i % 3) * 100}">${tag(b)}<h3>${esc(t(b.name))}</h3><ul class="br-info">
${t(b.address) ? `<li><span>📍</span>${esc(t(b.address))}</li>` : ''}${b.phone_display || ph ? `<li><span>📞</span><a href="${tel(ph)}">${esc(b.phone_display || ph)}</a></li>` : ''}${b.email ? `<li><span>✉️</span><a href="mailto:${esc(b.email)}">${esc(b.email)}</a></li>` : ''}${t(b.hours) ? `<li><span>🕘</span>${esc(t(b.hours))}</li>` : ''}${t(b.manager) ? `<li><span>👤</span>${esc(u('branchManager'))}: ${esc(t(b.manager))}</li>` : ''}
</ul>${acts ? `<div class="acts">${acts}</div>` : ''}</article>`;
  };
  return `<section class="section section--soft" id="branches"><div class="container">${secHead('拠点', t(BRANCHES.title) || u('branchesNav'), t(BRANCHES.intro))}<div class="branch-grid">${BR.map(card).join('')}</div></div></section>`;
}
function pContact() { return `<main id="main">${pageHero('contact', u('contact'), t(S.address))}${contactSection(true)}${branchesSection()}${ctaBand()}</main>`; }
function pThanks() { return `<main id="main"><section class="thanks"><div class="container"><div class="em">🌸</div><h1>${esc(u('thanksT'))}</h1><p class="lead" style="max-width:640px;margin:0 auto 26px">${esc(u('thanksP'))}</p><p style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap"><a class="btn btn--navy" href="${U('')}">${esc(u('backHome'))}</a><a class="btn btn--green" href="${wa(S.phone_main, t(S.whatsapp_text))}" target="_blank" rel="noopener">${ico('wa')} WhatsApp</a></p></div></section></main>`; }
function pCredits() {
  return `<main id="main">${pageHero('credits', u('photoCredits'), t({ bn: 'এই ওয়েবসাইটে ব্যবহৃত জাপানের ছবিগুলো Creative Commons লাইসেন্সে প্রকাশিত। আলোকচিত্রীদের ধন্যবাদ।', en: 'Photos of Japan on this site are published under Creative Commons licences. Thanks to the photographers.', ja: '当サイトの日本の写真はクリエイティブ・コモンズ・ライセンスで公開されています。' }))}
<section class="section"><div class="container"><table class="credits"><thead><tr><th>${esc(t({ bn: 'ছবি', en: 'Photo', ja: '写真' }))}</th><th>${esc(t({ bn: 'আলোকচিত্রী', en: 'Author', ja: '撮影者' }))}</th><th>${esc(t({ bn: 'লাইসেন্স', en: 'Licence', ja: 'ライセンス' }))}</th></tr></thead><tbody>${CREDITS.photos.map(p => `<tr><td><a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.title)}</a></td><td>${esc(p.author)}</td><td>${esc(p.license)}</td></tr>`).join('')}</tbody></table>
<p style="margin-top:18px;color:var(--muted);font-size:14px">${esc(t({ bn: 'কিছু ছবি আকারে ছোট বা কাটছাঁট করা হয়েছে। এই সাইটের অ্যানিমেশন, ইলাস্ট্রেশন ও ভিডিও জিরো টু গেইন এডুকেশনের নিজস্ব কাজ।', en: 'Some photos were resized or cropped. Animations, illustrations and videos on this site are original works of Zero To Gain Education.', ja: '一部の写真はサイズ変更またはトリミングしています。当サイトのアニメーション、イラスト、動画はZero To Gain Educationのオリジナル作品です。' }))}</p></div></section></main>`;
}
const DESCS = {
  '': S.short_desc,
  about: { bn: 'জিরো টু গেইন এডুকেশনের পরিচিতি, চেয়ারম্যান সিরাজ মুন্সি ও CEO সুমন মুন্সির বাণী, আমাদের লক্ষ্য ও উদ্দেশ্য।', en: 'About Zero To Gain Education: messages from Chairman Siraj Munshi and CEO Suman Munshi, our mission and goals.', ja: 'Zero To Gain Educationの紹介、会長とCEOのメッセージ、私たちの使命。' },
  courses: { bn: 'জাপানি ভাষা N5 (৩–৪ মাস), N4 (৬ মাস), N3 ও স্পিকিং কোর্স — সকাল, বিকাল ও অনলাইন ব্যাচ, কোর্স শেষে সার্টিফিকেট।', en: 'Japanese N5 (3–4 months), N4 (6 months), N3 and speaking courses — morning, afternoon and online batches, certificate on completion.', ja: '日本語コース：N5（3〜4か月）・N4（6か月）・N3・会話。朝・午後・オンライン、修了証あり。' },
  'study-in-japan': { bn: 'জাপান ও চায়নায় উচ্চশিক্ষা — জাপানের ল্যাঙ্গুয়েজ স্কুল, কলেজ ও বিশ্ববিদ্যালয়ে ভর্তি, ডকুমেন্ট প্রস্তুতি, COE ও স্টুডেন্ট ভিসা; চায়নায় ডিপ্লোমা, ব্যাচেলর, মাস্টার্স ও স্কলারশিপ আবেদন সহায়তা।', en: 'Study in Japan and China — admission to Japanese language schools, colleges and universities, document preparation, COE and student visa; diploma, bachelor\'s, master\'s and scholarship applications in China.', ja: '日本・中国留学：日本語学校・専門学校・大学への入学、書類準備、COE、留学ビザ。中国のディプロマ・学士・修士・奨学金の出願サポート。' },
  admission: { bn: 'জিরো টু গেইন এডুকেশনে অনলাইনে ভর্তির আবেদন করুন। জাপানি ভাষা কোর্স ও জাপানে উচ্চশিক্ষা।', en: 'Apply online to Zero To Gain Education — Japanese language courses and study in Japan.', ja: 'Zero To Gain Educationへのオンライン申込。' },
  contact: { bn: 'যোগাযোগ: পুরাতন বাসস্ট্যান্ড, মাদারীপুর। ফোন / WhatsApp +880 1350-861142, জাপান +81 90-6218-2554, ztgeducation@gmail.com', en: 'Contact: Puran Bus Stand, Madaripur. Phone / WhatsApp +880 1350-861142, Japan +81 90-6218-2554, ztgeducation@gmail.com', ja: 'お問い合わせ：マダリプル、プラン・バスターミナル。+880 1350-861142 / +81 90-6218-2554' },
};
const BUILDERS = { '': pHome, about: pAbout, courses: pCourses, 'study-in-japan': pStudy, admission: pAdmission, contact: pContact, 'thank-you': pThanks, credits: pCredits };

/* ---------- write ---------- */
function rm(d) { if (fs.existsSync(d)) fs.rmSync(d, { recursive: true, force: true }); }
function copyDir(a, b) { fs.mkdirSync(b, { recursive: true }); for (const f of fs.readdirSync(a)) { const s = path.join(a, f), d = path.join(b, f); fs.statSync(s).isDirectory() ? copyDir(s, d) : fs.copyFileSync(s, d); } }
rm(OUT); copyDir(STATIC, OUT);
const urls = [];
for (const lang of LANGS) {
  L = lang;
  for (const page of Object.keys(BUILDERS)) {
    CUR = { lang, page };
    const name = t(PAGES[page].title);
    const title = page === '' ? `Zero To Gain Education — ${t({ bn: 'বিদেশে উচ্চশিক্ষা ও জাপানি ভাষা শিক্ষা', en: 'Study Abroad & Japanese Language', ja: '海外留学・日本語教育' })}` : `${name} | Zero To Gain Education`;
    const html = head(page, title, t(DESCS[page] || S.short_desc)) + header(page) + BUILDERS[page]() + footer();
    const dir = path.join(OUT, lang === 'bn' ? '' : lang, page);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), html);
    if (page !== 'thank-you') urls.push(page);
  }
}
/* 404 */
L = 'bn'; CUR = { lang: 'bn', page: '' };
fs.writeFileSync(path.join(OUT, '404.html'), head('', '404 | Zero To Gain Education', t(S.short_desc)).replace(/href="\.\//g, 'href="/').replace(/src="\.\//g, 'src="/') + header('').replace(/href="\.\//g, 'href="/').replace(/src="\.\//g, 'src="/') + `<main id="main"><section class="thanks"><div class="container"><div class="em">🗾</div><h1>404 — ${esc(u('notFound'))}</h1><p><a class="btn btn--navy" href="/">${esc(u('backHome'))}</a></p></div></section></main>` + footer().replace(/href="\.\//g, 'href="/').replace(/src="\.\//g, 'src="/'));
/* sitemap + robots + manifest */
const today = new Date().toISOString().slice(0, 10);
const sm = [...new Set(urls)].map(pg => LANGS.map(l => `<url><loc>${ABS(pg, l)}</loc><lastmod>${today}</lastmod>${LANGS.map(x => `<xhtml:link rel="alternate" hreflang="${x}" href="${ABS(pg, x)}"/>`).join('')}<priority>${pg === '' ? '1.0' : '0.8'}</priority></url>`).join('')).join('\n');
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${sm}\n</urlset>\n`);
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: ${SITE}/sitemap.xml\n`);
fs.writeFileSync(path.join(OUT, 'site.webmanifest'), JSON.stringify({ name: 'Zero To Gain Education', short_name: 'ZTG', start_url: '/', display: 'standalone', background_color: '#ffffff', theme_color: '#0F2F5E', icons: [{ src: '/img/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/img/logo.png', sizes: '512x512', type: 'image/png' }] }));
console.log('Built', urls.length + LANGS.length, 'pages into dist/' + (PREVIEW ? ' (preview links)' : ''));
