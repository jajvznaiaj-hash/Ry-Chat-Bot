/**
 * @author Ry Samir
 * Ry Uptime Guard - 3-day uptime hardening (no guarantee: Facebook can
 * still kill a session; this stops OUR code from dying first).
 * - Caps/TTL-prunes in-memory caches so RAM does not grow for days
 * - Watchdog: hung MQTT (no event 45m) -> reconnect, never login-hammer
 * - Hourly memory log, unref timers so shutdown stays clean
 */
"use strict";
const HOUR = 3600000;
let started = false;
let watchdogActions = [];
function capMap(map, max) {
  if (!map || typeof map.size !== "number") return;
  while (map.size > max) map.delete(map.keys().next().value);
}
function prune() {
  try {
    const g = global.RyChatBot || {};
    capMap(g.onReply, 500); capMap(g.onReaction, 500);
    if (Array.isArray(g.storage5Message) && g.storage5Message.length > 100)
      g.storage5Message.splice(0, g.storage5Message.length - 100);
    if (Array.isArray(g.oldListening) && g.oldListening.length > 5)
      g.oldListening.splice(0, g.oldListening.length - 5);
    const cd = global.client && global.client.countDown;
    if (cd) for (const k of Object.keys(cd)) {
      const v = cd[k];
      if (v && typeof v === "object") for (const u of Object.keys(v))
        if (Date.now() - Number(v[u] || 0) > HOUR) delete v[u];
      if (v && typeof v === "object" && !Object.keys(v).length) delete cd[k];
    }
    const t = global.temp || {};
    for (const k of ["createThreadData","createUserData","createThreadDataError"])
      if (Array.isArray(t[k]) && t[k].length > 200) t[k].splice(0, t[k].length - 200);
  } catch (e) { /* guard must never crash the bot */ }
}
function watchdog() {
  try {
    const g = global.RyChatBot || {};
    if (!g.Listening || !g.lastEventAt) return;
    const idle = Date.now() - g.lastEventAt;
    if (idle < 45 * 60000) return;
    watchdogActions = watchdogActions.filter(t => Date.now() - t < 24 * HOUR);
    if (watchdogActions.length >= 3) return; // quiet groups are not a hang
    watchdogActions.push(Date.now());
    console.log("[RY UPTIME] No MQTT event for " + Math.round(idle/60000) + "m - reconnecting listener (no fresh login).");
    const api = g.fcaApi;
    if (api && typeof api.stopListening === "function" && typeof g.callBackListen === "function") {
      api.stopListening(() => {
        try { g.Listening = api.listenMqtt(g.callBackListen); g.lastEventAt = Date.now(); }
        catch (e) { console.log("[RY OFF?] Re-listen failed (bot off na, next watchdog-e abar try):", e.message); g.lastEventAt = Date.now(); }
      });
    } else { console.log("[RY OFF?] MQTT listener nai/API nai - process off na kore wait, FCA reconnect / relogin nijei korbe."); g.lastEventAt = Date.now(); }
  } catch (e) { /* never crash */ }
}
function start() {
  if (started) return; started = true;
  setInterval(prune, 5 * 60000).unref();
  setInterval(watchdog, 5 * 60000).unref();
  setInterval(() => {
    const m = process.memoryUsage();
    console.log("[RY UPTIME] uptime " + Math.round(process.uptime()/3600) + "h, RAM " +
      Math.round(m.rss/1048576) + "MB, heap " + Math.round(m.heapUsed/1048576) + "MB");
    if (global.gc && m.heapUsed / m.heapTotal > 0.9) global.gc();
  }, HOUR).unref();
  console.log("[RY UPTIME] Guard on: cache caps + MQTT watchdog + memory watch (author Ry Samir).");
}
module.exports = { start, prune, watchdog, capMap };
