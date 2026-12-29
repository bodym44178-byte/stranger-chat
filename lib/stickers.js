'use strict';

/**
 * ستيكرز: قائمة ثابتة في السيرفر.
 * السيرفر بيرفض أي id مش موجود هنا، فالعميل مش يقدر يبعت أي حاجة غيرها.
 * الـ emoji هو اللي بيتبعت، مش صورة، فمفيش ملفات ولا تحميل.
 */

const STICKERS = [
  { id: 'wave', emoji: '👋', label: 'Wave' },
  { id: 'lol', emoji: '😂', label: 'Laughing' },
  { id: 'love', emoji: '😍', label: 'In love' },
  { id: 'heart', emoji: '❤️', label: 'Heart' },
  { id: 'cool', emoji: '😎', label: 'Cool' },
  { id: 'fire', emoji: '🔥', label: 'Fire' },
  { id: 'party', emoji: '🥳', label: 'Party' },
  { id: 'clap', emoji: '👏', label: 'Clap' },
  { id: 'thumbs', emoji: '👍', label: 'Thumbs up' },
  { id: 'ok', emoji: '👌', label: 'OK' },
  { id: 'think', emoji: '🤔', label: 'Thinking' },
  { id: 'cry', emoji: '😭', label: 'Crying' },
  { id: 'sad', emoji: '😢', label: 'Sad' },
  { id: 'angry', emoji: '😡', label: 'Angry' },
  { id: 'kiss', emoji: '😘', label: 'Kiss' },
  { id: 'wink', emoji: '😉', label: 'Wink' },
  { id: 'ghost', emoji: '👻', label: 'Ghost' },
  { id: 'cat', emoji: '🐱', label: 'Cat' },
  { id: 'coffee', emoji: '☕', label: 'Coffee' },
  { id: 'pizza', emoji: '🍕', label: 'Pizza' },
  { id: 'star', emoji: '⭐', label: 'Star' },
  { id: 'flower', emoji: '🌸', label: 'Flower' },
];

const BY_ID = new Map(STICKERS.map((s) => [s.id, s]));

function getSticker(id) {
  return typeof id === 'string' ? BY_ID.get(id) || null : null;
}

function stickerCatalog() {
  return STICKERS.map((s) => ({ id: s.id, emoji: s.emoji, label: s.label }));
}

module.exports = { STICKERS, getSticker, stickerCatalog };
