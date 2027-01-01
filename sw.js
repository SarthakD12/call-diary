// Keeps only the app's own files, so that it opens without internet. Tracker details never pass through here:
// anything that is not in FILES goes straight to the network and is not kept.
// tools/release.mjs fills in the two lines below. A file changed without a release never reaches an installed app.
const NAME = 'call-diary-8-0a6143d7';
const FILES = {
  "./": "sha256-3Hi9ZOFkwsGivkpGZbi/zu9oTcEWVmnRWL2QFTJ7qYQ=",
  "colours.css": "sha256-R1Ct7Ws/KeuBcnsRbAmp2xRngBY2PTslG2YjcyCx2eg=",
  "config.js": "",
  "fonts/mukta-devanagari-400-normal.woff2": "sha256-r8Vq6RT+8VDCgpnNQOKVph9BWYYV6KqagzzXR4Fn9dU=",
  "fonts/mukta-devanagari-700-normal.woff2": "sha256-wEPSOm2MRe/xsBJopg46EwRo/Pt6vK/PQ2PZZsih8Lk=",
  "fonts/mukta-latin-400-normal.woff2": "sha256-UQFox2d4GvLpHIxispuu9Wc7OwBEXpq5f8LQzcmf2MM=",
  "fonts/mukta-latin-700-normal.woff2": "sha256-GQe1vJIsFfTrBUPqAHBMs2Z0W5E2Vt0yZNXm2wPh4nY=",
  "icon-192.png": "sha256-FVzuUpOvp5ptNFmkJmqlIreiMUOltu02pME6itTMu8o=",
  "icon-512.png": "sha256-DQ6BxpfRZDcvIs34XCohGesn+PeIniaotlf8xrnWDFo=",
  "js/app.js": "sha256-VG5oqiaJxH1rutmKSfjQjj2KLUfpkpHgA1f0B6/GVNQ=",
  "js/calllog.js": "sha256-N4FWLYIxEwNjb1UH1RzLj3+UQI38DkE14dLRRFEl7M4=",
  "js/calls.js": "sha256-O8prOKgkkT6s9G1iQJXSgzPlpbBU2GJjAMSGlsFJoOA=",
  "js/demo.js": "sha256-mc39XNlY7RYtHGAa/LNDptb4REL9mD91W6GBX+whDF4=",
  "js/dom.js": "sha256-uVqCpFZABoOpMAu8lTOkWDN1XV2YRBLXGGAPXnhlHbM=",
  "js/flow.js": "sha256-MJvUXIljTPi8cWlFeE6XP5qTCo8jMQhDuP0ZnL+Nuqw=",
  "js/goal.js": "sha256-WxFsgMXVBZAMqkNK39/0dfJimeNJYgtrJtDYrbfw0xA=",
  "js/guard.js": "sha256-zmkk3tsORnGtPxlmmUlXXFeey19jzlHnCzA6Fi9Qipk=",
  "js/helper.js": "sha256-dI06WRY5IJedng0tkOybO1EgLgVlm3LEjXNuOz60q1M=",
  "js/icons.js": "sha256-oJb9vPMtkpOiKF8sFvQuoYcI/9p9CJ3evNY6RZ6QMd8=",
  "js/log.js": "sha256-nSNUA8O452AkZxazfjay0bZW8m4WO9cqk+M7MW7A+HU=",
  "js/main.js": "sha256-cxVdiHLgf7pGnqy2Yjj2oBS9HOmYcF7PBd1qOtv3Eog=",
  "js/notes.js": "sha256-74HozNhfIWVrIfxBGntbatyZmayJASYzPdqBoljdwno=",
  "js/phone.js": "sha256-/I4xkD9QgIpwxGEBn0C/hawIN+WEXiauoF7FbHW94uI=",
  "js/problems.js": "sha256-dPUPUUDrwrDMH3RPYNlCFvuAjymZGw+XmCsZ5I97EvA=",
  "js/reply.js": "sha256-oiraWM1RTpj3/4tDuSt6PjfZ/UG+2ewTX0ukZ3lHaOk=",
  "js/rules.js": "sha256-HN9hWYK67mzG9XkRovmqS5k7AgSlrwGOeeKbpwcoNCY=",
  "js/screens/after.js": "sha256-nSt0TFrhJU7ItqM22lR9G3EsGhixn0tQAWtkwXBfjeU=",
  "js/screens/confirm.js": "sha256-ZhGrg/iWwp+MZ6JXMl6s+5O3yTjPJM3FIjKYsPLQPfM=",
  "js/screens/dates.js": "sha256-y0jmr8w8K5ZFa3tnTcUtk/DMrSdyzmPFCAh/wc+/Sx4=",
  "js/screens/details.js": "sha256-xCEc1bUcdui+rE6/Rzx/tadstdZjesYzxK7p7CRNCD8=",
  "js/screens/done.js": "sha256-tRMOmJSqdKdD2wjHzN3SCGHGXTQCcAl0/4YKcSEgiFM=",
  "js/screens/dropping.js": "sha256-/M1z5Ry6mjo5sIaibWUASD3MZIRsJNfwHbRqjXq68+Y=",
  "js/screens/girl.js": "sha256-FfIC4qlFbtVY99s1TWn0cQoqlsQ95G1TJi26pqNAydA=",
  "js/screens/home.js": "sha256-TCD86bVcILOMiJ85Vp5iVdI4rYpEZgVC6WqVCid8W/I=",
  "js/screens/later.js": "sha256-WQZwGpwTIftvW0AMXwLN0vyFDMVic0nqhys4pXwpa18=",
  "js/screens/list.js": "sha256-bHCX9SZvshc9Tx3JlTF4KmsNaBB9ZNW1ZFEz1RvINGo=",
  "js/screens/notice.js": "sha256-5+tYkTgEojT3pQKtPBSMCB/SvpmMDxT8vB6r+NN2dbs=",
  "js/screens/number.js": "sha256-mod8xu/QpSJw5SHhDpagCzVfREkzC7TAc3HkTeR6tro=",
  "js/screens/owner.js": "sha256-b6q9ql8FJMznW9x9AqL07OvnhLLlLlK8Et+xPtvGqdc=",
  "js/screens/profile.js": "sha256-91FYja07gHftTHaIDyWmuXmEfCBB766z2v7ZL3/MoCg=",
  "js/screens/questions.js": "sha256-iCP+M3yjcxSXCswFKOlcnom08WBv+lC+5Va+kIHc/Pc=",
  "js/screens/remind.js": "sha256-hXSgrzyHkblFVyvCxlmKApXtO8oVRm+gJeKpWgRclrI=",
  "js/screens/send.js": "sha256-FO83EFu+ODpHLQe/hLF0kILARDuFru6Zq5bJ1bFqt+M=",
  "js/screens/shared.js": "sha256-CGcot39tcDEokbpoID/wAThIrTlNV2DtSpOxgDCj/ho=",
  "js/screens/signout.js": "sha256-xAetAsLL/QuwBoc84jZrsEnyOZLsLgFLzl0v1kYlO5A=",
  "js/screens/someone.js": "sha256-FGgFr1LZ5fgcmVPXCJTU2fPWJLPVaWwZ6jgpekVqFB4=",
  "js/screens/which.js": "sha256-QZk5ihxF42i4R2YLEe0K4BjOfUfxt9g3yzBQZ87lg1s=",
  "js/signin.js": "sha256-Au66avRFF6G6cwxVhyh9rBTcziO6JatJIbeUHnw+0Y4=",
  "js/store.js": "sha256-ZMDHkjAsHHeha9F8r3cGGC5zGYVKl5quTdcA8cdMq64=",
  "js/sync.js": "sha256-QfoUBk349OO4IjBMES3DarSYiKtvNYLwiO66mIJHmCA=",
  "js/time.js": "sha256-tYCqWttVB2Y3djO6yOYpkyt6CnRHw74Dad4tLSqrOvs=",
  "js/update.js": "sha256-Qaus5k1V/UeonOnJPd8xING7fWGLq4AepHV+pfpXUXA=",
  "js/version.js": "sha256-RU/1Dt/6iA5W7DZOCc0lqDP1bcWcftfdHZB6C4sDaoE=",
  "js/voice.js": "sha256-Svg0MBn9dFJUC1do4w508rUfMmiYXMI/6aXHvR15mxk=",
  "js/words.js": "sha256-MzC0RyfFJRhPBhlw4vWrynNKAiWW2iLNLj290fwUZZ8=",
  "manifest.json": "sha256-rwSi9OAyJo7q33aDJQ2DZf3lU48AOLBgo2Nc+ld+ldc=",
  "style.css": "sha256-ipW4icdUzRvnUWggQ/k5Jq8ZISkM3iioDXsHy1z4Epk="
}; // address: checksum, so that a half-updated copy is never kept
const here = (path) => new URL(path, self.registration.scope).href;

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const cache = await caches.open(NAME);
  await Promise.all(Object.entries(FILES).map(async ([path, integrity]) => {
    const res = await fetch(here(path), { cache: 'reload', ...(integrity ? { integrity } : {}) });
    if (!res.ok) throw new Error('missing ' + path);
    await cache.put(here(path), res);
  }));
})()));

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith('call-diary-') && name !== NAME) await caches.delete(name);
  await self.clients.claim();
})()));

// The page asks for the new version only at an opening, and only when no call is being noted.
self.addEventListener('message', (e) => { if (e.data === 'use-new-version') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const path = e.request.url.slice(self.registration.scope.length).split('#')[0];
  if (e.request.mode === 'navigate' && (path.split('?')[0] === '' || path.split('?')[0] === 'index.html')) { e.respondWith(kept('./')); return; }
  if (path === 'config.js') e.respondWith(fresh(path));
  else if (Object.hasOwn(FILES, path)) e.respondWith(kept(path));
});
async function kept(path) { return (await (await caches.open(NAME)).match(here(path))) || fetch(here(path)); }
// The two addresses can change without a new version: ask the network first, for 3 seconds at most.
async function fresh(path) {
  const cache = await caches.open(NAME);
  try {
    const res = await fetch(here(path), { cache: 'no-cache', signal: AbortSignal.timeout(3000) });
    if (!res.ok) throw new Error();
    await cache.put(here(path), res.clone());
    return res;
  } catch (x) { return (await cache.match(here(path))) || Response.error(); }
}
