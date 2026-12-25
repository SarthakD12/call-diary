// Keeps only the app's own files, so that it opens without internet. Tracker details never pass through here:
// anything that is not in FILES goes straight to the network and is not kept.
// tools/release.py fills in the two lines below. A file changed without a release never reaches an installed app.
const NAME = 'call-diary-1-e2b384c5';
const FILES = {
  "./": "sha256-bNtRJUflOxOJCxfe8x8S6mq4buyB4ydLVH4s0MDwFEc=",
  "colours.css": "sha256-WCrsd/OXMfgVYKGxlX0mN+LZXZW+wqTeQAlRPBRbyxo=",
  "config.js": "",
  "fonts/mukta-devanagari-400-normal.woff2": "sha256-r8Vq6RT+8VDCgpnNQOKVph9BWYYV6KqagzzXR4Fn9dU=",
  "fonts/mukta-devanagari-700-normal.woff2": "sha256-wEPSOm2MRe/xsBJopg46EwRo/Pt6vK/PQ2PZZsih8Lk=",
  "fonts/mukta-latin-400-normal.woff2": "sha256-UQFox2d4GvLpHIxispuu9Wc7OwBEXpq5f8LQzcmf2MM=",
  "fonts/mukta-latin-700-normal.woff2": "sha256-GQe1vJIsFfTrBUPqAHBMs2Z0W5E2Vt0yZNXm2wPh4nY=",
  "icon-192.png": "sha256-8SgjdKUS1+7I89c5OJqb4j55N+5wRuGmrcOjfVL2M7s=",
  "icon-512.png": "sha256-+kToQOfGpfZVX9yuD28vdzmlk/JFoprRDfRnDCicL4k=",
  "js/app.js": "sha256-tCNuccZn0JLoy3B7a/NMSNxmLbVORUqFBoMZxXoYVMY=",
  "js/demo.js": "sha256-CcmW024sdFLeWMNX+eQHyjR37xn6/Jm4kJtl0cR7384=",
  "js/dom.js": "sha256-WuGIUKB4+AmyMr36Zco+iLHJe19vMN5jLAM6AWTOf+Y=",
  "js/goal.js": "sha256-Vz2VkIGA+KqQleTLGNmRoD5IbFMnclPkS/BQwZ1iiK4=",
  "js/guard.js": "sha256-zmkk3tsORnGtPxlmmUlXXFeey19jzlHnCzA6Fi9Qipk=",
  "js/helper.js": "sha256-OtCX04JSBtmkz072f6YFv7nJBimVthHspqJ0XZsmNPc=",
  "js/icons.js": "sha256-MVQEZzzudQqIcxZ7kt6UfmfEe/tFB2VmVvt77oCNkiU=",
  "js/log.js": "sha256-nSNUA8O452AkZxazfjay0bZW8m4WO9cqk+M7MW7A+HU=",
  "js/main.js": "sha256-IU4usADUB4Exyf2Pr2jbMtdTDizedBO2ZuixRnJX3pY=",
  "js/notes.js": "sha256-74HozNhfIWVrIfxBGntbatyZmayJASYzPdqBoljdwno=",
  "js/phone.js": "sha256-/I4xkD9QgIpwxGEBn0C/hawIN+WEXiauoF7FbHW94uI=",
  "js/problems.js": "sha256-dPUPUUDrwrDMH3RPYNlCFvuAjymZGw+XmCsZ5I97EvA=",
  "js/reply.js": "sha256-htH+y4N8YHKh2sLhXY1Il3CEVRx+qLbqjCJFzJZ7lA8=",
  "js/rules.js": "sha256-ZH4lowZmfoTRUlyHHmfCIIDlNOZuzud9PyanszlqQhs=",
  "js/screens/after.js": "sha256-9OhaYNGye2KswrDrsO4xdvL6oBPMNh/ALSm/yDTBR+M=",
  "js/screens/details.js": "sha256-C07UOMC52j3Sp8kBs1SRYWgdvaxXSezo+wSrGhUmAmw=",
  "js/screens/done.js": "sha256-MqCDe8JDMY45GZ5Tei/TXFzEVqnOLe3ObJP55+Rx1zQ=",
  "js/screens/girl.js": "sha256-4o3/Ux8lLqcvvTQSc+hC4HTWZJBXfZlyCEnKPeim3C4=",
  "js/screens/home.js": "sha256-mb/1BWDr5EPC5vnyMiLZ9WyaPnwBcSpiop2/WTtFeoU=",
  "js/screens/later.js": "sha256-QM+KuIUjsKsZrX58hKOoOiJByGcnnquaPGXhCWQoptM=",
  "js/screens/list.js": "sha256-+hVuvPQRKQA0XFWhUbb6cwiAY/ep08dbDf9kB8ccP24=",
  "js/screens/message.js": "sha256-Fi46c/jkavLxhayXMJw5gQWzUr05zq11qJ1mNtpOMGM=",
  "js/screens/notice.js": "sha256-5+tYkTgEojT3pQKtPBSMCB/SvpmMDxT8vB6r+NN2dbs=",
  "js/screens/profile.js": "sha256-j8s0ltPDMgDd4R7WvCG0EPAqSlxvTnOEFupe5a7DfK0=",
  "js/screens/questions.js": "sha256-5hvF6wKnm6F+xoWFrNqWtrbToJyD7tIE4qcToxprtkk=",
  "js/screens/sent.js": "sha256-i7qQZWsxisF4/V5VTjYTAniPVDgkDfiG62G9d0J5wOs=",
  "js/screens/shared.js": "sha256-l+lC4gVVJXgyYbW0DZrf/IkVsJ4i0sQuzoekpF6+XMw=",
  "js/screens/signout.js": "sha256-xAetAsLL/QuwBoc84jZrsEnyOZLsLgFLzl0v1kYlO5A=",
  "js/signin.js": "sha256-gp8fU7kJ+zMALbn+mLY7tE+wtDRDeKwU20CIxOr0mQk=",
  "js/store.js": "sha256-CxbjWR9IDEHbMX03yr2KXiFu1t+sYxFoLbWppCxHsrM=",
  "js/sync.js": "sha256-DwDJaYScCzn9YiLRL8VoIE3hNJiu9iFqV40hpzYRQMs=",
  "js/time.js": "sha256-tYCqWttVB2Y3djO6yOYpkyt6CnRHw74Dad4tLSqrOvs=",
  "js/update.js": "sha256-Qaus5k1V/UeonOnJPd8xING7fWGLq4AepHV+pfpXUXA=",
  "js/version.js": "sha256-v2TlBgijouBPVfbZVIKZD5+nGTUBdpgAhvYlp06iwDg=",
  "js/voice.js": "sha256-gtS//bLbzkprBZnYcIXBDIJZbW2EomH2r0tk3/yBWKs=",
  "js/words.js": "sha256-8K/8Ri2738syYTuJNBdcn4+Y15Mp7I0THV3sraWpuAA=",
  "manifest.json": "sha256-wrQMsZjRWnrM/ImLllAUIuZBsVpvybY/RTMZxisxofQ=",
  "style.css": "sha256-oHESpQ7U1XOgwzpqMr+JifAJMul4F+kMm7dJbtfWIKY="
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
