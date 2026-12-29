'use strict';

/**
 * Ice breakers: سبع أنواع أسئلة، كل نوع ليه مجموعة أسئلة قصيرة وآمنة.
 * السيرفر هو اللي بيختار السؤال، عشان ميتكررش في نفس الشات،
 * والاتنين يشوفوا نفس الكارت.
 */

const CATEGORIES = [
  { id: 'funny', label: 'Funny', emoji: '😂' },
  { id: 'deep', label: 'Deep', emoji: '🌙' },
  { id: 'random', label: 'Random', emoji: '🎲' },
  { id: 'interests', label: 'Interests', emoji: '🎧' },
  { id: 'wyr', label: 'Would you rather', emoji: '⚖️' },
  { id: 'thisorthat', label: 'This or that', emoji: '🔀' },
  { id: 'gettoknow', label: 'Get to know you', emoji: '🤝' },
];

const QUESTIONS = {
  funny: [
    'What is the weirdest thing you have ever eaten?',
    'What is your most useless talent?',
    'What is the worst haircut you have ever had?',
    'What song would you pick as your entrance music?',
    'What is the silliest thing you have cried about?',
    'If your life had a laugh track, when would it play most?',
    'What is the strangest thing you have googled this week?',
    'What is a nickname you had as a kid?',
    'What is the worst gift you have ever received?',
    'What is your go-to move when you want to make someone laugh?',
  ],
  deep: [
    'What is something you changed your mind about this year?',
    'When did you last feel genuinely proud of yourself?',
    'What is a small thing that always makes your day better?',
    'What do you wish people asked you more often?',
    'What is one thing you are scared of losing?',
    'What is the best advice you have ever ignored?',
    'What does a good day look like for you now?',
    'What is something you are still figuring out?',
    'Who is someone you would love to thank in person?',
    'What would you do with a completely free month?',
  ],
  random: [
    'If you could teleport anywhere right now, where would you go?',
    'What is the last thing you took a photo of?',
    'What is your favourite time of day and why?',
    'If today had a soundtrack, what would it be?',
    'What is something you own that you would never throw away?',
    'What is the last song you played?',
    'What is the best thing you ate this week?',
    'What is a place you keep going back to?',
    'What is one thing you want to learn this year?',
    'What is the most recent thing that made you laugh out loud?',
  ],
  interests: [
    'What are you into right now that you could talk about for hours?',
    'What is a hobby you would start tomorrow if you had the time?',
    'What is a show or book you would happily rewatch or reread?',
    'What is the last thing you got excited about?',
    'Do you make anything with your hands?',
    'What kind of music have you had on repeat lately?',
    'What is a sport or game you actually enjoy watching?',
    'What is something you know way too much about?',
    'What is a place you would travel to just for the food?',
    'What is a skill you are quietly good at?',
  ],
  wyr: [
    'Would you rather always be 10 minutes late or always be 20 minutes early?',
    'Would you rather never use social media again or never watch another movie?',
    'Would you rather have unlimited money or unlimited time?',
    'Would you rather talk to animals or speak every language?',
    'Would you rather live in a huge city or by the sea?',
    'Would you rather always know what people think or never need sleep?',
    'Would you rather have free travel for life or free food for life?',
    'Would you rather be the funniest person in the room or the smartest?',
    'Would you rather lose your phone forever or your keys forever?',
    'Would you rather winter forever or summer forever?',
  ],
  thisorthat: [
    'Coffee or tea?',
    'Beach or mountains?',
    'Cats or dogs?',
    'Sweet or salty?',
    'Night owl or early riser?',
    'Texts or calls?',
    'Sunrise or sunset?',
    'City walk or long drive?',
    'Cook at home or eat out?',
    'Series in one go or one episode a week?',
  ],
  gettoknow: [
    'What should I know about you in one line?',
    'What is your name for a stranger you will never meet? Not your real one.',
    'What is something you are looking forward to this week?',
    'How is your day going, honestly?',
    'What is a small win you had recently?',
    'What is your favourite way to spend a quiet evening?',
    'What is something people usually get wrong about you?',
    'What made you open this site tonight?',
    'What is a thing you are good at that surprises people?',
    'What would you want a stranger to remember about you?',
  ],
};

const BY_ID = new Map();
for (const [cat, list] of Object.entries(QUESTIONS)) {
  list.forEach((text, i) => BY_ID.set(`${cat}-${i}`, { id: `${cat}-${i}`, cat, text }));
}

function isCategory(id) {
  return CATEGORIES.some((c) => c.id === id);
}

function getQuestion(id) {
  return BY_ID.get(id) || null;
}

/** سؤال عشوائي من نوع معيّن، بعيد عن اللي اتسأل قبل كده في نفس الغرفة. */
function pickQuestion(category, recent = []) {
  const cat = isCategory(category) ? category : 'random';
  const seen = new Set(recent || []);
  const pool = QUESTIONS[cat].filter((_, i) => !seen.has(`${cat}-${i}`));
  const list = pool.length ? pool : QUESTIONS[cat];
  const text = list[Math.floor(Math.random() * list.length)];
  return BY_ID.get(`${cat}-${QUESTIONS[cat].indexOf(text)}`);
}

function catalog() {
  return CATEGORIES.map((c) => ({ ...c, count: QUESTIONS[c.id].length }));
}

module.exports = { CATEGORIES, QUESTIONS, catalog, isCategory, getQuestion, pickQuestion };
