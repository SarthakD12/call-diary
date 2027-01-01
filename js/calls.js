// "Someone called": where her recent calls come from. A web page cannot read the phone's call log, so this is the one place
// a later Android part plugs in. A source gives [{dial: '+91…', at: milliseconds, type: 'in' | 'missed' | 'out', name}].
let source = null;
export const useCalls = (fn) => { source = fn; };
export const hasCalls = () => !!source;
// WhatsApp calls stay inside the companion, which lists them itself. Only the sample app has a source here.
let waSource = null;
export const useWaCalls = (fn) => { waSource = fn; };
export const recentWaCalls = async () => { try { return waSource ? (await waSource()).sort((a, z) => z.at - a.at).slice(0, 30) : []; } catch { return []; } };
/** The newest first; only calls that came to her. Nothing if there is no source or it fails. */
export async function recentCalls() {
  try {
    const list = source ? await source() : [];
    return list.filter((c) => /^\+\d{8,15}$/.test(c?.dial) && Number.isFinite(c.at) && c.type !== 'out').sort((a, z) => z.at - a.at).slice(0, 30);
  } catch { return []; }
}
/** Those on her lists who have this number. More than one: she picks. */
export const whose = (girls, dial) => girls.filter((g) => g.numbers.some((n) => n.dial === dial));
