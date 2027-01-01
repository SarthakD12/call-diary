// Keeps only the app's own files, so that it opens without internet. Tracker details never pass through here:
// anything that is not in FILES goes straight to the network and is not kept.
// tools/release.mjs fills in the two lines below. A file changed without a release never reaches an installed app.
<<<<<<< HEAD
<<<<<<< HEAD
const NAME = 'call-diary-9-358c8684';
=======
const NAME = 'call-diary-8-26712be9';
>>>>>>> origin/v8-local
=======
const NAME = 'call-diary-8-fa47284d';
>>>>>>> origin/v8-local
const FILES = {
  "./": "sha256-086veDJQUr9xe3cunyRi7qkP4+PwHK6OE3X9dYWnZzc=",
  "colours.css": "sha256-R1Ct7Ws/KeuBcnsRbAmp2xRngBY2PTslG2YjcyCx2eg=",
  "config.js": "",
  "fonts/mukta-devanagari-400-normal.woff2": "sha256-r8Vq6RT+8VDCgpnNQOKVph9BWYYV6KqagzzXR4Fn9dU=",
  "fonts/mukta-devanagari-700-normal.woff2": "sha256-wEPSOm2MRe/xsBJopg46EwRo/Pt6vK/PQ2PZZsih8Lk=",
  "fonts/mukta-latin-400-normal.woff2": "sha256-UQFox2d4GvLpHIxispuu9Wc7OwBEXpq5f8LQzcmf2MM=",
  "fonts/mukta-latin-700-normal.woff2": "sha256-GQe1vJIsFfTrBUPqAHBMs2Z0W5E2Vt0yZNXm2wPh4nY=",
  "icon-192.png": "sha256-FVzuUpOvp5ptNFmkJmqlIreiMUOltu02pME6itTMu8o=",
  "icon-512.png": "sha256-DQ6BxpfRZDcvIs34XCohGesn+PeIniaotlf8xrnWDFo=",
  "js/app.js": "sha256-hdLRc2FoksXcFoMl0LjebtFe4obm3jjVQoMNhZXyqig=",
  "js/calllog.js": "sha256-rBXb/9/Ud0uMj700cFPUrrVPAcONRj1MLmDbXZr/FgY=",
  "js/calls.js": "sha256-sUiI3vr3xXSE9lGImLav1KnFBb7LX0FJ8MMqiJT5mOg=",
  "js/demo.js": "sha256-JhjuzLANI6WbF8ymcFVMQBHh8T3Lvqu8Nvj0xvxDHyQ=",
  "js/dom.js": "sha256-uVqCpFZABoOpMAu8lTOkWDN1XV2YRBLXGGAPXnhlHbM=",
  "js/flow.js": "sha256-cqYxPa0Keboa2G21p7nHAYFurvDKCa4DI4ExZ7s2gxo=",
  "js/goal.js": "sha256-WxFsgMXVBZAMqkNK39/0dfJimeNJYgtrJtDYrbfw0xA=",
  "js/guard.js": "sha256-zmkk3tsORnGtPxlmmUlXXFeey19jzlHnCzA6Fi9Qipk=",
  "js/helper.js": "sha256-dI06WRY5IJedng0tkOybO1EgLgVlm3LEjXNuOz60q1M=",
  "js/icons.js": "sha256-oJb9vPMtkpOiKF8sFvQuoYcI/9p9CJ3evNY6RZ6QMd8=",
  "js/log.js": "sha256-nSNUA8O452AkZxazfjay0bZW8m4WO9cqk+M7MW7A+HU=",
  "js/main.js": "sha256-Ri9xENfKCO3K86Fe5N7aCNT0/7SCsSc9xgKGdrsDhBU=",
  "js/notes.js": "sha256-74HozNhfIWVrIfxBGntbatyZmayJASYzPdqBoljdwno=",
  "js/phone.js": "sha256-/I4xkD9QgIpwxGEBn0C/hawIN+WEXiauoF7FbHW94uI=",
  "js/photos.js": "sha256-TyK0M8hgbmEWXaE7CUugb4FU7wWsYJ5HkzLFjwAvUoo=",
  "js/problems.js": "sha256-dPUPUUDrwrDMH3RPYNlCFvuAjymZGw+XmCsZ5I97EvA=",
  "js/reply.js": "sha256-+sb6ljC3LlV6Urm76m2edHyXd9b3w49W4wgx4uqRVSo=",
  "js/rules.js": "sha256-pgiCMAsCUJ0ulE2WYLeXBgmZoluttl2dHJ67Xo/Syr0=",
  "js/screens/after.js": "sha256-Fyp0gxNWQFkfSmC78XIQxLJDyog4wuc8Vf2l/dmzdc8=",
  "js/screens/allow.js": "sha256-uuXLZ1ZA/uPj4K4mGdS0zvVJDuQQchHO4IKhOjwynoY=",
  "js/screens/confirm.js": "sha256-ZhGrg/iWwp+MZ6JXMl6s+5O3yTjPJM3FIjKYsPLQPfM=",
  "js/screens/dates.js": "sha256-y0jmr8w8K5ZFa3tnTcUtk/DMrSdyzmPFCAh/wc+/Sx4=",
  "js/screens/details.js": "sha256-xCEc1bUcdui+rE6/Rzx/tadstdZjesYzxK7p7CRNCD8=",
  "js/screens/done.js": "sha256-Zhq9+AmFfB0dFYeTasAGV7gyXFtQ/ciSnxnx39v5hf4=",
  "js/screens/dropping.js": "sha256-/M1z5Ry6mjo5sIaibWUASD3MZIRsJNfwHbRqjXq68+Y=",
  "js/screens/girl.js": "sha256-FfIC4qlFbtVY99s1TWn0cQoqlsQ95G1TJi26pqNAydA=",
  "js/screens/home.js": "sha256-TCD86bVcILOMiJ85Vp5iVdI4rYpEZgVC6WqVCid8W/I=",
  "js/screens/later.js": "sha256-WQZwGpwTIftvW0AMXwLN0vyFDMVic0nqhys4pXwpa18=",
  "js/screens/list.js": "sha256-gp9p33qPEiZFTCCWXNs6k3NgN4337JVA9iWsaheqJTg=",
  "js/screens/notice.js": "sha256-5+tYkTgEojT3pQKtPBSMCB/SvpmMDxT8vB6r+NN2dbs=",
  "js/screens/number.js": "sha256-mod8xu/QpSJw5SHhDpagCzVfREkzC7TAc3HkTeR6tro=",
  "js/screens/owner.js": "sha256-KQIAce3D9NbeiLNCQTQFwKYaNH00dQB5lWzNXH+osso=",
  "js/screens/profile.js": "sha256-91FYja07gHftTHaIDyWmuXmEfCBB766z2v7ZL3/MoCg=",
  "js/screens/questions.js": "sha256-zXJ5IPXE7QA4xFPSowlvVzYF7yzTpoHoWhwDIZgnfKo=",
  "js/screens/remind.js": "sha256-hXSgrzyHkblFVyvCxlmKApXtO8oVRm+gJeKpWgRclrI=",
  "js/screens/send.js": "sha256-FO83EFu+ODpHLQe/hLF0kILARDuFru6Zq5bJ1bFqt+M=",
  "js/screens/shared.js": "sha256-LU+Nyl93mWLfk3rMlg6OGcGw9N2P/BnlKPR66eROmQs=",
  "js/screens/signout.js": "sha256-xAetAsLL/QuwBoc84jZrsEnyOZLsLgFLzl0v1kYlO5A=",
  "js/screens/someone.js": "sha256-kBItKrgReeI9fOLHnU87BBu3tC6Ie+LE+cV9IL5fl30=",
  "js/screens/which.js": "sha256-QZk5ihxF42i4R2YLEe0K4BjOfUfxt9g3yzBQZ87lg1s=",
  "js/signin.js": "sha256-Au66avRFF6G6cwxVhyh9rBTcziO6JatJIbeUHnw+0Y4=",
  "js/store.js": "sha256-ZMDHkjAsHHeha9F8r3cGGC5zGYVKl5quTdcA8cdMq64=",
  "js/sync.js": "sha256-awtGkVvtlALcwkijfKReCh/RtNcV9H1MiDAkBoj2EMc=",
  "js/time.js": "sha256-tYCqWttVB2Y3djO6yOYpkyt6CnRHw74Dad4tLSqrOvs=",
  "js/update.js": "sha256-Qaus5k1V/UeonOnJPd8xING7fWGLq4AepHV+pfpXUXA=",
  "js/version.js": "sha256-fBOMo8QcZlZivJxpoHt55HibuFjwhejwk0O931ONrmk=",
  "js/voice.js": "sha256-Svg0MBn9dFJUC1do4w508rUfMmiYXMI/6aXHvR15mxk=",
  "js/words.js": "sha256-IhVTsjyMg+rg8qkIiLUx26cvhj5Xmalo8xmF3QVduVY=",
  "manifest.json": "sha256-rwSi9OAyJo7q33aDJQ2DZf3lU48AOLBgo2Nc+ld+ldc=",
  "style.css": "sha256-kzd7WaR9klzxANSZ71lMdFnRM/MhoNnxMRvMnNPCTFs="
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
