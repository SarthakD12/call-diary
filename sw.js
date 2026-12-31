// Keeps only the app's own files, so that it opens without internet. Tracker details never pass through here:
// anything that is not in FILES goes straight to the network and is not kept.
// tools/release.mjs fills in the two lines below. A file changed without a release never reaches an installed app.
const NAME = 'call-diary-8-3ffd1c3f';
const FILES = {
  "./": "sha256-dMi8Al2aaqZVIuKQeY2pQ6wQOCaTn+CWTDh1PIvXBmI=",
  "colours.css": "sha256-QJk40qNKqhq5N5UtREcNgAmpFkfSvdmnJ6W06LCMoAo=",
  "config.js": "",
  "fonts/mukta-devanagari-400-normal.woff2": "sha256-r8Vq6RT+8VDCgpnNQOKVph9BWYYV6KqagzzXR4Fn9dU=",
  "fonts/mukta-devanagari-700-normal.woff2": "sha256-wEPSOm2MRe/xsBJopg46EwRo/Pt6vK/PQ2PZZsih8Lk=",
  "fonts/mukta-latin-400-normal.woff2": "sha256-UQFox2d4GvLpHIxispuu9Wc7OwBEXpq5f8LQzcmf2MM=",
  "fonts/mukta-latin-700-normal.woff2": "sha256-GQe1vJIsFfTrBUPqAHBMs2Z0W5E2Vt0yZNXm2wPh4nY=",
  "icon-192.png": "sha256-8SgjdKUS1+7I89c5OJqb4j55N+5wRuGmrcOjfVL2M7s=",
  "icon-512.png": "sha256-+kToQOfGpfZVX9yuD28vdzmlk/JFoprRDfRnDCicL4k=",
  "js/app.js": "sha256-rNjwNksh/piB3W4hu42kxH3i49aBGQUg69i6wJW3yLg=",
  "js/calls.js": "sha256-O8prOKgkkT6s9G1iQJXSgzPlpbBU2GJjAMSGlsFJoOA=",
  "js/demo.js": "sha256-kfZRS3q7cE4GFxsc3VEuQTpzURMiexRHY5Ru2r/inPI=",
  "js/dom.js": "sha256-uVqCpFZABoOpMAu8lTOkWDN1XV2YRBLXGGAPXnhlHbM=",
  "js/flow.js": "sha256-34Kb2FOp+AaDzglmyyzjHgGejGDni7rQ59+eO3YTGUA=",
  "js/goal.js": "sha256-Vz2VkIGA+KqQleTLGNmRoD5IbFMnclPkS/BQwZ1iiK4=",
  "js/guard.js": "sha256-zmkk3tsORnGtPxlmmUlXXFeey19jzlHnCzA6Fi9Qipk=",
  "js/helper.js": "sha256-RZpT775HIxoh5Lb9qcLLd8tdn1240vln9Q/d+ZcYgc0=",
  "js/icons.js": "sha256-MVQEZzzudQqIcxZ7kt6UfmfEe/tFB2VmVvt77oCNkiU=",
  "js/log.js": "sha256-nSNUA8O452AkZxazfjay0bZW8m4WO9cqk+M7MW7A+HU=",
  "js/main.js": "sha256-gW0LQHvEIRiRiImJ2AlKXWU61hcaDp5sVRbh/Pi3xzI=",
  "js/notes.js": "sha256-74HozNhfIWVrIfxBGntbatyZmayJASYzPdqBoljdwno=",
  "js/phone.js": "sha256-/I4xkD9QgIpwxGEBn0C/hawIN+WEXiauoF7FbHW94uI=",
  "js/problems.js": "sha256-dPUPUUDrwrDMH3RPYNlCFvuAjymZGw+XmCsZ5I97EvA=",
  "js/reply.js": "sha256-GMZEeC5YqjGWFmciucNcJ4pIQIe27seumXgBVs6Hro0=",
  "js/rules.js": "sha256-FhSVTLDs+jnxgucMGSPrpTzcGf59Qru0GoKdjcvt0L8=",
  "js/screens/after.js": "sha256-SPCqTBtGmnEJgUGtkx86sJPwWdXpNFTpEshja7MFiAI=",
  "js/screens/dates.js": "sha256-y0jmr8w8K5ZFa3tnTcUtk/DMrSdyzmPFCAh/wc+/Sx4=",
  "js/screens/details.js": "sha256-xCEc1bUcdui+rE6/Rzx/tadstdZjesYzxK7p7CRNCD8=",
  "js/screens/done.js": "sha256-BUvaBuD1cotrbkTKrcqPU1x0ZwH91wRtNCM8hezd/rY=",
  "js/screens/dropping.js": "sha256-prHd3ch7nBGsEZ+wwNXqialcbLPim8KyfRk9K5icVNg=",
  "js/screens/girl.js": "sha256-2SHBHnuFeed977KzX4GhWbAUna2a7vpzwnfascRnaTg=",
  "js/screens/home.js": "sha256-n7VfsTjWCc9bX2OWeEjDyGKYRk4LpSelZQnZILYBc0c=",
  "js/screens/later.js": "sha256-gAzMzMc3/zbYOU9Fr8OZBC8VudJ9Zwkz8GQDB8mVu+0=",
  "js/screens/list.js": "sha256-PbPhOocCX6VkWr5HsuhLfCEtsKoEUIcvXt8BcrZIE3I=",
  "js/screens/notice.js": "sha256-5+tYkTgEojT3pQKtPBSMCB/SvpmMDxT8vB6r+NN2dbs=",
  "js/screens/number.js": "sha256-r+ynQ0qiIW/1oOHTDbZfivqcIM8+/bKKCY/ZAjqcDh0=",
  "js/screens/owner.js": "sha256-KZza3rHJsGg7tqrw9JRzIv76f2cOHQ8p8dtTLuE3UU8=",
  "js/screens/profile.js": "sha256-iFilH/VmbuD9W8Xt+BrkzIsvLaEiNg+o7z+04Ye891g=",
  "js/screens/questions.js": "sha256-iCP+M3yjcxSXCswFKOlcnom08WBv+lC+5Va+kIHc/Pc=",
  "js/screens/remind.js": "sha256-ihXhxTs75IzxndQ+oDFfC2YZiFE+hjbplYBwmEnt8Ss=",
  "js/screens/send.js": "sha256-57JMnO+CN0r099lTq9xB7hUe/QRlUkmL5fY70BLZAOA=",
  "js/screens/shared.js": "sha256-6URFXl8yhqy4hPWobq2YFLmPHZbOr81LLLLABIx5p5Y=",
  "js/screens/signout.js": "sha256-xAetAsLL/QuwBoc84jZrsEnyOZLsLgFLzl0v1kYlO5A=",
  "js/screens/someone.js": "sha256-VjmDtR1L8vCauvIP868Kij7UyL69MC88wWOd05i5u/c=",
  "js/screens/which.js": "sha256-QZk5ihxF42i4R2YLEe0K4BjOfUfxt9g3yzBQZ87lg1s=",
  "js/signin.js": "sha256-Au66avRFF6G6cwxVhyh9rBTcziO6JatJIbeUHnw+0Y4=",
  "js/store.js": "sha256-T5rcEvrXK6A7khs2MPw1mijvVQKcryfGepkgRbhmkrg=",
  "js/sync.js": "sha256-8XBH6KbsalWOXxdBXIY2s+5Zx1uo+LCSw0zyZ+LXHU8=",
  "js/time.js": "sha256-tYCqWttVB2Y3djO6yOYpkyt6CnRHw74Dad4tLSqrOvs=",
  "js/update.js": "sha256-Qaus5k1V/UeonOnJPd8xING7fWGLq4AepHV+pfpXUXA=",
  "js/version.js": "sha256-RU/1Dt/6iA5W7DZOCc0lqDP1bcWcftfdHZB6C4sDaoE=",
  "js/voice.js": "sha256-UlGSuiHXByYXKeK3+HI4TxhSFHyPahaU3RnPwaXn3KM=",
  "js/words.js": "sha256-er9sbpnKO5HP45CblPiNF36pcHl36m0V6H2TYJ3x8XE=",
  "manifest.json": "sha256-Jzq9VVHqrROCIqf3hK2UNCtlZKaBQTWyTo8/4A118r0=",
  "style.css": "sha256-XYrnLmldh1e16ltf4blJ9gvJwbdsR76OAS0dLiNYGPA="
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
