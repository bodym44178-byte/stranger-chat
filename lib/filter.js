'use strict';

/**
 * فلتر كلمات بسيط (Basic word filter)
 * يمنع: أرقام الموبايل، الإيميلات، اللينكات، وشوية شتايم شائعة.
 * الفلتر بيشتغل على السيرفر، فمينفعش حد يتخطاه من المتصفح.
 *
 * كل حاجة هنا "بدائية" وعلى قد النموذج الأولي:
 * مش هيوقف كل محاولات التحايل، بس بتوقف الحاجات الواضحة.
 */

/* أرقام عربي -> إنجليزي، وشيل التشكيل والتطويل، وتوحيد الحروف */
const AR_DIGITS = {
  '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
  '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
  '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4',
  '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9',
};

function normalize(text) {
  let s = String(text || '');
  s = s.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (ch) => AR_DIGITS[ch] || ch);
  s = s.replace(/[\u064B-\u0652\u0670\u0640]/g, ''); // تشكيل + تطويل
  s = s.replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, ''); // حروف مخفية
  s = s.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
  return s.toLowerCase();
}

/* شتايم إنجليزي: بنقارن كلمة كاملة */
const BAD_EN = [
  'fuck', 'fucking', 'fucker', 'motherfucker', 'shit', 'bitch', 'bastard',
  'asshole', 'dickhead', 'cunt', 'whore', 'slut', 'nigger', 'nigga',
  'faggot', 'retard', 'kys',
];

/* شتايم عربي: بنقارن جوه النص كله عشان السوابق (و/ال/يا) */
const BAD_AR = [
  'شرموط', 'شرموطه', 'قحبه', 'قحبة', 'عرص', 'خول', 'منيوك', 'منيك',
  'متناك', 'نياك', 'لبوه', 'لبوة', 'زانيه', 'زانية', 'كسمك', 'كسم',
  'طيزك', 'طيزه', 'خرا', 'زبي', 'زوبر', 'عاهر', 'شاذ', 'معرص',
];

const LINK_TLDS = [
  'com', 'net', 'org', 'io', 'me', 'tv', 'xyz', 'app', 'dev', 'link',
  'co', 'info', 'site', 'online', 'store', 'shop', 'gg', 'ly', 'to',
  'club', 'live', 'pro', 'vip', 'cc', 'ru', 'de', 'uk', 'eg', 'sa', 'ae',
];

const LINK_RE = new RegExp(
  '(https?:\\/\\/|www\\.|t\\.me\\/|wa\\.me\\/|telegram\\.me\\/|discord\\.gg\\/)' +
  '|\\b[a-z0-9][a-z0-9-]{0,60}\\.(' + LINK_TLDS.join('|') + ')\\b',
  'i'
);

/* إيميل، وكمان الصيغ المكتوبة: name (at) gmail (dot) com */
const EMAIL_RE = new RegExp(
  '[a-z0-9._%+-]+\\s*(?:@|\\[at\\]|\\(at\\)|\\{at\\}|\\s+at\\s+)\\s*[a-z0-9.-]+\\s*' +
  '(?:\\.|\\[dot\\]|\\(dot\\)|\\{dot\\}|\\s+dot\\s+)\\s*[a-z]{2,}',
  'i'
);

/* رقم موبايل: 8 أرقام أو أكتر، وبينهم مسافات أو شرط أو أقواس مسموحة */
function hasPhoneNumber(normalized) {
  const groups = normalized.match(/\+?\d[\d\s\-().]{5,}\d/g) || [];
  for (const g of groups) {
    const digits = g.replace(/\D/g, '');
    if (digits.length >= 8) return true;
  }
  return false;
}

/* شيل المسافات والرموز عشان نمسك "w w w . x . c o m" */
function squeeze(normalized) {
  return normalized.replace(/[\s._\-*|()\[\]{}+~^`'"\\/]/g, '');
}

const REASON = {
  LINK: 'link',
  CONTACT: 'contact',
  PROFANITY: 'profanity',
};

/**
 * @param {string} text
 * @returns {{ok: boolean, reason?: string}}
 */
function inspectMessage(text) {
  const normalized = normalize(text);
  const squeezed = squeeze(normalized);

  if (EMAIL_RE.test(normalized) || EMAIL_RE.test(squeezed)) {
    return { ok: false, reason: REASON.CONTACT };
  }
  if (LINK_RE.test(normalized) || LINK_RE.test(squeezed)) {
    return { ok: false, reason: REASON.LINK };
  }
  if (hasPhoneNumber(normalized)) {
    return { ok: false, reason: REASON.CONTACT };
  }

  const tokens = normalized.split(/[^a-z\u0600-\u06FF0-9]+/).filter(Boolean);
  for (const token of tokens) {
    if (BAD_EN.includes(token)) return { ok: false, reason: REASON.PROFANITY };
  }
  for (const word of BAD_AR) {
    if (normalized.includes(word)) return { ok: false, reason: REASON.PROFANITY };
  }

  return { ok: true };
}

module.exports = { inspectMessage, normalize, REASON };
