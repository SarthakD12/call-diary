// Keeps only the app's own files, so that it opens without internet. Tracker details never pass through here:
// anything that is not in FILES goes straight to the network and is not kept.
// tools/release.py fills in the two lines below. A file changed without a release never reaches an installed app.
const NAME = 'call-diary-7-80829cfc';
const FILES = {
  "./": "sha256-rx8zG9+UzXcDp0fIXwWfxNtB0RJ9UG1BQ3zRfIcHmVw=",
  "colours.css": "sha256-YqW7AFBQEBc0wmPgpmNIJI99wt+R2/kc24gNkRT2yv4=",
  "config.js": "",
  "fonts/mukta-devanagari-400-normal.woff2": "sha256-r8Vq6RT+8VDCgpnNQOKVph9BWYYV6KqagzzXR4Fn9dU=",
  "fonts/mukta-devanagari-700-normal.woff2": "sha256-wEPSOm2MRe/xsBJopg46EwRo/Pt6vK/PQ2PZZsih8Lk=",
  "fonts/mukta-latin-400-normal.woff2": "sha256-UQFox2d4GvLpHIxispuu9Wc7OwBEXpq5f8LQzcmf2MM=",
  "fonts/mukta-latin-700-normal.woff2": "sha256-GQe1vJIsFfTrBUPqAHBMs2Z0W5E2Vt0yZNXm2wPh4nY=",
  "icon-192.png": "sha256-8SgjdKUS1+7I89c5OJqb4j55N+5wRuGmrcOjfVL2M7s=",
  "icon-512.png": "sha256-+kToQOfGpfZVX9yuD28vdzmlk/JFoprRDfRnDCicL4k=",
  "js/app.js": "sha256-M+x4X4LklZC9lXTVROPOhbxCfwgpMpqa9oaOUnx7QxQ=",
  "js/demo.js": "sha256-cmaPtKyewGz+SBaGbPW5eQvm21S1ZVM5wG2fGxDZ5ao=",
  "js/dom.js": "sha256-uVqCpFZABoOpMAu8lTOkWDN1XV2YRBLXGGAPXnhlHbM=",
  "js/goal.js": "sha256-Vz2VkIGA+KqQleTLGNmRoD5IbFMnclPkS/BQwZ1iiK4=",
  "js/guard.js": "sha256-zmkk3tsORnGtPxlmmUlXXFeey19jzlHnCzA6Fi9Qipk=",
  "js/helper.js": "sha256-RZpT775HIxoh5Lb9qcLLd8tdn1240vln9Q/d+ZcYgc0=",
  "js/icons.js": "sha256-MVQEZzzudQqIcxZ7kt6UfmfEe/tFB2VmVvt77oCNkiU=",
  "js/log.js": "sha256-nSNUA8O452AkZxazfjay0bZW8m4WO9cqk+M7MW7A+HU=",
  "js/main.js": "sha256-f9jFNCiQsk5FQmEPBM4qcnmxKH+socp53fYc4s0VM2U=",
  "js/notes.js": "sha256-74HozNhfIWVrIfxBGntbatyZmayJASYzPdqBoljdwno=",
  "js/phone.js": "sha256-/I4xkD9QgIpwxGEBn0C/hawIN+WEXiauoF7FbHW94uI=",
  "js/problems.js": "sha256-dPUPUUDrwrDMH3RPYNlCFvuAjymZGw+XmCsZ5I97EvA=",
  "js/reply.js": "sha256-GeVDXBN+bIviZ6jF7WNuusOwUXXKE1w0Q8UZYD931H4=",
  "js/rules.js": "sha256-fs7rP3o/Srq0NDDcEWOVZxaLrrtDKtIBwvRiJibxPm8=",
  "js/screens/after.js": "sha256-m5wCMWbF8q3t4cefdiNf9QrnH6eYVUoZXIFW0g/khA4=",
  "js/screens/dates.js": "sha256-y0jmr8w8K5ZFa3tnTcUtk/DMrSdyzmPFCAh/wc+/Sx4=",
  "js/screens/details.js": "sha256-xCEc1bUcdui+rE6/Rzx/tadstdZjesYzxK7p7CRNCD8=",
  "js/screens/done.js": "sha256-2PZYkUDFAlSHDKAXRU0cuYRl2wOJ7Gnu8WdLk53nPao=",
  "js/screens/dropping.js": "sha256-prHd3ch7nBGsEZ+wwNXqialcbLPim8KyfRk9K5icVNg=",
  "js/screens/girl.js": "sha256-+XsL3uThO6g8ZoqCigqDeW3jDthivBghWXwKOWpf8+w=",
  "js/screens/home.js": "sha256-pz4QSex/p0AtH9GgM36H+YVFU5Abb3sye/7srI62hRY=",
  "js/screens/later.js": "sha256-40ixU5DxM6/8BFljg0Sa/eANqchW5jdKLm2Av1zUZfc=",
  "js/screens/list.js": "sha256-YgQGKbziaVkfID00hLd8mwoWlMk9qQCUfVAc1hllKWg=",
  "js/screens/message.js": "sha256-FPSNMUf2XwXPymgN8Rh54+GSFps+ngyCIe3+0Dl8Bv4=",
  "js/screens/notice.js": "sha256-5+tYkTgEojT3pQKtPBSMCB/SvpmMDxT8vB6r+NN2dbs=",
  "js/screens/profile.js": "sha256-iFilH/VmbuD9W8Xt+BrkzIsvLaEiNg+o7z+04Ye891g=",
  "js/screens/questions.js": "sha256-Xpbtn9f3hL3k88PMHLg3hwaxR7F0vnBrkRleK6qvZuA=",
  "js/screens/sent.js": "sha256-pXExXpWnRbwqkIng1hp5m33R5Eu0MM+itWx3wgrKSbk=",
  "js/screens/shared.js": "sha256-XdQUMi46yrTqFnMvJQs7a/HvqHsEvRY0tklgc1/tIJA=",
  "js/screens/signout.js": "sha256-xAetAsLL/QuwBoc84jZrsEnyOZLsLgFLzl0v1kYlO5A=",
  "js/screens/which.js": "sha256-GKrnU4iRWR7keQTR2t0U606P4Sjqs44GKad9fdBMmCU=",
  "js/signin.js": "sha256-Au66avRFF6G6cwxVhyh9rBTcziO6JatJIbeUHnw+0Y4=",
  "js/store.js": "sha256-T5rcEvrXK6A7khs2MPw1mijvVQKcryfGepkgRbhmkrg=",
  "js/sync.js": "sha256-Wfg0ZNg5GcSC5JydyG3+1hWqt+kPI/hvIVCVf7Ecr1Q=",
  "js/time.js": "sha256-tYCqWttVB2Y3djO6yOYpkyt6CnRHw74Dad4tLSqrOvs=",
  "js/update.js": "sha256-Qaus5k1V/UeonOnJPd8xING7fWGLq4AepHV+pfpXUXA=",
  "js/version.js": "sha256-G2nuhmRntO2VSR9gp4qCS/t2JG9KWANDDtKG9h7av6w=",
  "js/voice.js": "sha256-UlGSuiHXByYXKeK3+HI4TxhSFHyPahaU3RnPwaXn3KM=",
  "js/words.js": "sha256-8z6xyQW3IIULT2j+DZsUzfVRy/H5fHojsMx322Cu2Jw=",
  "manifest.json": "sha256-wrQMsZjRWnrM/ImLllAUIuZBsVpvybY/RTMZxisxofQ=",
  "style.css": "sha256-hiG1Lbd2YaTe3OEkW8Y/gAEwYNbQSles7eWVMrRsTv8="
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
