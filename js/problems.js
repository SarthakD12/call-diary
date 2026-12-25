// Keeps a fault in one part from stopping the rest, and remembers the reason ("App details" shows it).
const found = new Map();
let tell = () => {};
export const onProblem = (fn) => { tell = fn; };

export function problem(part, error) {
  if (!found.has(part)) try { tell(part); } catch { /* the log may be the part that fails */ }
  found.set(part, part + ': ' + String(error?.message || error).slice(0, 200));
}
export const problems = () => [...found.values()];

/** Does the work; if it fails, notes why and gives "instead". */
export function safely(part, work, instead = null) {
  try { return work(); } catch (error) { problem(part, error); return instead; }
}

/** Loads a file the app can live without. Null if it cannot be loaded. */
export async function optional(part, file) {
  try { return await import(file); } catch (error) { problem(part, error); return null; }
}
