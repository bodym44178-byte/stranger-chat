'use strict';

/* ------------------------------------------------------------------ *
 * Stranger — the Arabic switch
 *
 * The app is written in English. This file keeps an English → Arabic
 * dictionary and swaps the words on screen when the language setting is
 * Arabic, including anything the app adds later (messages, toasts, game
 * status). Nothing is sent anywhere: the dictionary lives in this file.
 *
 * Every English string is remembered the first time it is seen, so
 * switching back to English restores the original words exactly.
 * ------------------------------------------------------------------ */

(function () {
  const AR = {
    /* ---------------------------------------------------------- shell */
    'Chat': 'الشات',
    'Friends': 'الأصحاب',
    'History': 'السجل',
    'Settings': 'الإعدادات',
    'connecting…': 'بيتصل…',
    'offline': 'مش متصل',
    'Notifications': 'الإشعارات',
    'Waiting for you': 'مستنية ليك',
    'Phone notifications': 'إشعارات الموبايل',
    'Send a test notification': 'ابعت إشعار تجريبي',
    'Sending…': 'بيبعت…',
    'Accepted by the push service (status ': 'خدمة الإشعارات قبلته (حالة ',
    'This device is not subscribed yet — turn the row above on first.': 'الجهاز ده مش مسجّل لسه — شغّل الصف اللي فوق الأول.',
    'The push service refused it: ': 'خدمة الإشعارات رفضته: ',
    'Could not reach the server to send the test.': 'مش قادر أوصل للسيرفر عشان أبعت التجربة.',
    'Notifications are blocked for this site. Tap the settings icon next to the address, open Permissions, set Notifications to Allow.':
      'الإشعارات مقفولة للموقع ده. دوس على أيقونة الإعدادات جنب العنوان، افتح Permissions، وخلّي Notifications على Allow.',
    'Then come back to this tab — it switches itself on. No reload needed.':
      'وبعدين ارجع للتاب ده — هيشتغل لوحده. مش محتاج تعمل reload.',
    'Notifications are blocked — the steps are under this row': 'الإشعارات مقفولة — الخطوات تحت الصف ده',
    'Hear when a friend leaves you a message, even with this page closed. Works while the server is up.':
      'اعرف لما صاحبك يسيبلك رسالة، حتى لو الصفحة مقفولة. شغال طول ما السيرفر شغال.',
    'Not supported': 'مش مدعوم',
    'Blocked': 'محجوب',
    'Notifications are on for this device': 'الإشعارات شغالة على الجهاز ده',
    'Could not turn notifications on': 'مش قادر أشغّل الإشعارات',
    'This browser cannot show notifications': 'المتصفح ده مش بيدعم الإشعارات',
    'Notifications are blocked for this site in the browser settings': 'الإشعارات مقفولة للموقع ده من إعدادات المتصفح',
    'Leave a note': 'سيبه رسالة',
    'Say something for them to find later': 'اكتب حاجة يلاقيها لما ييجي',
    'Saved — it reaches them when they come online': 'اتحفظت — هتوصلهم أول ما ييجوا',
    'Sent — they are online now': 'اتبعتت — هما أونلاين دلوقتي',
    'A friend left you a message': 'صاحبك سابلك رسالة',
    'Got it': 'وصلت',
    'Clear all': 'امسح الكل',
    'Sections': 'الأقسام',

    /* -------------------------------------------------------- landing */
    'Matching people right now': 'بنوصّل ناس دلوقتي',
    'Two Strangers.': 'غريبين.',
    'One Unexpected Connection.': 'وتواصل من غير توقع.',
    'Meet someone new. Share a moment. Make it unforgettable.':
      'قابل حد جديد، شارك لحظة، وخليها تفضل معاك.',
    'Start chatting': 'ابدأ الشات',
    'How it works': 'بيشتغل إزاي',
    'Language': 'اللغة',
    'Interests': 'الاهتمامات',
    'Optional, and only for this visit. No account, no profile — messages are relayed live and never written to a database.':
      'اختياري، وبيتطبق على الزيارة دي بس. مفيش حساب ولا بروفايل — الرسايل بتتوصّل لحظيًا ومش بتتكتب في أي قاعدة بيانات.',
    'Instant matching': 'مطابقة على طول',
    'Press start and you are in a private one-to-one chat the moment someone else is around.':
      'دوس ابدأ وهتلاقي نفسك في شات خاص واحد لواحد أول ما حد تاني يكون موجود.',
    'Games inside the chat': 'ألعاب جوه الشات',
    'Tic-tac-toe, four in a row, rock paper scissors and would you rather — both of you on one board.':
      'إكس-أو، أربعة في صف، حجر ورقة مقص، وتفضل إيه — انتوا الاتنين على نفس اللوحة.',
    'React to anything': 'ريآكت على أي حاجة',
    'Tap a message and drop a ❤️ 🔥 😂 — both of you see it the same instant.':
      'دوس على أي رسالة وحط ❤️ 🔥 😂 — انتوا الاتنين بتشوفوه في نفس اللحظة.',
    'Private by design': 'خصوصية من الأساس',
    'No sign-up, no profile, no photos. Chats live in memory and disappear when you leave.':
      'من غير تسجيل ولا بروفايل. الشاتس عايشة في الذاكرة وبتختفي أول ما تمشي.',
    'Three steps, no forms': 'تلات خطوات، من غير فورمات',
    'One button puts you in the queue.': 'زرار واحد بيحطك في الطابور.',
    'Meet a stranger': 'قابل حد غريب',
    'You are paired with the next person who is around, from anywhere in the world.':
      'بنوصّلك بأول حد موجود، من أي مكان في العالم.',
    'Keep the good ones': 'خلي الحلوين معاك',
    'Both of you press keep in touch and they wait for you in Friends.':
      'لو انتوا الاتنين دُستوا «خليك على تواصل»، بيفضلوا مستنيينك في الأصحاب.',
    'Stranger — anonymous chat. Nothing you type is stored on the server.':
      'Stranger — شات من غير اسم. أي حاجة بتكتبها مش بتتخزن على السيرفر.',
    'Any language': 'أي لغة',
    'Football': 'كورة',
    'Music': 'مزيكا',
    'Games': 'ألعاب',
    'Movies': 'أفلام',
    'Study': 'دراسة',
    'Travel': 'سفر',
    'Art': 'فن',
    'Tech': 'تكنولوجيا',

    /* --------------------------------------------------------- search */
    'Looking for someone…': 'بندور على حد…',
    'You’ll be connected the moment another person arrives.':
      'هنتوصّل أول ما حد تاني يوصل.',
    'Looking for someone new…': 'بندور على حد جديد…',
    'Cancel': 'إلغاء',
    'Connection lost': 'الاتصال اتقطع',
    'Trying to reconnect…': 'بنحاول نتصل تاني…',
    'You’re the only one here': 'انت لوحدك هنا',
    'Stay on the page — you’ll be connected the moment someone else arrives.':
      'خليك في الصفحة — هنتوصّل أول ما حد تاني يوصل.',

    /* ----------------------------------------------------------- chat */
    'Anonymous · connected': 'مجهول · متصل',
    'Friend · connected': 'صاحب · متصل',
    'Keep': 'تواصل',
    'Waiting': 'مستني',
    'Friends': 'أصحاب',
    'You are friends': 'انتم أصحاب',
    'Waiting for them to press too': 'مستنيين يدوس هو كمان',
    'Keep in touch': 'خليك على تواصل',
    'Skip': 'تخطي',
    'Report': 'بلّغ',
    'Send a photo': 'ابعت صورة',
    'Tic-tac-toe': 'إكس-أو',
    'Four in a row': 'أربعة في صف',
    'Rock paper scissors': 'حجر ورقة مقص',
    'Would you rather': 'تفضل إيه',
    'Need an opener?': 'محتاج حاجة تبدأ بيها؟',
    'Next': 'التالي',
    'Send to chat': 'ابعتها في الشات',
    'Picking a question…': 'بنختار سؤال…',
    'Stickers': 'ستيكرز',
    'Say something…': 'اكتب حاجة…',
    'Phone numbers, emails and links are blocked automatically.':
      'أرقام التليفون والإيميلات واللينكات بتتمنع أوتوماتيك.',
    'They moved on.': 'هو مشي.',
    'Open Friends': 'افتح الأصحاب',
    'Find someone new': 'دوّر على حد جديد',
    'Chat ended': 'الشات خلص',
    'You two kept in touch — they are in your Friends tab, and you can ask them for a chat whenever they are here.':
      'انتوا الاتنين دُستوا «خليك على تواصل» — هتلاقيه في الأصحاب، وتقدر تطلبوا شات في أي وقت وهو موجود.',
    'You can only become friends while you are both in the chat. Next time, press the heart while the chat is still open.':
      'تقدر تبقوا أصحاب وانتوا في الشات بس. المرة الجاية دوس القلب والشات لسه مفتوح.',
    'You blocked them. You will not be matched with them again in this session.':
      'عملت له بلوك. مش هتتقابلوا تاني في الجلسة دي.',
    'You reported them. The chat has ended.': 'بلّغت عنه. الشات خلص.',
    'They left.': 'هو مشي.',
    'They skipped to someone else.': 'هو عمل تخطي لحد تاني.',
    'They ended the chat.': 'هو قفل الشات.',
    'Connection lost. Reconnecting…': 'الاتصال اتقطع. بنحاول تاني…',
    'Slow down a little.': 'بالراحة شوية.',
    'Not your turn yet.': 'مش دورك لسه.',
    'That round is over.': 'الجولة دي خلصت.',
    'That square is taken.': 'المربع ده متاخد.',
    'That column is full.': 'العمود ده اتملى.',
    'Links aren’t allowed here.': 'اللينكات مش مسموحة هنا.',
    'Phone numbers and emails aren’t allowed here.': 'أرقام التليفون والإيميلات مش مسموحة هنا.',
    'Let’s keep it civil. That message wasn’t sent.': 'خليها محترمة. الرسالة دي مبعوتتش.',
    'That file is not a photo we can show (JPEG, PNG, WebP or GIF).':
      'الملف ده مش صورة نقدر نعرضها (JPEG أو PNG أو WebP أو GIF).',
    'That file is not a photo we can show.': 'الملف ده مش صورة نقدر نعرضها.',
    'That photo is too big — keep it under 700 KB.': 'الصورة كبيرة — خليها أقل من 700 كيلو.',
    'One photo at a time — give it a few seconds.': 'صورة واحدة في المرة — استنى كام ثانية.',
    'That is enough photos for this chat.': 'الصور كفاية في الشات ده.',
    'Finish this round first.': 'خلّص الجولة دي الأول.',
    'You already went.': 'انت لعبت خلاص.',
    'An invite is already waiting for them.': 'فيه دعوة مستنياها خلاص.',
    'That game was left for too long, so it closed.': 'اللعبة سابت مدة طويلة فاتقفلت.',
    'That didn’t go through.': 'الحاجة دي مشيتش.',
    'Photo (not saved)': 'صورة (مش محفوظة)',
    'Photo': 'صورة',

    /* ---------------------------------------------------------- games */
    'They won': 'هو كسب',
    'It’s a draw': 'تعادل',
    'Your turn': 'دورك',
    'Their turn': 'دوره',
    'They win this round': 'هو كسب الجولة دي',
    'Waiting for them…': 'مستنيينه…',
    'They picked — your turn': 'هو اختار — دورك',
    'Pick one': 'اختار واحد',
    'Same answer!': 'نفس الإجابة!',
    'Different answers': 'إجابات مختلفة',
    'Rematch': 'ماتش تاني',
    'Play again': 'العب تاني',
    'Would you rather…': 'تفضل إيه…',
    'Both of you': 'انتوا الاتنين',
    'Them': 'هو',
    'Next question': 'سؤال تاني',
    'You asked': 'انت سألت',
    'They asked': 'هو سأل',
    'Accept': 'اقبل',
    'Not now': 'مش دلوقتي',
    'Game invite': 'دعوة لعبة',
    'a game': 'لعبة',

    /* -------------------------------------------------------- friends */
    'People you both chose to keep in touch with. Ask them for a chat whenever you’re both here.':
      'ناس انتوا الاتنين اخترتوا تكملوا مع بعض. اطلب شات في أي وقت انتوا الاتنين موجودين.',
    'Search friends': 'دوّر على صاحب',
    'Show my friends when I’m online': 'وريني لأصحابي لما أكون أونلاين',
    'No friends yet': 'مفيش أصحاب لسه',
    'In a chat, press the heart next to Report. If the other person presses it too, they show up here.':
      'في الشات، دوس القلب اللي جنب «بلّغ». لو هو داس كمان، هتلاقيه هنا.',
    'Nothing matches': 'مفيش حاجة مطابقة',
    'Try another name or country.': 'جرّب اسم أو بلد تاني.',
    'Still connecting…': 'لسه بيتصل…',
    'Remove': 'امسح',
    'Removed': 'اتمسح',
    'A friend': 'صاحب',
    'You’re already friends': 'انتم أصحاب خلاص',
    'Asked to keep in touch': 'طلبت تكملوا على تواصل',
    'A friend wants to chat': 'صاحب عايز يتكلم',
    'wants to chat with you': 'عايز يتكلم معاك',
    'Asked them to chat': 'طلبته يتكلم',
    'They can’t chat right now': 'مش قادر يتكلم دلوقتي',
    'A friend is online': 'صاحب بقى أونلاين',
    'They are here now': 'هو هنا دلوقتي',
    'They said not right now': 'قال مش دلوقتي',
    'They’re offline right now': 'هو مش أونلاين دلوقتي',
    'They’re in another chat right now': 'هو في شات تاني دلوقتي',
    'Finish this chat first': 'خلّص الشات ده الأول',
    'That didn’t work, try again': 'مشيتش، جرّب تاني',
    'You’re friends now': 'بقيتوا أصحاب',
    'You both pressed keep in touch.': 'انتوا الاتنين دُستوا «خليك على تواصل».',
    'You’re friends now. They’re in your Friends tab 🤝':
      'بقيتوا أصحاب. هتلاقيه في تاب الأصحاب 🤝',
    'Added to Friends': 'اتضاف للأصحاب',
    'They’d like to keep in touch 🤝': 'عايز يكمل معاك على تواصل 🤝',
    'Online now': 'أونلاين دلوقتي',
    'Online status hidden': 'حالة الأونلاين مخفية',
    'Offline': 'مش أونلاين',
    'Checking…': 'بنشوف…',
    'just now': 'دلوقتي',
    'Friends can see when you are online': 'أصحابك بيشوفوا لما تكون أونلاين',
    'You are hidden from friends': 'انت مخفي عن أصحابك',
    'New message': 'رسالة جديدة',
    'Nothing yet. Friend requests, game invites and messages show up here.':
      'مفيش حاجة لسه. طلبات الأصحاب ودعوات الألعاب والرسايل بتظهر هنا.',
    'History cleared': 'السجل اتمسح',

    /* -------------------------------------------------------- history */
    'Your last chats, saved in this browser only and deleted after 7 days.':
      'آخر شاتاتك، محفوظة في المتصفح ده بس وبتتمسح بعد 7 أيام.',
    'Search your chats': 'دوّر في شاتاتك',
    'Read only': 'قراءة بس',
    'Clear history': 'امسح السجل',
    'No chats yet': 'مفيش شاتات لسه',
    'Your chats show up here after they end, and disappear after 7 days.':
      'شاتاتك بتظهر هنا بعد ما تخلص، وبتختفي بعد 7 أيام.',
    'Try another word or country.': 'جرّب كلمة أو بلد تاني.',
    'Back to history': 'رجوع للسجل',

    /* --------------------------------------------------------- modal */
    'Report this person?': 'تبلّغ عن الشخص ده؟',
    'The chat ends right away and you won’t be matched with them again during this session.':
      'الشات بيقفل على طول ومش هتتقابلوا تاني في الجلسة دي.',
    'Harassment': 'مضايقة',
    'Spam': 'سبام',
    'Sexual content': 'محتوى جنسي',
    'Something else': 'حاجة تانية',
    'Any photos in this chat are dropped with it. Blocking keeps you apart for the rest of this session without filing a report.':
      'أي صور في الشات بتتمسح معاه. البلوك بيخليكم بعيد عن بعض لآخر الجلسة من غير ما تعمل بلاغ.',
    'Block': 'بلوك',

    /* ------------------------------------------------------ settings */
    'Chat settings': 'إعدادات الشات',
    'Everything here lives in this browser. Nothing is stored on the server.':
      'كل حاجة هنا عايشة في المتصفح ده. مفيش حاجة بتتخزن على السيرفر.',
    'WHO YOU MEET': 'مين تقابل',
    'PASSPORT': 'الباسبور',
    'HISTORY': 'السجل',
    'THIS DEVICE': 'الجهاز ده',
    'Who to meet': 'مين تقابل',
    'Anyone, anywhere': 'أي حد، من أي مكان',
    'Change': 'غيّر',
    'Show my country': 'ورّي بلدي',
    'People you meet see your country, never more.':
      'اللي تقابلهم بيشوفوا بلدك، ومش أكتر.',
    'Your passport': 'الباسبور بتاعك',
    'Save chats in History': 'احفظ الشاتات في السجل',
    'Your chats stay in this browser for 7 days, never on our servers.':
      'شاتاتك بتفضل في المتصفح ده 7 أيام، ومش على سيرفراتنا أبدًا.',
    'Sounds': 'الأصوات',
    'A chime when someone is found or writes.': 'نغمة لما حد يتلاقى أو يكتب.',
    'Dark mode': 'الوضع الليلي',
    'Light text on a dark page.': 'نص فاتح على صفحة غامقة.',
    'The chat screens are in English.': 'شاشات الشات بالإنجليزي.',
    'The chat screens are in Arabic.': 'شاشات الشات بالعربي.',
    'Move to a new phone': 'انقل لموبايل جديد',
    'Take your Friends, History and passport with you, no account needed.':
      'خد أصحابك وسجلك وباسبورك معاك، من غير أي حساب.',
    'Back to the chat': 'ارجع للشات',

    /* -------------------------------------------------- settings sheets */
    'Choose who you meet': 'اختار تقابل مين',
    'Your country': 'بلدك',
    'Anyone': 'أي حد',
    'Search a country': 'دوّر على بلد',
    'No country matches that.': 'مفيش بلد بالاسم ده.',
    'You will only be matched with people from the country you pick. If nobody from there is online, you wait.':
      'هتتقابل بس مع ناس من البلد اللي تختارها. لو مفيش حد منها أونلاين، هتستنى.',
    'Your passport': 'الباسبور بتاعك',
    'Every country you met here, counted on this device.':
      'كل بلد قابلت حد منها هنا، محسوب على الجهاز ده.',
    'countries': 'بلدان',
    'days in a row': 'أيام ورا بعض',
    'Nothing yet — meet someone and your passport starts.':
      'مفيش حاجة لسه — قابل حد وباسبورك يبدأ.',
    'Move to a new phone': 'انقل لموبايل جديد',
    'Download your data': 'نزّل بياناتك',
    'Restore from a file': 'رجّع من ملف',
    'Your friends, history, passport and these settings go into one file. Move it to the new phone yourself and restore it there. Nothing is uploaded.':
      'أصحابك وسجلك وباسبورك والإعدادات بيتجمعوا في ملف واحد. انقله للموبايل الجديد بنفسك وارجّعه هناك. مفيش حاجة بتترفع.',
    'Saved to a file.': 'اتحفظ في ملف.',
    'Restored. Everything is back.': 'اترجّع. كله رجع.',
    'That file is not one of ours.': 'الملف ده مش من عندنا.',
    'Close': 'اقفل',
  };


  /* --------------------------------------------------- ice breakers */
  Object.assign(AR, {
    'Funny': 'مضحك',
    'Deep': 'عميق',
    'Random': 'عشوائي',
    'This or that': 'ده ولا ده',
    'Get to know you': 'أعرفك',
    'No countries yet': 'مفيش بلدان لسه',
    'Country hidden': 'البلد مخفي',
    'They keep their country to themselves': 'مبيقولش بلده',

    'What is the weirdest thing you have ever eaten?': 'أغرب حاجة أكلتها في حياتك إيه؟',
    'What is your most useless talent?': 'إيه أتفه موهبة عندك؟',
    'What is the worst haircut you have ever had?': 'أوحش قصّة شعر عملتها لنفسك إيه؟',
    'What song would you pick as your entrance music?': 'لو دخلت مكان بنغمة، هتختار أنهي أغنية؟',
    'What is the silliest thing you have cried about?': 'إيه أغبى حاجة عيّطت عشانها؟',
    'If your life had a laugh track, when would it play most?': 'لو حياتك ليها ضحك متسجل، امتى كان هيشتغل أكتر؟',
    'What is the strangest thing you have googled this week?': 'أغرب حاجة بحثت عنها الأسبوع ده إيه؟',
    'What is a nickname you had as a kid?': 'كان عندك لقب وانت صغير؟',
    'What is the worst gift you have ever received?': 'أوحش هدية جاتلك إيه؟',
    'What is your go-to move when you want to make someone laugh?': 'بتعمل إيه عشان تضحك حد؟',

    'What is something you changed your mind about this year?': 'حاجة غيّرت رأيك فيها السنة دي؟',
    'When did you last feel genuinely proud of yourself?': 'آخر مرة حسّيت بفخر حقيقي بنفسك كانت امتى؟',
    'What is a small thing that always makes your day better?': 'إيه الحاجة الصغيرة اللي بتحسّن يومك دايمًا؟',
    'What do you wish people asked you more often?': 'نفسك الناس تسألك أكتر عن إيه؟',
    'What is one thing you are scared of losing?': 'إيه الحاجة اللي خايف تخسرها؟',
    'What is the best advice you have ever ignored?': 'أحسن نصيحة ضربتها بعرض الحيط إيه؟',
    'What does a good day look like for you now?': 'اليوم الحلو بالنسبة لك شكله إيه دلوقتي؟',
    'What is something you are still figuring out?': 'إيه الحاجة اللي لسه بتحاول تفهمها في نفسك؟',
    'Who is someone you would love to thank in person?': 'مين الشخص اللي نفسك تشكره وش لوش؟',
    'What would you do with a completely free month?': 'لو عندك شهر فاضي بالكامل، هتعمل إيه؟',

    'If you could teleport anywhere right now, where would you go?': 'لو تقدر تتنقل لأي مكان دلوقتي، هتروح فين؟',
    'What is the last thing you took a photo of?': 'آخر حاجة صوّرتها كانت إيه؟',
    'What is your favourite time of day and why?': 'أحب وقت في اليوم عندك إيه وليه؟',
    'If today had a soundtrack, what would it be?': 'لو النهارده ليه موسيقى، هتكون إيه؟',
    'What is something you own that you would never throw away?': 'إيه الحاجة اللي عندك ومش هترميها أبدًا؟',
    'What is the last song you played?': 'آخر أغنية شغلتها إيه؟',
    'What is the best thing you ate this week?': 'أحلى حاجة أكلتها الأسبوع ده إيه؟',
    'What is a place you keep going back to?': 'إيه المكان اللي بترجعله دايمًا؟',
    'What is one thing you want to learn this year?': 'حاجة واحدة نفسك تتعلمها السنة دي؟',
    'What is the most recent thing that made you laugh out loud?': 'آخر حاجة ضحكتك بصوت عالي إيه؟',

    'What are you into right now that you could talk about for hours?': 'إيه الحاجة اللي مشغلة بالك دلوقتي وتقدر تتكلم عنها ساعات؟',
    'What is a hobby you would start tomorrow if you had the time?': 'لو عندك وقت، هتبدأ هواية إيه بكرة؟',
    'What is a show or book you would happily rewatch or reread?': 'إيه المسلسل أو الكتاب اللي تعيده تاني بكل سرور؟',
    'What is the last thing you got excited about?': 'آخر حاجة حمّستك إيه؟',
    'Do you make anything with your hands?': 'بتعمل حاجة بإيديك؟',
    'What kind of music have you had on repeat lately?': 'بتسمع إيه على الريبليت الفترة دي؟',
    'What is a sport or game you actually enjoy watching?': 'إيه الرياضة أو اللعبة اللي بتحب تتفرج عليها فعلًا؟',
    'What is something you know way too much about?': 'إيه الحاجة اللي عارف عنها أكتر من اللازم؟',
    'What is a place you would travel to just for the food?': 'إيه المكان اللي تسافرله عشان الأكل بس؟',
    'What is a skill you are quietly good at?': 'إيه المهارة اللي انت شاطر فيها من غير ما تتفاخر؟',

    'Would you rather always be 10 minutes late or always be 20 minutes early?': 'تفضل تكون متأخر ١٠ دقايق دايمًا ولا بدري ٢٠ دقيقة دايمًا؟',
    'Would you rather never use social media again or never watch another movie?': 'تفضل تبطل سوشيال ميديا خالص ولا تبطل أفلام خالص؟',
    'Would you rather have unlimited money or unlimited time?': 'تفضل فلوس بلا حدود ولا وقت بلا حدود؟',
    'Would you rather talk to animals or speak every language?': 'تفضل تتكلم مع الحيوانات ولا تتكلم كل لغات العالم؟',
    'Would you rather live in a huge city or by the sea?': 'تفضل تعيش في مدينة كبيرة ولا على البحر؟',
    'Would you rather always know what people think or never need sleep?': 'تفضل تعرف الناس بتفكر فيك إيه دايمًا ولا تعيش من غير نوم؟',
    'Would you rather have free travel for life or free food for life?': 'تفضل سفر مجاني طول العمر ولا أكل مجاني طول العمر؟',
    'Would you rather be the funniest person in the room or the smartest?': 'تفضل تكون أضحك واحد في المكان ولا أذكى واحد؟',
    'Would you rather lose your phone forever or your keys forever?': 'تفضل تضيع موبايلك للأبد ولا مفاتيحك للأبد؟',
    'Would you rather winter forever or summer forever?': 'تفضل شتا للأبد ولا صيف للأبد؟',

    'Coffee or tea?': 'قهوة ولا شاي؟',
    'Beach or mountains?': 'بحر ولا جبال؟',
    'Cats or dogs?': 'قطط ولا كلاب؟',
    'Sweet or salty?': 'حلو ولا مالح؟',
    'Night owl or early riser?': 'سهران ولا بتصحى بدري؟',
    'Texts or calls?': 'رسايل ولا مكالمات؟',
    'Sunrise or sunset?': 'شروق ولا غروب؟',
    'City walk or long drive?': 'مشوار في المدينة ولا سَوقة طويلة؟',
    'Cook at home or eat out?': 'طبخ في البيت ولا أكل برة؟',
    'Series in one go or one episode a week?': 'مسلسل مرة واحدة ولا حلقة في الأسبوع؟',

    'What should I know about you in one line?': 'أعرف عنك إيه في سطر واحد؟',
    'What is your name for a stranger you will never meet? Not your real one.': 'لو هتسمي نفسك لحاجة غريبة عمرك ما هتقابلها، هتكون إيه؟ مش اسمك الحقيقي.',
    'What is something you are looking forward to this week?': 'مستني إيه في الأسبوع ده؟',
    'How is your day going, honestly?': 'يومك ماشي إزاي، بصراحة؟',
    'What is a small win you had recently?': 'إيه أصغر حاجة كسبتها قريب؟',
    'What is your favourite way to spend a quiet evening?': 'أحب طريقة تعمل بيها مساء هادي إيه؟',
    'What is something people usually get wrong about you?': 'الناس بتغلط فيك غالبًا في إيه؟',
    'What made you open this site tonight?': 'إيه اللي خلاك تفتح الموقع ده النهارده؟',
    'What is a thing you are good at that surprises people?': 'إيه الحاجة اللي انت شاطر فيها وبتفاجئ الناس؟',
    'What would you want a stranger to remember about you?': 'نفسك حد غريب يفتكر عنك إيه؟',
  });

  /* ------------------------------------------- stickers + aria labels */
  Object.assign(AR, {
    'Angry': 'غضبان',
    'Cat': 'قطة',
    'Clap': 'تصفيق',
    'Coffee': 'قهوة',
    'Cool': 'كول',
    'Crying': 'بيعيّط',
    'Fire': 'نار',
    'Flower': 'وردة',
    'Ghost': 'شبح',
    'Heart': 'قلب',
    'In love': 'واقع في الحب',
    'Kiss': 'بوسة',
    'Laughing': 'بيضحك',
    'Like': 'إعجاب',
    'Love': 'حب',
    'OK': 'تمام',
    'Party': 'حفلة',
    'Pizza': 'بيتزا',
    'Sad': 'زعلان',
    'Star': 'نجمة',
    'Thinking': 'بيفكر',
    'Thumbs up': 'شاطر',
    'Wave': 'سلام',
    'Wink': 'غمزة',
    'Wow': 'يا سلام',
    'Close stickers': 'اقفل الستيكرز',
    'Close the game': 'اقفل اللعبة',
    'Ice breakers': 'أسئلة للبداية',
    'Question categories': 'أنواع الأسئلة',
    'React to this message': 'ريآكت على الرسالة دي',
    'Reason': 'السبب',
    'Send': 'ابعت',
    'Message': 'رسالة',
    'People connected right now': 'الناس المتصلة دلوقتي',
    'Stranger — home': 'Stranger — الرئيسية',
    'Back to history': 'رجوع للسجل',
  });

  /* ------------------------------------------------- games sheet (new) */
  Object.assign(AR, {
    'Get talking': 'خلينا نتكلم',
    'Quick games': 'ألعاب سريعة',
    'Beat their score': 'اكسر رقمه',
    'Invite them to play': 'اعزمه يلعب',
    'Close games': 'اقفل الألعاب',
    'Two truths and a lie': 'حقيقتين وكدبة',
    '20 questions': '٢٠ سؤال',
    'Emoji story': 'قصة بالإيموجي',
    'Nothing here yet.': 'مفيش حاجة هنا لسه.',
    'Play': 'العب',
  });

  /* -------------------------------------------------- board games (new) */
  Object.assign(AR, {
    'Dots and boxes': 'نقط وخطوط',
    'Sea battle': 'معركة البحر',
    'Find the pairs': 'لاقي الأزواج',
    'Number hunt': 'صيد الأرقام',
    'Your turn — draw a line': 'دورك — ارسم خط',
    'Your shot': 'ضربتك',
    'Their shot': 'ضربته',
    'Flip two cards': 'اقلب كارتين',
    'Your pick': 'اختيارك',
    'Their pick': 'اختياره',
    'Your fleet': 'أسطولك',
    'You won 🎉': 'انت كسبت 🎉',
    'You sank them 🎉': 'غرّقتهم 🎉',
    'They sank you': 'غرّقوك',
  });

  /* ------------------------------------------- score games (new) */
  Object.assign(AR, {
    'Pulse': 'نبض',
    'Pour': 'صب',
    'Quick draw': 'سحب سريع',
    'Stop the clock': 'وقّف الساعة',
    'Halves': 'النص',
    'Dodge line': 'اتجنب الخط',
    'Flash pattern': 'لمعة متكررة',
    'Bounce shot': 'طلقة مرتدة',
    'Your turn — play it': 'دورك — العبها',
    'They are playing…': 'هو بيلعب…',
    'You go first.': 'انت الأول.',
    'Start': 'ابدأ',
    'Stop': 'وقّف',
    'Lock it in': 'ثبّتها',
    'Done': 'خلص',
    'They beat it.': 'هو كسر رقمك.',
    'Your number holds.': 'رقمك صمد.',
    'Same number — nobody takes the round.': 'نفس الرقم — محدش خد الجولة.',
    'Tap when the marker is in the light. Five taps.': 'دوس لما العلامة تبقى في النور. خمس دوسات.',
    'Hold to pour. Let go at the line.': 'اضغط تصب. سيب عند الخط.',
    'Tap the moment it says DRAW.': 'دوس أول ما يظهر DRAW.',
    'No timer on screen. Count in your head.': 'مفيش عداد على الشاشة. عد في دماغك.',
    'Tap where half of the bar is.': 'دوس عند نص الشريط.',
    'Tap to jump the line. One miss ends it.': 'دوس تنط فوق الخط. أول غلطة تخلص.',
    'Watch the pattern, then tap it back.': 'بص على الترتيب وكرره.',
    'Tap to stop the power. Land on the ring.': 'دوس توقف القوة. نزّل على الحلقة.',
    'Wait for it…': 'استنى…',
    'DRAW!': 'دوس!',
    'Too soon': 'بدري',
    'You moved before DRAW.': 'دوست قبل الإشارة.',
    'Lightning': 'برق',
    'Quick': 'سريع',
    'Slow hand': 'إيدك تقيلة',
    'Counting…': 'بيعد…',
    'Stop at exactly 10.00s': 'وقّفه عند 10.00 ثانية بالظبط',
    'Tap the bar first.': 'دوس على الشريط الأول.',
    'Perfect half': 'نص مضبوط',
    'Dead on': 'بالظبط',
    'Bullseye': 'في النص',
    'Watch…': 'بص…',
    'Missed the first one': 'غلطت من أول واحدة',
    'Dots and boxes board': 'بوردة نقط وخطوط',
    'The server restarted. You are back with the same person — the old messages are gone.':
      'الموقع اتعمله restart. رجعت لنفس الشخص — الرسايل القديمة ضاعت.',
    'Back in the same chat.': 'رجعت لنفس الشات.',
    'They are back.': 'هو رجع.',
    'Getting you back to the same person…': 'بنجهزك ترجع لنفس الشخص…',
    'That chat ended when the server restarted. Press Start to meet someone new.':
      'الشات ده خلص لما الموقع اتعمله restart. دوس ابدأ تقابل حد جديد.',
    'Terms and privacy': 'الشروط والخصوصية',
    'What is kept, and for how long.': 'إيه اللي بيتحفظ، وقد إيه.',
    'Read': 'اقرا',
    'What this is': 'إيه ده',
    'A free chat that pairs you with a random stranger. No account, no profile, no sign-up. Using it means you agree to what is written on this page.':
      'شات مجاني بيوصّلك بحد غريب عشوائي. مفيش حساب ولا بروفايل ولا تسجيل. استخدامك للموقع معناه إنك موافق على اللي مكتوب في الصفحة دي.',
    'What stays in your browser': 'إيه اللي بيفضل في متصفحك',
    'An anonymous id, your settings (language, country filter, sound, theme), your friends, your last chats for 7 days, and your passport counts. Clearing your browser data erases all of it. None of it is uploaded.':
      'هوية مجهولة، وإعداداتك (اللغة، فلتر البلد، الصوت، الثيم)، وأصحابك، وآخر شاتاتك لمدة ٧ أيام، وعدّاد الباسبور. لو مسحت بيانات المتصفح كله بيروح. ومفيش حاجة من دي بتترفع.',
    'What the server holds, and for how long': 'إيه اللي السيرفر بيحتفظ بيه، وقد إيه',
    'Your open connection, your country (looked up from your IP; the IP itself is never shown to anyone), the messages of a chat that is happening now (the last 200, only until the chat ends), and the last 200 reports. Nothing is written to a database or a disk, and a restart erases everything — that is why a chat can end when the site is updated.':
      'اتصالك المفتوح، وبلدك (بيتحدد من الـ IP، والـ IP نفسه مبيتبعتش لأي حد)، ورسايل الشات اللي شغال دلوقتي (آخر ٢٠٠ رسالة، وبيختفوا أول ما الشات يخلص)، وآخر ٢٠٠ بلاغ. مفيش أي حاجة بتتكتب في قاعدة بيانات ولا على ديسك، وأي restart بيمسح كل حاجة — عشان كده الشات ممكن يخلص لما الموقع يتحدّث.',
    'Photos': 'الصور',
    'A photo you send goes to the other person and is not kept on the server. It disappears with the chat. Photos are limited to 700 KB each and 10 per chat.':
      'الصورة اللي بتبعتها بتروح للطرف التاني ومش بتتحفظ على السيرفر، وبتختفي مع الشات. الحد ٧٠٠ كيلو للصورة و١٠ صور في الشات.',
    'Reports and blocks': 'البلاغات والحجب',
    'When you report someone they are disconnected, and you will not be matched with them again in this session. If several different people report the same person, that person is blocked automatically. The owner of the site reads the reports.':
      'لما تبلّغ عن حد بيتفصل على طول، ومش هتتقابلوا تاني في الجلسة دي. ولو كذا حد مختلف بلّغ عن نفس الشخص، بيتحجب أوتوماتيك. وصاحب الموقع بيقرا البلاغات.',
    'Your side of it': 'اللي عليك',
    'Be decent. No harassment, no threats, no illegal content, no spam. You must be old enough to use a site like this where you live. Breaking this can end your chat and get you blocked.':
      'اتعامل باحترام. مفيش تحرش ولا تهديد ولا محتوى غير قانوني ولا سبام. ولازم تكون في السن اللي يسمحلك تستخدم موقع زي ده في بلدك. مخالفة ده ممكن تقفل شاتك وتتحجب.',
    'What this site does not do': 'اللي الموقع مش بيعمله',
    'No ads, no selling data, no tracking pixels. The hosting provider keeps ordinary server logs.':
      'مفيش إعلانات، ولا بيع بيانات، ولا تتبع. شركة الاستضافة بتحتفظ بسجلات سيرفر عادية.',
    'Reaching the owner': 'الوصول لصاحب الموقع',
    'A report from inside a chat is the way to reach the owner of this site.':
      'البلاغ من جوه الشات هو الطريقة الوحيدة للوصول لصاحب الموقع.',
    'This connection was blocked after several reports. It cannot be matched again today.':
      'الاتصال ده اتحجب بعد كذا بلاغ. مش هيتطابق تاني النهارده.',
  });

  /* Strings with numbers or names inside: matched by shape, not exactly. */
  const RULES = [
    [/^(\d+) online$/, (m, n) => `${n} متصلين`],
    [/^(\d+) people online right now$/, (m, n) => `${n} شخص أونلاين دلوقتي`],
    [/^(\d+) connected · (\d+) waiting$/, (m, a, b) => `${a} متصل · ${b} مستني`],
    [/^Last seen (.+)$/, (m, t) => `آخر ظهور ${t}`],
    [/^(\d+) min ago$/, (m, n) => `من ${n} دقيقة`],
    [/^(\d+)m ago$/, (m, n) => `من ${n} دقيقة`],
    [/^(\d+) h ago$/, (m, n) => `من ${n} ساعة`],
    [/^(\d+)h ago$/, (m, n) => `من ${n} ساعة`],
    [/^yesterday$/, () => 'امبارح'],
    [/^(\d+)d ago$/, (m, n) => `من ${n} يوم`],
    [/^(\d+) \/ (\d+)$/, (m, a, b) => `${a} / ${b}`],
    [/^Keep it under (\d+) characters\.$/, (m, n) => `خليها أقل من ${n} حرف.`],
    [/^Your stranger is from (.+)$/, (m, c) => `اللي بتكلمه من ${c}`],
    [/^People from (.+)$/, (m, c) => `ناس من ${c}`],
    [/^(\d+) countries · (\d+) days in a row$/, (m, a, b) => `${a} بلدان · ${b} أيام ورا بعض`],
    [/^(\d+) countries$/, (m, a) => `${a} بلدان`],
    [/^(\d+) days in a row$/, (m, a) => `${a} أيام ورا بعض`],
    [/^(\d+) chats?$/, (m, a) => `${a} شات`],
    [/^You both like (.+)\.$/, (m, list) => `انتوا الاتنين بتحبوا ${list}.`],
    [/^(\d+) of (\d+)$/, (m, a, b) => `${a} من ${b}`],
    [/^(\d+) of (\d+) pairs$/, (m, a, b) => `${a} من ${b} أزواج`],
    [/^You scored (\d+)\. Beat it\.$/, (m, n) => `انت جبت ${n}. اكسرها.`],
    [/^You scored (\d+)\. Waiting for them…$/, (m, n) => `انت جبت ${n}. مستنيينه…`],
    [/^You scored (\d+)\. They are playing…$/, (m, n) => `انت جبت ${n}. هو بيلعب…`],
    [/^They scored (\d+)\. Beat it\.$/, (m, n) => `هو جاب ${n}. اكسرها.`],
    [/^You (\d+) — (\d+) Them$/, (m, a, b) => `انت ${a} — هو ${b}`],
    [/^Find (\d+)$/, (m, n) => `هات ${n}`],
    [/^(\d+) left$/, (m, n) => `فاضل ${n}`],
    [/^Their sea · (\d+) left$/, (m, n) => `بحرهم · فاضل ${n}`],
    [/^Boxes: you (\d+) — them (\d+)$/, (m, a, b) => `المربعات: انت ${a} — هو ${b}`],
    [/^Found: you (\d+) — them (\d+)$/, (m, a, b) => `لقيت: انت ${a} — هو ${b}`],
    [/^Round (\d+) · you (\d+) — them (\d+)$/, (m, r, a, b) => `الجولة ${r} · انت ${a} — هو ${b}`],
    [/^(\d+) ms$/, (m, n) => `${n} مللي ثانية`],
    [/^(\d+)\.(\d+)s$/, (m, a, b) => `${a}.${b} ث`],
    [/^Late by (\d+)\.(\d+)s$/, (m, a, b) => `متأخر ${a}.${b} ث`],
    [/^Early by (\d+)\.(\d+)s$/, (m, a, b) => `بدري ${a}.${b} ث`],
    [/^(\d+)% — lock it in$/, (m, n) => `${n}% — ثبّتها`],
    [/^(\d+)% off$/, (m, n) => `فارق ${n}%`],
    [/^(\d+) off$/, (m, n) => `فارق ${n}`],
    [/^(\d+) dodged$/, (m, n) => `اتجنبت ${n}`],
    [/^1 dodge$/, () => 'نطة واحدة'],
    [/^Repeat (\d+)$/, (m, n) => `كرر ${n}`],
    [/^You got (\d+) in a row$/, (m, n) => `عملت ${n} ورا بعض`],
    [/^1 country · 1 day in a row$/, () => 'بلد واحد · يوم واحد ورا بعض'],
    [/^Invite sent — waiting for them to accept the (.+)\.$/, (m, g) => `الدعوة اتبعتت — مستنيينه يقبل ${g}.`],
    [/^They lost connection — giving them (\d+) seconds to come back\.$/, (m, n) => `اتصاله قطع — بنستناه ${n} ثانية يرجع.`],
  ];

  const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];

  const origText = new WeakMap();     // text node -> English
  const origAttr = new WeakMap();     // element -> { attr: English }
  const missing = new Set();
  let lang = 'en';
  let countryResolver = null;
  let observer = null;
  let scheduled = false;

  function arabicFor(key) {
    if (Object.prototype.hasOwnProperty.call(AR, key)) return AR[key];
    for (const [re, fn] of RULES) {
      const m = re.exec(key);
      if (m) return fn(...m);
    }
    // أسماء البلاد: بتتترجم من الأبلكيشن (Intl.DisplayNames بالعربي)
    if (countryResolver) {
      const name = countryResolver(key);
      if (name) return name;
    }
    return undefined;
  }

  function renderTextNode(n) {
    const raw = n.nodeValue;
    if (raw == null) return;
    const key = raw.trim();
    if (!key) return;
    if (!origText.has(n)) origText.set(n, raw);
    const en = origText.get(n);
    if (lang !== 'ar') {
      if (n.nodeValue !== en) n.nodeValue = en;
      return;
    }
    const enKey = en.trim();
    const hit = arabicFor(enKey);
    if (hit === undefined) {
      if (/[A-Za-z]/.test(enKey)) missing.add(enKey);
      if (n.nodeValue !== en) n.nodeValue = en;
      return;
    }
    const next = en.replace(enKey, hit);
    if (n.nodeValue !== next) n.nodeValue = next;
  }

  function renderAttr(el, attr) {
    const cur = el.getAttribute(attr);
    if (cur == null) return;
    let store = origAttr.get(el);
    if (!store) { store = {}; origAttr.set(el, store); }
    if (store[attr] === undefined) store[attr] = cur;
    const en = store[attr];
    if (lang !== 'ar') {
      if (cur !== en) el.setAttribute(attr, en);
      return;
    }
    const hit = arabicFor(en.trim());
    if (hit === undefined) {
      if (/[A-Za-z]/.test(en)) missing.add(en.trim());
      if (cur !== en) el.setAttribute(attr, en);
      return;
    }
    const next = en.replace(en.trim(), hit);
    if (cur !== next) el.setAttribute(attr, next);
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { renderTextNode(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9) return;
    const scope = root.nodeType === 9 ? document.body : root;

    // attributes first (placeholders, titles, aria-labels) on every element
    if (scope.nodeType === 1) {
      for (const a of ATTRS) if (scope.hasAttribute(a)) renderAttr(scope, a);
    }
    const elements = document.createTreeWalker(scope, NodeFilter.SHOW_ELEMENT);
    while (elements.nextNode()) {
      const el = elements.currentNode;
      for (const a of ATTRS) if (el.hasAttribute(a)) renderAttr(el, a);
    }

    const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const p = node.parentElement;
        if (!p) return NodeFilter.FILTER_REJECT;
        const tag = p.tagName;
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA') return NodeFilter.FILTER_REJECT;
        // رسايل الناس نفسها مش بنترجمها — بنترجم واجهة الموقع بس
        if (p.closest && p.closest('.bubble')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const n of nodes) renderTextNode(n);
  }

  function pass() {
    scheduled = false;
    walk(document.body);
    if (lang === 'ar') document.title = 'Stranger — غريبين، وتواصل من غير توقع.';
    else document.title = 'Stranger — Two strangers. One unexpected connection.';
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(pass);
  }

  function setLang(next) {
    lang = next === 'ar' ? 'ar' : 'en';
    const html = document.documentElement;
    html.setAttribute('lang', lang);
    html.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    html.classList.toggle('is-ar', lang === 'ar');
    pass();
    if (lang === 'ar' && !observer) {
      observer = new MutationObserver(schedule);
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ATTRS,
      });
    }
  }

  window.I18N = {
    setLang,
    setCountryResolver(fn) { countryResolver = fn; },
    refresh: schedule,
    get lang() { return lang; },
    missing: () => Array.from(missing).sort(),
  };
})();
