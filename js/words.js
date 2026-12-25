// Every word the app shows. Pairs are [Hindi, English]. Change words here and nowhere else.
import { dayOf, msOf, weekday, clock12, clockShort, DAY } from './time.js';
import { resultOf } from './reply.js';

const calls = (n) => n + (n === 1 ? ' call' : ' calls');
export const partOfDay = (clock) => { const h = +clock.slice(0, 2); return h < 12 ? 'morning' : h < 16 ? 'noon' : h < 20 ? 'evening' : 'night'; };
export const PART = { morning: 'सुबह', noon: 'दोपहर', evening: 'शाम', night: 'रात' };
const DAYS = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'], DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'], MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// Dates are always words, never "24-12". A day is text like "2026-12-24".
const at = (day) => msOf(day + ' 00:00'), away = (day, today) => Math.round((at(day) - at(today)) / DAY);
/** 24 दिसंबर / 24 December */
export const dateWords = (day) => [+day.slice(8, 10) + ' ' + MONTHS[day.slice(5, 7) - 1], +day.slice(8, 10) + ' ' + MONTHS_EN[day.slice(5, 7) - 1]];
export const fullDate = (day) => { const [hi, en] = dateWords(day), n = weekday(at(day)); return [DAYS[n] + ', ' + hi, DAYS_EN[n] + ', ' + en]; };
/** How people say a day: आज, कल, परसों, गुरुवार को, 24 दिसंबर को. */
function dayWords(day, today) {
  const n = away(day, today), far = Math.abs(n), name = weekday(at(day)), [hi, en] = dateWords(day);
  if (n === 0) return ['आज', 'today'];
  if (far === 1) return ['कल', n < 0 ? 'yesterday' : 'tomorrow'];
  if (far === 2) return ['परसों', 'on ' + DAYS_EN[name]];
  return far < 7 ? [DAYS[name] + ' को', 'on ' + DAYS_EN[name]] : [hi + ' को', 'on ' + en];
}
const start = (s) => s[0].toUpperCase() + s.slice(1);
const oClock = (clock) => `${PART[partOfDay(clock)]} ${clockShort(clock).replace(/ .M/, '')} बजे`;
/** Dates inside words from the tracker, "23-12-2026" or "25-12 3:30 PM", also become words. */
export const inWords = (text) => text.replace(/\b(0[1-9]|[12]\d|3[01])[-/](0[1-9]|1[0-2])(?:[-/](20\d\d))?\b/g, (m, d, mo, y) => `${+d} ${MONTHS_EN[mo - 1]}${y ? ' ' + y : ''}`);
// The last thing that happened, as short as people say it. A result that is not here is shown by its name.
const HAPPENED = {
  'Did not pick': (hi, en) => [`${hi} नहीं उठाया`, `No answer ${en}`], 'Call back later': (hi, en) => [`${hi} बाद में कॉल करने को कहा`, `${start(en)} they said call later`],
  'Share biodata': (hi, en) => [`${hi} बायोडाटा माँगा`, `Asked for biodata ${en}`], 'Not interested': (hi, en) => [`${hi} मना किया`, `Said no ${en}`],
  'Not good profile': (hi, en) => [`${hi} हमें ठीक नहीं लगा`, `Not right for us ${en}`], 'Wrong number': (hi, en) => [`${hi} गलत नंबर निकला`, `Wrong number ${en}`]
};
/** "बायोडाटा भेजें / Share biodata" */
export const said = (data, name) => { const { hindi } = resultOf(data, name); return hindi ? hindi + ' / ' + name : name; };

