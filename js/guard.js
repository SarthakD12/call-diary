// Runs first and needs nothing else. If the app itself cannot start, it says so in plain words; nothing saved is touched.
if (window.top !== window.self) document.documentElement.hidden = true; // never inside another page
else {
  const late = () => { if (!window.CALL_DIARY_STARTED) document.getElementById('late').hidden = false; };
  setTimeout(late, 20000);
  addEventListener('error', () => setTimeout(late, 1000));
  addEventListener('unhandledrejection', () => setTimeout(late, 1000));
  document.addEventListener('DOMContentLoaded', () => document.getElementById('lateAgain').addEventListener('click', () => location.reload()));
}
