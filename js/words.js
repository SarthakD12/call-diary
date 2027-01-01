// Every word the app shows. Pairs are [Hindi, English]. Change words here and nowhere else.
import { dayOf, msOf, weekday, clock12, clockOf, clockShort, DAY } from './time.js';
import { atIST } from './flow.js';
import { resultOf } from './reply.js';
import { noRequests, typed } from './rules.js';

/** Who the family is, by who made the profile: herself, her parents, a brother or sister, or someone else. */
const maker = (g) => g.madeByHerself ? 'self' : !g.madeBy || /parent|father|mother|guardian/i.test(g.madeBy) ? 'parents' : /brother|sister|sibling/i.test(g.madeBy) ? 'sister' : 'family';
const theirs = (g) => ({ self: ['', ''], parents: [' के माता\u2011पिता', "'s parents"] })[maker(g)] || [' के घर वालों', "'s family"];

const calls = (n) => n + (n === 1 ? ' call' : ' calls');
export const partOfDay = (clock) => { const h = +clock.slice(0, 2); return h < 4 ? 'night' : h < 12 ? 'morning' : h < 16 ? 'noon' : h < 20 ? 'evening' : 'night'; };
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
const RESULT_HI = { 'Not interested': 'उन्होंने मना किया', 'Not good profile': 'हमें रिश्ता ठीक नहीं लगा', 'Wrong number': 'गलत नंबर', 'Share biodata': 'बायोडाटा भेजें', 'Call back later': 'बाद में कॉल', 'Did not pick': 'नहीं उठाया', 'They are deciding': 'वो सोच रहे हैं', 'Interested': 'उन्हें रिश्ता पसंद है' };
const oClock = (clock) => `${PART[partOfDay(clock)]} ${clockShort(clock).replace(/ .M/, '')} बजे`;
/** Dates inside words from the tracker, "23-12-2026" or "25-12 3:30 PM", also become words. "10-12 LPA" is no date. */
export const inWords = (text) => text.replace(/\b(0?[1-9]|[12]\d|3[01])[-/](0?[1-9]|1[0-2])[-/]((?:19|20)\d\d)\b/g, (m, d, mo, y) => `${+d} ${MONTHS_EN[mo - 1]} ${y}`).replace(/\b(0[1-9]|[12]\d|3[01])-(0[1-9]|1[0-2])(?= \d{1,2}:\d\d [AP]M\b)/g, (m, d, mo) => `${+d} ${MONTHS_EN[mo - 1]}`);
// The last thing that happened, as short as people say it. A result that is not here is shown by its name.
const HAPPENED = {
  'Did not pick': (hi, en) => [`${hi} नहीं उठाया`, `No answer ${en}`], 'Call back later': (hi, en) => [`${hi} बात हुई, बाद में कॉल करने को कहा`, `${start(en)} they said call later`],
  'Share biodata': (hi, en) => [`${hi} बायोडाटा माँगा`, `Asked for biodata ${en}`], 'Not interested': (hi, en) => [`${hi} उन्होंने मना किया`, `Said no ${en}`],
  'Not good profile': (hi, en) => [`${hi} हमें रिश्ता ठीक नहीं लगा`, `Not right for us ${en}`], 'Wrong number': (hi, en) => [`${hi} गलत नंबर निकला`, `Wrong number ${en}`],
  'They are deciding': (hi, en) => [`${hi} बात हुई, वो सोच रहे हैं`, `${start(en)} they were deciding`], 'Interested': (hi, en) => [`${hi} रिश्ता पसंद बताया`, `Interested ${en}`]
};
/** "बायोडाटा भेजें / Share biodata" */
export const said = (data, name) => { const { hindi } = resultOf(data, name); return hindi ? hindi + ' / ' + name : name; };