export const W = {
  app: 'मम्मी की कॉल डायरी', hello: 'नमस्ते मम्मी',
  back: ['वापस', 'Back'], save: ['सेव करें', 'Save'], yes: ['हाँ', 'Yes'], no: ['नहीं', 'No'], tryAgain: ['फिर से कोशिश करें', 'Try again'],
  opening: ['खुल रहा है, थोड़ा रुकें...', 'Opening, please wait...'],

  // First page
  goalTitle: ['आज का लक्ष्य', "Today's goal"],
  goalBy: (p) => [`${oClock(p.goalTime)} तक ${p.goal} कॉल`, `${calls(p.goal)} by ${clockShort(p.goalTime)}`],
  goalNow(p) {
    const left = Math.max(0, p.goal - p.callsInTime), money = p.reward ? '₹' + p.reward : '';
    if (p.wonToday) return ['लक्ष्य पूरा!' + (money && ` ${money} जीते`), 'Goal done!' + (money && ` You won ${money}`)];
    if (p.reached) return [`${p.goal} कॉल पूरी! सेव होना बाकी`, `All ${calls(p.goal)} made, waiting to save`];
    if (!p.inTime) return W.today(p);
    return [`${left} कॉल और, फिर ${money ? money + ' आपके' : 'लक्ष्य पूरा'}`, `${left} more ${left === 1 ? 'call' : 'calls'} to ${money ? 'win ' + money : 'reach the goal'}`];
  },
  today: (p) => [`आज ${p.callsToday} कॉल`, `${calls(p.callsToday)} today`],
  streak: (n) => [`${n} दिन लगातार`, n === 1 ? '1 day in a row' : `${n} days in a row`],
  month: (n) => [`इस महीने ₹${n}`, 'Won this month'],
  callAgain: ['इन्हें फिर से कॉल करें', 'Call these again'], owed: ['बायोडाटा भेजना बाकी', 'Biodata still to send'], calledMe: ['इनका फ़ोन आया था', 'They called me'],
  nobodyNow: ['अभी किसी को कॉल नहीं करना है', 'No one to call right now'], nobody: ['अभी कॉल करने के लिए कोई प्रोफ़ाइल नहीं है', 'There are no profiles to call yet'],
  details: ['ऐप की जानकारी', 'App details'],
  siteNote(site, again, fresh) {
    if (site.problem) return 'अपने बेटे को बताएँ\nNeeds a fix, tell your son';
    if (again + fresh) return 'कॉल बाकी / left' + (again ? `\n${again} फिर से / call again` : '') + (fresh ? `\n${fresh} नई / new` : '');
    if (site.count) return 'सब हो गया / All done';
    return site.hidden ? `${site.hidden} के नंबर छिपे हैं\n${site.hidden} ${site.hidden === 1 ? 'number' : 'numbers'} hidden` : 'अभी कोई नहीं / No one yet';
  },

  // Lists
  listAgain: 'फिर से कॉल / Call again', listCalled: 'फ़ोन आया', whoCalled: ['किसका फ़ोन आया था?', 'Who called you?'], empty: ['यहाँ कोई कॉल बाकी नहीं', 'No calls left here'],
  /** What to do about her now, or what happened last. */
  tag(g, w, data) {
    if (g.stands === 'new') return ['नई', 'New'];
    if (g.stands === 'before') return ['पहले बात हुई', 'Called before'];
    if (g.stands === 'wrote') return ['WhatsApp भेजा, जवाब का इंतज़ार', 'WhatsApp sent, waiting for reply'];
    if (g.writeNow) return [`${g.notPicked} बार नहीं उठाया, अब WhatsApp करें`, `Did not pick ${g.notPicked} times, send WhatsApp now`];
    if (g.does === 'later' && g.callAgainAt) {
      const day = g.callAgainAt.slice(0, 10), clock = g.callAgainAt.slice(11, 16), [hi, en] = dayWords(day, w.today), was = day < w.today;
      return [`${hi.replace(/ को$/, '')} ${oClock(clock)} कॉल करनी ${was ? 'थी' : 'है'}`, `${was ? 'Was due' : 'Call'} ${en}, ${clockShort(clock)}`];
    }
    return W.lastCall(g, w, data);
  },
  /** "कल नहीं उठाया / No answer yesterday" */
  lastCall(g, w, data) {
    if (g.stands === 'wrote') { const [hi, en] = dayWords(g.whatsappSentAt.slice(0, 10), w.today); return [`${hi} WhatsApp भेजा`, `WhatsApp sent ${en}`]; }
    if (!g.last) return g.stands === 'before' ? ['पहले बात हुई', 'Called before'] : ['पहली कॉल', 'First call'];
    const r = resultOf(data, g.last.result), [hi, en] = g.last.at ? dayWords(g.last.at.slice(0, 10), w.today) : ['पहले', 'before'];
    return Object.hasOwn(HAPPENED, r.result) ? HAPPENED[r.result](hi, en) : [`${hi}: ${r.hindi || r.result}`, `${r.result} ${en}`];
  },

  // Her page
  years: (age) => /^\d+$/.test(age) ? age + ' years' : age,
  facts: { age: ['उम्र, शहर', 'Age, city'], community: ['जाति', 'Community'], native: ['गाँव, गोत्र', 'Native'], education: ['पढ़ाई', 'Education'], job: ['नौकरी', 'Job'], parents: ['माता-पिता', 'Parents'], siblings: ['भाई-बहन', 'Siblings'], status: ['स्थिति', 'Status'], earlier: ['पिछली बात', 'Earlier calls'] },
  father: 'Father: ', mother: 'Mother: ',
  manglik: (m) => /^no$/i.test(m) ? 'not manglik' : /^yes$/i.test(m) ? 'manglik' : m && !/mangl/i.test(m) ? 'Manglik: ' + m : m,
  madeByHerself: 'लड़की ने खुद बनाई, नंबर उसका हो सकता है / Made by herself, may be her number', madeByParents: 'माता-पिता ने बनाई / Made by parents', madeBy: (x) => 'प्रोफ़ाइल बनाई / Made by: ' + x,
  call: 'कॉल करें / Call', chat: ['WhatsApp', 'खोलें / Open'], chatCall: 'WhatsApp कॉल / Call', phoneCall: ['फ़ोन कॉल', 'Phone call'], abroad: 'विदेश',

  // What happened
  happened: ['क्या बात हुई?', 'What happened in the conversation?'], theyCalled: 'उनका फ़ोन आया / They called you', theyWrote: 'उनका फ़ोन या मैसेज आया / They called or messaged', youCalled: (n) => 'आपने कॉल की / You called ' + n,
  already: 'यह कॉल दूसरे फ़ोन पर नोट हो चुकी है / Already noted on your other phone',
  remark: ['टिप्पणी', 'Remark'], remarkHint: 'क्या बात हुई, यहाँ दिखेगा / Your words show here', clear: '✕ मिटाएँ / Clear', bringBack: 'मिटाया हुआ वापस लाएँ / Bring back',
  speak: ['माइक दबाकर रखें और बताएँ कि क्या बात हुई', 'Hold the mic and say what happened'], speakAgain: ['और बोलना हो तो दबाकर रखें', 'Speak again: hold the mic'],
  listening: ['सुन रहे हैं... हो गया तो छोड़ दें', 'Listening... let go when done'], listeningTap: ['सुन रहे हैं... हो गया तो दबाएँ', 'Listening... tap when done'], writing: ['लिख रहे हैं...', 'Writing...'],
  micOn: ['पहले माइक चालू करें', 'Turn on the mic first'],
  needChrome: 'बोलकर लिखने के लिए यह ऐप Chrome में खोलें / To speak, open this app in Chrome', noVoice: 'बोलकर लिखना अभी नहीं चल रहा। ऊपर चुनकर सेव करें। / Voice typing is not working. Pick above and save.',
  mic: {
    'not-allowed': 'माइक की अनुमति नहीं है। फ़ोन की सेटिंग में Chrome को माइक की अनुमति दें। / The mic is not allowed. Allow the microphone for Chrome in the phone settings.',
    'service-not-allowed': 'फ़ोन ने बोलकर लिखना रोका है। Chrome की सेटिंग देखें। / The phone has blocked voice typing. Check the Chrome settings.',
    'no-speech': 'कुछ सुनाई नहीं दिया। फिर से बोलें। / Nothing was heard. Please speak again.', network: 'बोलकर लिखने के लिए इंटरनेट चाहिए। / Speaking needs internet.', 'audio-capture': 'माइक नहीं मिला। / No microphone was found.'
  },
  finishSpeaking: ['पहले बोलना पूरा करें', 'Finish speaking'], pickOne: ['ऊपर एक चुनें', 'Pick one above'], nextTime: 'आगे: दिन और समय / Next',
  notMade: ['मैंने कॉल नहीं की', 'I did not make this call'], notCalled: ['इनका फ़ोन नहीं आया', 'They did not call'],

  // Call when
  when: ['कब कॉल करें?', 'Call when?'], whichDay: ['किस दिन', 'Which day'], whatTime: ['किस समय', 'What time'],
  day: (d) => { const [hi, en] = d.sunday ? ['रविवार', 'Sunday'] : [['आज', 'Today'], ['कल', 'Tomorrow'], ['परसों', 'In 2 days'], ['3 दिन बाद', 'In 3 days']][d.n], [, en2] = dateWords(d.date); return [hi, `${en}\n${en2}`]; },
  time: (clock) => [PART[partOfDay(clock)], clockShort(clock)],
  onClock: ['घड़ी से समय चुनें', 'Choose on the clock'], chosen: ['चुना हुआ समय', 'Chosen time'], past: ['यह समय आज निकल चुका है। बाद का समय चुनें।', 'This time has already passed today. Choose a later time.'],
  missing: { day: ['दिन चुनें', 'Pick a day'], time: ['समय चुनें', 'Pick a time'], past: ['समय निकल चुका है', 'Time has passed'] },

  // Well done
  wow: 'वाह मम्मी!', wellDone: 'शाबाश मम्मी!', flower: 'एक और फूल मिला / You earned a flower', noted: 'कॉल नोट हो गई / Call noted',
  saved: '✓ सेव हो गया / Saved', saving: 'सेव हो रहा है... / Saving...', safeHere: 'फ़ोन में सुरक्षित, बाद में सेव होगा / Safe on the phone, will be saved later',
  allWrong: (first, n, data) => [first + (n === 1 ? ' का नंबर गलत निकला।' : n === 2 ? ' के दोनों नंबर गलत निकले।' : ' के सभी नंबर गलत निकले।') + ` अब ये ${data?.sonHindi || data?.son || 'आपके बेटे'} की लिस्ट में जाएँगी। आपको और कुछ नहीं करना है।`,
    (n === 1 ? `${first}'s number is wrong.` : `${n === 2 ? 'Both' : 'All'} of ${first}'s numbers are wrong.`) + ` She now goes to ${data?.son || 'your son'}'s list. You don't need to do anything more.`],
  bioReady: ['मैसेज, बायोडाटा और फ़ोटो तैयार हैं', 'Message, biodata and photos are ready'], sendBio: ['WhatsApp पर भेजें', 'Send on WhatsApp'], bioNotReady: ['बायोडाटा का मैसेज अभी तैयार नहीं है। अपने बेटे को बताएँ।', 'The biodata message is not ready yet. Please tell your son.'],
  nextFamily: ['अगला परिवार', 'Next family'], otherNumber: ['दूसरा नंबर आज़माएँ', 'Try her other number'], nextGirl: ['अगली प्रोफ़ाइल', 'Next profile'], goHome: ['होम पर जाएँ', 'Go home'],

  // WhatsApp message
  message: 'यह मैसेज जाएगा', messageTo: (g) => 'This message will go to ' + g.name + (g.madeByHerself ? '' : "'s parents"), openChat: ['WhatsApp खोलें', 'Open WhatsApp, then press send'], sendWhatsapp: ['WhatsApp भेजें', 'Send WhatsApp'],
  yours: (g) => g.madeByHerself ? 'your' : "your daughter's",
  didSend: ['मैसेज भेज दिया?', 'Did you send the message?'], yesSent: ['हाँ, भेज दिया', 'Yes, sent'], openAgain: ['नहीं, फिर से खोलें', 'No, open it again'],

  // Opening questions
  questions: ['क्या इनका फ़ोन आया?', 'Did they call back?'], questionsLeft: (all, n) => [`${all} में से ${n} बाकी`, `${n} of ${all} left`],
  seeProfile: ['पूरी प्रोफ़ाइल देखें', 'See full profile'], backToQuestions: ['सवाल पर वापस', 'Back to the question'],
  didCall: (g) => g.wrote ? ['क्या ' + g.first + (g.madeByHerself ? ' का फ़ोन या मैसेज आया?' : ' के माता-पिता का फ़ोन या मैसेज आया?'), 'Did ' + g.first + (g.madeByHerself ? ' call or message?' : "'s parents call or message?")] : ['क्या ' + g.first + (g.madeByHerself ? ' का फ़ोन आया?' : ' के माता-पिता का फ़ोन आया?'), 'Did ' + g.first + (g.madeByHerself ? ' call?' : "'s parents call?")],
  answersLeft: (n) => [`${n} जवाब बाकी`, `${n} left to answer`], goOn: ['आगे', 'Continue'],

  // Details and signing out
  allSaved: 'सब कुछ सेव है / Everything is saved', toSave: (n) => n + ' सेव होना बाकी / waiting to save', version: (v) => 'Version ' + v,
  signOut: ['साइन आउट', 'Sign out'], sureOut: ['साइन आउट करें?', 'Sign out?'], outMeans: ['इस फ़ोन से सारी प्रोफ़ाइल हट जाएँगी। शीट में सब रहेगा।', 'All profiles will be cleared from this phone. The tracker keeps everything.'], stay: ['नहीं, वापस जाएँ', 'No, go back'], yesOut: ['हाँ, साइन आउट', 'Yes, sign out'],
  outCall: 'पहले अधूरी कॉल पूरी करें। / Finish the open call first.', outWait: 'थोड़ा रुकें... / Please wait...', outNo: 'कुछ बातें अभी सेव नहीं हुईं, इसलिए साइन आउट नहीं हुआ। इंटरनेट चालू करके फिर से कोशिश करें।\nNot signed out: something is still waiting to save. Turn on the internet and try again.',

  // Signing in
  signEnded: ['साइन इन का समय पूरा हो गया। फिर से साइन इन करें।', 'Your sign-in has ended. Please sign in again.'], signCheck: ['थोड़ा रुकें, जाँच हो रही है...', 'Please wait, checking...'],
  signOffline: ['इंटरनेट नहीं है। इंटरनेट चालू करें और फिर से दबाएँ।', 'No internet. Turn it on and press again.'], signFailed: ['साइन इन नहीं हुआ। बटन फिर से दबाएँ।', 'Sign-in did not work. Please press the button again.'],
  safeCalls: (n) => `${n} कॉल इस फ़ोन में सुरक्षित, बाद में सेव होंगी / ${calls(n)} safe on this phone, will be saved later`,

  // Full-page notices: title, what to do, button
  notice: {
    wrong: [['यह सही Google अकाउंट नहीं है', 'This is not the right Google account'], ['दूसरा अकाउंट चुनें। समझ न आए तो अपने बेटे को बताएँ।', 'Choose the other account. If you are not sure, tell your son.'], ['दूसरा अकाउंट चुनें', 'Choose another account']],
    offline: [['इंटरनेट नहीं है', 'No internet'], ['इंटरनेट चालू करें, फिर नीचे दबाएँ।', 'Turn on the internet, then press below.']],
    paused: [['ऐप अभी बंद है', 'The app is paused'], ['अपने बेटे को बताएँ। थोड़ी देर बाद फिर से कोशिश करें।', 'Please tell your son. Try again after some time.']],
    busy: [['अभी जवाब नहीं आया', 'No answer just now'], ['एक मिनट बाद नीचे दबाएँ।', 'Press below after a minute.']],
    setup: [['शीट में कुछ ठीक करना है', 'The tracker needs a small fix'], ['अपने बेटे को बताएँ।', 'Please tell your son.']],
    empty: [['ऐप अभी तैयार नहीं है', 'The app is not set up yet'], ['अपने बेटे को बताएँ।', 'Please tell your son.']]
  },
  broken: [['यह पेज अभी नहीं खुल रहा', 'This page is not opening just now'], ['जो आपने लिखा वह सुरक्षित है। अपने बेटे को बताएँ।', 'What you entered is safe. Please tell your son.']],

  // The line at the top
  bar: {
    full: ['फ़ोन में जगह नहीं है। सेव होने तक ऐप बंद न करें।', 'The phone is full. Do not close the app until everything is saved.'],
    waiting(n, why) {
      const [hi, en] = { offline: ['इंटरनेट आते ही अपने आप सेव होगा।', 'It will save by itself when the internet is back.'], fix: ['फ़ोन में सुरक्षित है। अपने बेटे को बताएँ।', 'It is safe on the phone. Please tell your son.'], sign: ['साइन इन के बाद सेव होगा।', 'It will save after you sign in.'] }[why] || ['अपने आप सेव होगा।', 'It will save by itself.'];
      return [(n ? n + ' कॉल सेव होना बाकी। ' : 'कुछ जवाब सेव होना बाकी। ') + hi, (n ? calls(n) : 'Some answers') + ' waiting to save. ' + en];
    },
    signSoon: ['इसके बाद फिर से साइन इन करना होगा।', 'You will need to sign in again after this.'],
    offline: ['इंटरनेट नहीं है। पिछली लिस्ट दिख रही है।', 'No internet. This is the last list.'], busy: ['अभी जवाब नहीं आया। पिछली लिस्ट दिख रही है।', 'No answer just now. This is the last list.'], fix: ['ऐप में कुछ ठीक करना है। अपने बेटे को बताएँ।', 'The app needs a fix. Please tell your son.'],
    others: (n) => [`दूसरे अकाउंट की ${n} कॉल सेव होना बाकी। उस अकाउंट से साइन इन करें।`, `${calls(n)} from the other account waiting. Sign in with that account.`],
    old: ['नया ऐप आ गया है। ऐप बंद करके फिर खोलें।', 'There is a new app. Please close it and open it again.'],
    part: ['ऐप का एक हिस्सा नहीं चल रहा। कॉल और सेव हो जाएँगे। अपने बेटे को बताएँ।', 'One part of the app is not working. You can still call and save. Please tell your son.']
  },
  demo: { name: ['नमूना ऐप, सब बनावटी है', 'Sample app, everything is made up'], again: 'Start again', later: 'Open 3 hours later', call: (n) => `नमूना: यहाँ फ़ोन खुलता और ${n} पर कॉल लगती\nSample: the phone would open and call ${n}`, chat: (n) => `नमूना: यहाँ ${n} का WhatsApp खुलता\nSample: WhatsApp would open for ${n}`, message: (n) => `नमूना: यह मैसेज ${n} के WhatsApp में खुलता\nSample: this message would open in WhatsApp for ${n}` },
  elsewhere: 'यह कॉल दूसरे फ़ोन पर नोट हो चुकी है।\nThis call was already noted on your other phone.', second: 'यह कॉल दूसरे फ़ोन से पहले ही नोट थी। दोनों बातें रख ली गई हैं।\nThis call was already noted on your other phone. Both notes are kept.'
};