export const W = {
  hello: 'नमस्ते मम्मी',
  back: ['वापस', 'Back'], save: ['सेव करें', 'Save'], yes: ['हाँ', 'Yes'], no: ['नहीं', 'No'], tryAgain: ['फिर से कोशिश करें', 'Try again'],
  opening: ['खुल रहा है, थोड़ा रुकें...', 'Opening, please wait...'],

  // First page
  goalTitle: ['आज का लक्ष्य', "Today's goal"],
  goalBy: (p) => [`${oClock(p.goalTime)} तक ${p.goal} कॉल`, `${calls(p.goal)} by ${clockShort(p.goalTime)}`],
  goalNow(p) {
    const left = Math.max(0, p.goal - p.callsInTime), money = p.reward ? '₹' + p.reward : '';
    if (p.wonToday) return ['लक्ष्य पूरा!' + (money && ` ${money} जीते`), 'Goal done!' + (money && ` You won ${money}`)];
    if (p.reached) return [`${p.goal} कॉल पूरी! सेव होनी बाकी`, `${p.goal === 1 ? 'The call is' : 'All ' + calls(p.goal)} made, waiting to save`];
    if (!p.inTime) return W.today(p);
    return [`${left} कॉल और, फिर ${money ? money + ' आपके' : 'लक्ष्य पूरा'}`, `${left} more ${left === 1 ? 'call' : 'calls'} to ${money ? 'win ' + money : 'reach the goal'}`];
  },
  wonBefore(day, today, p) { const [hi, en] = dayWords(day, today), money = p.reward ? '₹' + p.reward : ''; return [`${hi.replace(/ को$/, '')} का लक्ष्य पूरा!` + (money && ` ${money} जीते`), `Goal done ${en}!` + (money && ` You won ${money}`)]; },
  today: (p) => [`आज ${p.callsToday} कॉल`, `${calls(p.callsToday)} today`],
  streak: (n) => [`${n} दिन लगातार`, n === 1 ? '1 day in a row' : `${n} days in a row`],
  month: (n) => [`इस महीने ₹${n} जीते`, `Won ₹${n} this month`],
  callAgain: ['इन्हें फिर से कॉल करें', 'Call these again'], owed: ['बायोडाटा भेजना बाकी', 'Biodata still to send'], calledMe: ['किसी का फ़ोन आया था', 'Someone called me'],
  noGirls: ['अभी कॉल करने के लिए कोई नहीं है', 'No girls to call right now'], noGirlsYet: ['नई प्रोफ़ाइल आने पर यहाँ अपने आप दिखेंगी।', 'New profiles will show here by themselves.'],
  nobodyNow: ['अभी किसी को कॉल नहीं करना है', 'No one to call right now'], nobody: ['अभी कॉल करने के लिए कोई प्रोफ़ाइल नहीं है', 'There are no profiles to call yet'],
  details: ['ऐप की जानकारी', 'App details'], finished: ['जिनसे बात पूरी हुई', 'Finished'],
  siteNote(site, call, later) {
    if (site.problem) return 'अपने बेटे को बताएँ\nNeeds a fix, tell your son';
    if (call) return 'कॉल करें\nto call';
    if (later) return `अभी कोई नहीं\nnone now\n${later} इंतज़ार / waiting`;
    return site.hidden ? `${site.hidden === 1 ? '1 का नंबर छिपा है' : site.hidden + ' के नंबर छिपे हैं'}\n${site.hidden} ${site.hidden === 1 ? 'number' : 'numbers'} hidden` : 'अभी कोई नहीं\nnone now';
  },

  // Lists
  allowTitle: ['कॉल के समय लड़की की प्रोफ़ाइल दिखाएँ?', 'Show her profile during calls?'], allow: ['हाँ, चालू करें', 'Allow'], notNow: ['अभी नहीं', 'Not now'],
  redial: ['कॉल नहीं लगी? फिर दबाएँ', 'Call did not start? Tap here'], wrongNumber: ['गलत नंबर', 'Wrong number'], callAgainNow: ['फिर से कॉल करें', 'Call again'], waCallAgain: ['फिर से WhatsApp कॉल करें', 'Call again on WhatsApp'], whoRang: ['किसका फ़ोन आया?', 'Who called?'], whereCalled: ['फ़ोन कहाँ आया था?', 'Where did they call?'], normalCall: ['साधारण फ़ोन कॉल', 'Normal call'], waCall: ['WhatsApp कॉल', 'WhatsApp call'],
  notSure: ['याद नहीं / नाम चुनें', 'Not sure, choose the name'], chooseName: ['नाम चुनें', 'Choose the name'], notInList: ['इस सूची में नहीं', 'Not in this list'], notInProfiles: ['प्रोफ़ाइल में नहीं', 'Not in her profiles'],
  normalTitle: ['साधारण कॉल', 'Normal calls'], waTitle: ['WhatsApp कॉल', 'WhatsApp calls'], waList: ['WhatsApp कॉल की लिस्ट', 'WhatsApp call list'], waSince: ['इजाज़त देने के बाद की कॉल ही दिखेंगी।', 'Only calls noticed after access was allowed.'],
  noWaCalls: ['कोई WhatsApp कॉल दर्ज नहीं', 'No WhatsApp call noted here. Choose the name instead.'],
  listCall: ['कॉल करें', 'To call'], listRemind: ['याद दिलाना है', 'Send a reminder'], listCalled: 'फ़ोन आया था / They called', allProfiles: ['सभी प्रोफ़ाइल', 'All profiles'], empty: ['यहाँ कोई नहीं', 'Nobody here'],
  inSite: { ask: ['क्या इनका फ़ोन आया?', 'Did they call you?'], call: ['कॉल करें', 'To call'], wait: ['इंतज़ार', 'Waiting'], closed: ['बंद हो चुकी', 'Closed'] },
  again: ['पहले ये: दोबारा कॉल', 'Call again first'], fresh: ['फिर नई', 'Then new'], allSites: ['सभी साइट', 'all sites'],
  someone: ['किसी का फ़ोन आया था?', 'Did someone call you?'], phoneList: ['फ़ोन की कॉल लिस्ट', 'Phone call list'], phoneListFailed: ['कॉल लिस्ट से नंबर नहीं आया। Chrome में दोबारा कोशिश करें या नाम चुनें।', 'The number did not come through. Try again in Chrome, or choose the name.'], questionsCard: (n) => ['क्या इनका फ़ोन आया?', n === 1 ? '1 family was to call you. Did they?' : n + ' families were to call you. Did they?'],
  remindCard: ['याद दिलाना है', 'Send a reminder'],
  /** What to do about her now, or where she stands. */
  tag(g, w, data) {
    const s = g.state, day = (ms) => { const [hi, en] = dayWords(dayOf(ms), w.today); return [hi.replace(/ को$/, ''), en]; }, at = (ms) => { const [hi, en] = day(ms), c = clockOf(ms); return c === '00:00' ? [hi, en] : [hi + ' ' + oClock(c), en + ', ' + clockShort(c)]; };
    const two = (hi, en) => [hi, en];
    if (g.stage === 'new') return s.calls ? two('दूसरा नंबर मिलाएँ', 'Call the other number') : typed(g).length ? two('पहले बात हुई', 'Called before') : two('नई', 'New');
    if (g.stage === 'retry') { if (s.dial) return two('दूसरा नंबर मिलाएँ', 'Call the other number'); const [hi, en] = at(s.due); return g.todo.type === 'call' ? two('नहीं उठाया था, आज फिर कॉल करें', 'No answer before, call again today') : two(`नहीं उठाया, ${hi} फिर कॉल`, `No answer, call ${en}`); }
    if (g.stage === 'will_we') { const [hi, en] = at(s.due), late = g.todo.overdue; return two(`${hi} कॉल करनी ${late ? 'थी' : 'है'}`, `${late ? 'Was due' : 'Call'} ${en}`); }
    if (g.stage === 'will_they') { const [hi, en] = at(s.due); return two(`वो ${hi} कॉल करेंगे`, `They will call ${en}`); }
    if (g.stage === 'call_them') return two('उनका फ़ोन नहीं आया, आप कॉल करें', 'They did not call, you call them');
    if (g.stage === 'send') return two('बायोडाटा भेजना है', 'Send the biodata');
    if (g.stage === 'ask_number') return two('WhatsApp वाला नंबर पूछना है', 'Ask for a WhatsApp number');
    if (g.stage === 'deciding') { const [hi, en] = at(s.due), late = g.todo.overdue; return two(`वो सोच रहे हैं, ${hi} पूछना ${late ? 'था' : 'है'}`, `They are deciding, ${late ? 'was due' : 'ask'} ${en}`); }
    if (g.stage === 'waiting') {
      const [hi, en] = day(atIST(s.lastSentDay));
      if (g.todo.type === 'call') return two('जवाब नहीं आया, कॉल करें', 'No reply yet, call them');
      if (g.todo.type === 'remind') return two('जवाब नहीं आया, याद दिलाएँ', 'No reply yet, send a reminder');
      return two(`बायोडाटा ${hi} भेजा, जवाब का इंतज़ार`, `Biodata sent ${en}, waiting`);
    }
    return W.closed[g.stage === 'needs' ? (/whatsapp|number/.test(s.reason) ? 'needs_number' : 'needs') : g.stage] || W.closed.needs;
  },
  closed: { interested: ['उन्हें रिश्ता पसंद है', 'Interested'], they_no: ['उन्होंने मना किया', 'They are not interested'], we_no: ['हमें रिश्ता ठीक नहीं लगा', 'We are not interested'], wrong_number: ['गलत नंबर', 'Wrong number'],
    no_reply: ['बायोडाटा भेजा, जवाब नहीं आया', 'Biodata sent, no reply'], withdrawn: ['हटा दी गई', 'Removed'], needs_number: ['WhatsApp नंबर नहीं मिला, बेटे के पास', 'No WhatsApp number, with your son'], needs: ['आपके बेटे के पास', 'With your son'] },
  /** The last call, as short as people say it. */
  lastCall(g, w, data) {
    const c = g.last;
    if (!c) return ['पहली कॉल', 'First call'];
    const r = resultOf(data, c.result), [hi, en] = dayWords(dayOf(c.at), w.today);
    return Object.hasOwn(HAPPENED, r.result) ? HAPPENED[r.result](hi, en) : [`${hi}: ${r.hindi || r.result}`, `${r.result} ${en}`];
  },

  // Her page
  years: (age) => /^\d+$/.test(age) ? age + ' साल' : age,
  facts: { age: ['उम्र, शहर', 'Age, city'], community: ['जाति', 'Community'], native: ['गाँव', 'Native place'], gotra: ['गोत्र', 'Gotra'], manglik: ['मांगलिक', 'Manglik'], education: ['पढ़ाई', 'Education'], job: ['नौकरी', 'Job'], parents: ['माता-पिता', 'Parents'], siblings: ['भाई-बहन', 'Siblings'], status: ['स्थिति', 'Status'], note: ['आपने लिखा था', 'Your last note'], same: ['यही नंबर', 'Same number'], earlier: ['पिछली बात', 'Earlier calls'] },
  father: 'पिता: ', mother: 'माता: ',
  /** "Active, verified" from a site without requests: only "verified" means something to her. */
  status: (s) => !noRequests(s) ? inWords(s) : /(^|[^a-z])verified/i.test(s.replace(/not verified/i, '')) ? 'जाँची हुई प्रोफ़ाइल / Verified' : '',
  manglik: (m) => /^no$/i.test(m) ? 'नहीं / No' : /^yes$/i.test(m) ? 'हाँ / Yes' : m,
  madeByHerself: 'लड़की ने खुद बनाई, नंबर उनका अपना हो सकता है / Made by herself, may be her number', madeByParents: 'माता-पिता ने बनाई / Made by parents', madeBy: (x) => 'प्रोफ़ाइल इन्होंने बनाई / Made by: ' + x,
  closeProfile: ['प्रोफ़ाइल बंद करें', 'Close the profile'], openSite: ['साइट पर प्रोफ़ाइल खोलें', 'Open profile on the site'],
  call: 'कॉल करें / Call', callShort: 'कॉल', chat: ['WhatsApp', 'खोलें / Open'], chatCall: 'WhatsApp कॉल / Call',

  // Asked first, so that one tap can not do it
  confirmNo: ['नहीं, वापस जाएँ', 'No, go back'], confirmYes: ['हाँ, पक्का है', 'Yes, I am sure'],
  sureNoWa: (n) => [['WhatsApp नहीं है?', 'No WhatsApp?'], [`${n} पर आगे कभी WhatsApp मैसेज नहीं भेजा जाएगा।`, `No WhatsApp message will be offered to ${n} again.`]],
  sureLock: (result) => [['जवाब बदलें?', 'Change the answer?'], [`बायोडाटा नहीं भेजा जाएगा: ${RESULT_HI[result] || result}`, `The biodata will not be sent: ${result}`]],
  sureAfterSend: (result) => [['जवाब बदलें?', 'Change the answer?'], [`बायोडाटा भेजा जा चुका है। नया जवाब: ${RESULT_HI[result] || result}। आपके बेटे को बताया जाएगा।`, `The biodata has been sent. New answer: ${result}. Your son is told.`]],
  sureRemove: (name) => [["Mom के लिए हटाएँ?", "Remove from Mom's list?"], [name, 'You can put her back from the owner view.']],
  holding: ['जाँच हो रही है, करीब 10 सेकंड रुकिए।', 'Checking, wait about 10 seconds.'],
  holdOffline: ['इंटरनेट नहीं है। इंटरनेट आते ही जाँच अपने आप होगी। कुछ नहीं खोया है।', 'No internet. It is checked by itself when the internet is back. Nothing is lost.'],
  holdAgain: ['अभी जवाब नहीं आया। अपने आप फिर जाँच हो रही है। कुछ नहीं खोया है।', 'No answer yet. It tries again by itself. Nothing is lost.'],
  holdReady: ['जाँच हो गई। अब हरा बटन फिर दबाएँ।', 'Checked. Now tap the green button again.'],
  finishFirst: 'पहले इस पन्ने का काम पूरा करें।\nFinish this page first.',
  closedCall: ['यह बंद हो चुकी है। आपका जवाब लिखा जाएगा और बेटे को बताया जाएगा। आगे वही तय करेगा।', 'This one is closed. Your answer is written down and your son is told. He decides what next.'],
  blocked: 'यह प्रोफ़ाइल अभी रोकी गई है, कॉल न करें।\nThis profile is held back now. Do not call.',
  numberNoWa: ['इस नंबर पर WhatsApp नहीं है। दूसरा नंबर पूछिए।', 'This number has no WhatsApp. Ask for another number.'],
  numberWrong: ['यह नंबर गलत निकला था। दूसरा नंबर पूछिए।', 'This number was wrong. Ask for another number.'],
  thirdLaterSoon: ['यह तीसरी बार है: सेव करने के बाद बायोडाटा भेजना होगा।', 'This is the third time: after saving, the biodata is to be sent.'],
  thirdLater: ['तीसरी बार "बाद में" कहा, इसलिए अब बायोडाटा भेजें।', 'They said later a third time, so send the biodata now.'],
  thirdNoPick: ['तीन बार फ़ोन नहीं उठाया, इसलिए बायोडाटा भेजें।', 'Three tries were not picked, so send the biodata.'],
  toldSon: ['आपके बेटे को बता दिया जाएगा।', 'Your son is told.'],
  lastFour: ['आखिरी 4 अंक से खोजें', 'Find by last 4 digits'],

  whichWrong: ['कौन-सा नंबर गलत है?', 'Which number is wrong?'], dontKnow: ['पता नहीं', "I don't know"],
  change: ['इसे बदलें', 'Change this'], changeToday: 'आज का जवाब बदलें / Change today\'s result', changing: 'आप पिछला जवाब बदल रही हैं / You are changing the last result', leave: ['रहने दें, जैसा था वैसा ही', 'Leave it as it was'],
  sureDrop: [['यह कॉल हटा दें?', 'Remove this call?'], ['आपने यह भरा था:', 'You had entered:']], keepCall: ['नहीं, वापस जाएँ', 'No, go back'], dropCall: ['हाँ, हटा दें', 'Yes, remove it'],

  // What happened
  happened: ['क्या बात हुई?', 'What happened in the conversation?'], theyCalled: 'उनका फ़ोन आया / They called you', theyWrote: 'उनका फ़ोन या मैसेज आया / They called or messaged', 
  /** On the form of a call that was left open on an earlier day. */
  oldCall(day, today) { const [hi, en] = dayWords(day, today), n = away(day, today); return n === -1 ? ['यह कल की कॉल है', "This is yesterday's call"] : [`यह ${hi.replace(/ को$/, '')} की कॉल है`, `This call was ${en}`]; },
  youCalled: (n) => 'आपने कॉल की / You called ' + n,
  already: 'यह कॉल दूसरे फ़ोन पर नोट हो चुकी है / Already noted on your other phone',
  remark: ['क्या बात हुई', 'Remark'], remarkHint: 'आपकी क्या बात हुई, कृपया यहाँ बताएँ या नीचे वाला बोलने का बटन दबाएँ', clear: 'मिटाएँ / Clear', bringBack: 'मिटाया हुआ वापस लाएँ / Bring back',
  speak: ['माइक दबाएँ और बताएँ कि क्या बात हुई', 'Tap the mic and say what happened'], speakAgain: ['और बोलना हो तो दबाएँ', 'Speak again: tap the mic'],
  listeningTap: ['सुन रहे हैं... हो गया तो दबाएँ', 'Listening... tap when done'], writing: ['लिख रहे हैं...', 'Writing...'],
  micOn: ['पहले माइक चालू करें', 'Turn on the mic first'],
  needChrome: 'बोलकर लिखने के लिए यह ऐप Chrome में खोलें / To speak, open this app in Chrome', noVoice: 'बोलकर लिखना अभी नहीं चल रहा। ऊपर चुनकर सेव करें। / Voice typing is not working. Pick above and save.',
  mic: {
    'not-allowed': 'माइक बंद है। अपने बेटे को बताएँ, या ऊपर चुनकर सेव करें। / The mic is off. Tell your son, or pick above and save.',
    'service-not-allowed': 'माइक बंद है। अपने बेटे को बताएँ, या ऊपर चुनकर सेव करें। / Voice typing is off. Tell your son, or pick above and save.',
    cut: 'पूरी बात नहीं सुनी गई। माइक दबाएँ और आगे बोलें। / Listening was interrupted. Tap the mic and say the rest.',
    'no-speech': 'कुछ सुनाई नहीं दिया। फिर से बोलें। / Nothing was heard. Please speak again.', network: 'बोलकर लिखने के लिए इंटरनेट चाहिए। / Speaking needs internet.', 'audio-capture': 'माइक नहीं मिला। ऊपर चुनकर सेव करें। / No microphone was found. Pick above and save.'
  },
  finishSpeaking: ['पहले बोलना पूरा करें', 'Finish speaking'], pickOne: ['ऊपर एक चुनें', 'Pick one above'], nextTime: 'आगे: दिन और समय / Next',
  notMade: ['मैंने कॉल नहीं की', 'I did not make this call'], notCalled: ['इनका फ़ोन नहीं आया', 'They did not call'],

  // Call when
  when: ['कब कॉल करें?', 'Call when?'], whichDay: ['किस दिन', 'Which day'], whatTime: ['किस समय', 'What time'],
  day: (d) => { const [hi, en] = d.sunday ? ['रविवार', 'Sunday'] : [['आज', 'Today'], ['कल', 'Tomorrow'], ['2 दिन बाद', 'In 2 days'], ['3 दिन बाद', 'In 3 days']][d.n], [, en2] = dateWords(d.date); return [hi, `${en}\n${en2}`]; },
  time: (clock) => [PART[partOfDay(clock)], clockShort(clock)],
  otherDate: ['दूसरी तारीख', 'Other date'], pickDate: ['कौन-सी तारीख?', 'Which date?'], moreDates: ['और आगे की तारीखें', 'Later dates'],
  onClock: ['घड़ी से समय चुनें', 'Choose on the clock'], chosen: ['चुना हुआ समय', 'Chosen time'], past: ['यह समय आज निकल चुका है। बाद का समय चुनें।', 'This time has already passed today. Choose a later time.'],
  missing: { day: ['दिन चुनें', 'Pick a day'], time: ['समय चुनें', 'Pick a time'], past: ['समय निकल चुका है', 'Time has passed'] },

  // Well done
  notSaved: ['अभी सेव नहीं हुआ', 'Not saved yet'], keepOpen: ['ऐप बंद न करें।', "Don't close the app."],
  notSavedWhy: ['फ़ोन में जगह नहीं है और इंटरनेट से भी सेव नहीं हो पाया। यह कॉल अभी सिर्फ़ इस खुले ऐप में है। ऐप बंद हुआ तो यह कॉल मिट जाएगी। इंटरनेट आते ही यह अपने आप सेव होगी और यह पन्ना अपने आप बदल जाएगा।', 'The phone is full and the internet could not save it either. This call is only in this open app for now. If the app is closed, this call will be lost. It will save by itself when the internet is back, and this page will then change by itself.'],
  goOnOpen: ['समझ गई, ऐप खुला रखूँगी। आगे बढ़ें', 'I understand, I will keep the app open. Go on'],
  done: ['बहुत बढ़िया, मम्मी!', 'Well done'], firstNoPick: ['पहला नंबर नहीं उठा', 'First number did not pick'], callOtherNow: ['अभी दूसरे नंबर पर कॉल करें', 'Call the other number now'],
  markedWrong: (n) => n ? [n + ' गलत नंबर', 'Marked as a wrong number'] : ['गलत नंबर', 'Marked as a wrong number'], hasOther: ['इनका एक और नंबर है', 'They have one more number'],
  sonTakes: ['यह अब बेटा देखेंगे', 'Your son will take this one'], tomorrow: ['कल फिर कॉल करेंगे', 'We will try again tomorrow'], tryOf: (n) => [`कोशिश ${n} / 3`, `Try ${n} of 3`],
  willRemind: ['हम याद दिलाएँगे', 'We will remind you'], willAsk: ['समय पर हम पूछेंगे', 'We will ask you after that time'],
  wow: 'वाह मम्मी!', flower: 'एक और फूल मिला / You earned a flower', noted: 'कॉल नोट हो गई / Call noted',
  youChose: ['आपने चुना', 'You chose'], saved: 'सेव हो गया / Saved', saving: 'सेव हो रहा है... / Saving...', safeHere: 'फ़ोन में सुरक्षित, बाद में सेव होगा / Safe on the phone, will be saved later',
  allWrong: (first, n, data) => [first + (n === 1 ? ' का नंबर गलत निकला।' : n === 2 ? ' के दोनों नंबर गलत निकले।' : ' के सभी नंबर गलत निकले।') + ` अब ये ${data?.sonHindi || data?.son || 'आपके बेटे'} की लिस्ट में जाएँगी। आपको और कुछ नहीं करना है।`,
    (n === 1 ? `${first}'s number is wrong.` : `${n === 2 ? 'Both' : 'All'} of ${first}'s numbers are wrong.`) + ` She now goes to ${data?.son || 'your son'}'s list. You don't need to do anything more.`],
  bioReady: ['मैसेज, बायोडाटा और फ़ोटो तैयार हैं', 'Message, biodata and photos are ready'], sendBio: ['WhatsApp पर भेजें', 'Send on WhatsApp'], bioNoNumber: ['इनका कोई नंबर WhatsApp के लिए नहीं है, इसलिए बायोडाटा यहाँ से नहीं भेजा जा सकता। अपने बेटे को बताएँ, फिर नीचे के बटन से आगे बढ़ें।', 'There is no WhatsApp number for this family, so the biodata cannot be sent from here. Please tell your son, then go on with the button below.'], bioNotReady: ['बायोडाटा का मैसेज अभी तैयार नहीं है। अपने बेटे को बताएँ।', 'The biodata message is not ready yet. Please tell your son.'],
  nextFamily: ['अगला परिवार', 'Next family'], otherNumber: ['दूसरा नंबर आज़माएँ', 'Try her other number'], nextGirl: ['अगली प्रोफ़ाइल', 'Next profile'], goHome: ['होम पर जाएँ', 'Go home'],

  // WhatsApp message
  message: (g) => `यह मैसेज ${g.name}${theirs(g)[0]} को जाएगा`, messageTo: (g) => 'This message will go to ' + g.name + theirs(g)[1], openChat: ['WhatsApp खोलें, फिर भेजें', 'Open WhatsApp, then send'], sendWhatsapp: ['WhatsApp मैसेज भेजें', 'Send WhatsApp message'],
  yours: (g) => ({ self: 'your', parents: "your daughter's", sister: "your sister's", family: 'her' })[maker(g)],
  didSend: ['मैसेज भेज दिया?', 'Did you send the message?'], yesSent: ['हाँ, भेज दिया', 'Yes, sent'], notSent: ['नहीं, अभी नहीं भेजा', 'No, not sent yet'], openAgain: ['WhatsApp फिर से खोलें', 'Open WhatsApp again'],

  // What happened: the call to ask for a WhatsApp number
  askNumberNote: ['इस नंबर पर WhatsApp नहीं है। कॉल करके WhatsApp वाला नंबर पूछिए।', 'This number does not have WhatsApp. Call and ask them for a WhatsApp number.'],
  who: ['बाद में कौन कॉल करेगा?', 'Who will call later?'], iWill: ['मैं कॉल करूँगी', 'I will call'], theyWill: ['वो कॉल करेंगे', 'They will call'], whoMissing: ['ऊपर चुनें कौन कॉल करेगा', 'Pick who will call'],
  askAgainWhen: ['कब दोबारा पूछें?', 'When should we ask again?'],
  theyReplied: ['उनका जवाब आया', 'They replied'],
  // Sending the biodata
  sendNow: ['बायोडाटा भेजें', 'Send the biodata'], sendWhy: ['बायोडाटा भेजने के बाद ही आगे बढ़ेंगे।', 'You can go on after the biodata is sent.'], sendBoth: ['दोनों नंबर पर भेजना है', 'Send to both numbers'],
  sentTo: (n) => ['✓ भेज दिया: ' + n, 'Sent to ' + n], sendOn: ['इस नंबर पर भेजें', 'Send to this number'], newNumber: ['उन्होंने नया नंबर दिया है', 'They gave a new number'], notOnWhatsapp: ['इस नंबर पर WhatsApp नहीं है', 'Number not on WhatsApp'],
  // Reminder
  reminder: (g) => [`${g.name} को याद दिलाएँ`, `Send ${g.name} a reminder`], notReminded: ['नहीं, अभी नहीं', 'No, not now'],
  // A new number
  typeNumber: ['नया नंबर लिखिए', 'Type the new number'], numberHere: ['यहाँ नंबर बड़ा दिखेगा', 'The number shows big here'], numberOk: ['✓ नंबर पूरा है। मिलाकर देख लीजिए।', 'The number is complete. Please check it.'], numberShort: ['10 अंक चाहिए, या + के साथ देश का कोड', 'Needs 10 digits, or + and the country code'],
  saveNumber: ['नंबर सेव करें', 'Save number'], noNumber: ['उन्होंने नंबर नहीं दिया', 'They did not give a number'], erase: ['मिटाएँ', 'Delete'],
  // Someone called
  pickCall: ['किस नंबर से फ़ोन आया?', 'Which number called you?'], callsNone: ['फ़ोन की कॉल लिस्ट यहाँ नहीं आ सकती। नीचे नाम चुनें।', 'The phone call list is not available here. Pick the name below.'], notListed: ['यह लिस्ट में नहीं है', 'Not in this list'],
  whichOne: ['इनमें से कौन?', 'Which one is it?'], isHer: ['क्या यही हैं?', 'Is this the one?'], yesHer: ['हाँ, क्या बात हुई लिखें', 'Yes, note what happened'], inType: { in: ['आपने उठाया', 'Answered'], missed: ['छूटी हुई कॉल', 'Missed'] },
  tell: ['बेटे को बताएँ', 'Tell your son'], tellHint: 'किसका फ़ोन था और क्या बात हुई / Who called and what was said', tellSend: ['बेटे को भेजें', 'Send to your son'], told: 'बेटे को भेज दिया / Sent to your son',
  // Opening questions
  questions: ['क्या इनका फ़ोन आया?', 'Did they call back?'], questionsLeft: (all, n) => [`${all} में से ${n} बाकी`, `${n} of ${all} left`],
  profileShort: ['प्रोफ़ाइल', 'Profile'], seeProfile: ['पूरी प्रोफ़ाइल देखें', 'See full profile'], backToQuestions: ['सवाल पर वापस', 'Back to the question'],
  didCall: (g) => ['क्या ' + g.first + theirs(g)[0] + (g.state.sentDay ? ' का फ़ोन या मैसेज आया?' : ' का फ़ोन आया?'), 'Did ' + g.first + theirs(g)[1] + (g.state.sentDay ? ' call or message?' : ' call?')],
  didCallShort: (g) => g.state.sentDay ? 'फ़ोन या मैसेज आया? / Did they call or message?' : 'फ़ोन आया? / Did they call?',
  answersLeft: (n) => [`${n} जवाब बाकी`, `${n} left to answer`], goOn: ['आगे', 'Continue'],

  // Details and signing out
  forSon: (x) => [x.site, x.girlId].filter(Boolean).join(' ') + ': ' + x.what, oldTracker: (n) => `${calls(n)} on this phone belong to another tracker address and are not sent`,
  allSaved: 'सब कुछ सेव है / Everything is saved', toSave: (n) => n + ' सेव होना बाकी / waiting to save', version: (v) => 'Version ' + v,
  signOut: ['साइन आउट', 'Sign out'], sureOut: ['साइन आउट करें?', 'Sign out?'], outMeans: ['इस फ़ोन से सारी प्रोफ़ाइल हट जाएँगी। आपकी सारी कॉल सेव रहेंगी।', 'All profiles will be cleared from this phone. Your calls stay saved.'], stay: ['नहीं, वापस जाएँ', 'No, go back'], yesOut: ['हाँ, साइन आउट', 'Yes, sign out'],
  outCall: 'पहले अधूरी कॉल पूरी करें। / Finish the open call first.', outWait: 'थोड़ा रुकें... / Please wait...', outNo: 'कुछ बातें अभी सेव नहीं हुईं, इसलिए साइन आउट नहीं हुआ। इंटरनेट चालू करके फिर से कोशिश करें।\nNot signed out: something is still waiting to save. Turn on the internet and try again.',

  // Signing in
  signEnded: ['साइन इन का समय पूरा हो गया। फिर से साइन इन करें।', 'Your sign-in has ended. Please sign in again.'], signCheck: ['थोड़ा रुकें, जाँच हो रही है...', 'Please wait, checking...'],
  signOffline: ['इंटरनेट नहीं है। इंटरनेट चालू करें और फिर से दबाएँ।', 'No internet. Turn it on and press again.'], signFailed: ['साइन इन नहीं हुआ। बटन फिर से दबाएँ।', 'Sign-in did not work. Please press the button again.'],
  safeCalls: (n) => `${n} कॉल इस फ़ोन में सुरक्षित, बाद में सेव ${n === 1 ? 'होगी' : 'होंगी'} / ${calls(n)} safe on this phone, will be saved later`,

  // Full-page notices: title, what to do, button
  notice: {
    wrong: [['यह Google अकाउंट गलत है', 'This is the wrong Google account'], ['दूसरा अकाउंट चुनें। समझ न आए तो अपने बेटे को बताएँ।', 'Choose the other account. If you are not sure, tell your son.'], ['दूसरा अकाउंट चुनें', 'Choose another account']],
    offline: [['इंटरनेट नहीं है', 'No internet'], ['इंटरनेट चालू करें, फिर नीचे दबाएँ।', 'Turn on the internet, then press below.']],
    paused: [['ऐप अभी बंद है', 'The app is paused'], ['अपने बेटे को बताएँ। थोड़ी देर बाद फिर से कोशिश करें।', 'Please tell your son. Try again after some time.']],
    busy: [['ऐप अभी जुड़ नहीं पाया', 'The app could not connect just now'], ['थोड़ा रुकें, अपने आप फिर कोशिश हो रही है।', 'Please wait, it is trying again by itself.']],
    setup: [['ऐप में कुछ ठीक करना है', 'The app needs a small fix'], ['अपने बेटे को बताएँ।', 'Please tell your son.']],
    empty: [['ऐप अभी तैयार नहीं है', 'The app is not set up yet'], ['अपने बेटे को बताएँ।', 'Please tell your son.']]
  },
  broken: [['यह पेज अभी नहीं खुल रहा', 'This page is not opening just now'], ['जो आपने लिखा वह सुरक्षित है। अपने बेटे को बताएँ।', 'What you entered is safe. Please tell your son.']],

  // The line at the top
  bar: {
    full: ['फ़ोन में जगह नहीं है। सेव होने तक ऐप बंद न करें।', 'The phone is full. Do not close the app until everything is saved.'],
    waiting(n, why) {
      const [hi, en] = { offline: ['इंटरनेट आते ही अपने आप सेव होगा।', 'It will save by itself when the internet is back.'], slow: ['इंटरनेट धीमा है, सेव हो रहा है।', 'The internet is slow, still saving.'], fix: ['फ़ोन में सुरक्षित है। अपने बेटे को बताएँ।', 'It is safe on the phone. Please tell your son.'], sign: ['साइन इन के बाद सेव होगा।', 'It will save after you sign in.'] }[why] || ['अपने आप सेव होगा।', 'It will save by itself.'];
      return [(n ? n + ' कॉल सेव होनी बाकी। ' : 'कुछ जवाब सेव होना बाकी। ') + hi, (n ? calls(n) : 'Some answers') + ' waiting to save. ' + en];
    },
    signSoon: ['इसके बाद फिर से साइन इन करना होगा।', 'You will need to sign in again after this.'],
    offline: ['इंटरनेट नहीं है। पुरानी लिस्ट दिख रही है।', 'No internet. Showing the list from before.'], busy: ['ऐप अभी जुड़ नहीं पाया। अपने आप फिर कोशिश हो रही है।', 'Could not connect just now. Trying again by itself.'], fix: ['ऐप में कुछ ठीक करना है। अपने बेटे को बताएँ।', 'The app needs a fix. Please tell your son.'],
    others: (n) => [`दूसरे अकाउंट की ${n} कॉल सेव होनी बाकी। उस अकाउंट से साइन इन करें।`, `${calls(n)} from the other account waiting. Sign in with that account.`],
    old: ['नया ऐप आ गया है। ऐप बंद करके फिर खोलें।', 'There is a new app. Please close it and open it again.'],
    part: ['ऐप का एक हिस्सा नहीं चल रहा। आप कॉल कर सकती हैं, सेव भी होगा। अपने बेटे को बताएँ।', 'One part of the app is not working. You can still call and save. Please tell your son.']
  },
  demo: { site: (s) => `नमूना: यहाँ ${s} पर प्रोफ़ाइल खुलती\nSample: her profile would open on ${s}`, name: ['नमूना ऐप, सब बनावटी है', 'Sample app, everything is made up'], again: 'Start again', later: 'Open 3 hours later', call: (n) => `नमूना: यहाँ फ़ोन खुलता और ${n} पर कॉल लगती\nSample: the phone would open and call ${n}`, chat: (n) => `नमूना: यहाँ ${n} का WhatsApp खुलता\nSample: WhatsApp would open for ${n}`, message: (n) => `नमूना: यह मैसेज ${n} के WhatsApp में खुलता\nSample: this message would open in WhatsApp for ${n}` },
  elsewhere: 'यह कॉल दूसरे फ़ोन पर नोट हो चुकी है।\nThis call was already noted on your other phone.', second: 'यह कॉल दूसरे फ़ोन से पहले ही नोट थी। दोनों बातें रख ली गई हैं।\nThis call was already noted on your other phone. Both notes are kept.'
};
