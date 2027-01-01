/**
 * @author Ry Samir
 * Cookie / appState parser for Account.txt.
 * Accepts: Cookie-Editor JSON export, c3c appState JSON, raw cookie
 * string ("c_user=...; xs=..."), Netscape cookies.txt (incl. #HttpOnly_
 * lines), {cookies:[...]} / {appState:[...]} wrappers, plain object map.
 * Cookie values are never logged by this module.
 */
"use strict";

function stripInstructionLines(content) {
  return String(content || "")
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter(line => {
      const t = line.trim();
      if (!t) return false;
      if (t.startsWith("//")) return false;
      if (t.startsWith("#") && !/^#HttpOnly_/i.test(t)) return false;
      return true;
    })
    .join("\n")
    .trim();
}

function normalizeItem(item) {
  if (!item || typeof item !== "object") return null;
  const key = String(item.key || item.name || "").trim();
  let value = item.value;
  if (!/^[A-Za-z0-9_-]+$/.test(key)) return null;
  if (value === undefined || value === null) return null;
  value = String(value).trim();
  if (!value || value === "..." || value === "deleted") return null;
  if (value.length > 1 && value[0] === '"' && value[value.length - 1] === '"')
    value = value.slice(1, -1);
  // c3c/Cookie-Editor sometimes double-encode xs/fr (%253A). Decode one
  // layer only; single-encoded %3A is what the browser sends, keep it.
  if (/%25[0-9A-Fa-f]{2}/.test(value)) { try { value = decodeURIComponent(value); } catch {} }
  let domain = String(item.domain || ".facebook.com").trim() || ".facebook.com";
  // Cookie-Editor/c3c may give hostOnly facebook.com / www.facebook.com;
  // a domain cookie is what the FCA jar needs to send it to www + m.
  if (/^(www\.|m\.|mbasic\.)?facebook\.com$/i.test(domain)) domain = ".facebook.com";
  if (/^(www\.)?messenger\.com$/i.test(domain)) domain = ".messenger.com";
  const out = {
    key,
    value,
    domain,
    path: item.path || "/",
    hostOnly: false,
    creation: item.creation || new Date().toISOString(),
    lastAccessed: item.lastAccessed || new Date().toISOString()
  };
  // Keep expiry/secure only when sane: a past expiry makes jars drop
  // session cookies silently, so drop expired timestamps instead.
  const exp = Number(item.expirationDate || item.expires || 0);
  if (exp > Date.now() / 1000) out.expirationDate = exp;
  if (item.secure !== undefined) out.secure = !!item.secure;
  return out;
}

function dedupe(items) {
  const byKey = new Map();
  for (const item of items.filter(Boolean)) {
    const id = item.key + "|" + item.domain;
    if (!byKey.has(id)) byKey.set(id, item);
  }
  // facebook.com copies first so auth checks read them before messenger.
  return [...byKey.values()].sort((a,b)=> (/facebook/.test(b.domain)?1:0)-(/facebook/.test(a.domain)?1:0));
}
// MQTT listens on messenger.com hosts: c3c/Cookie-Editor export from
// facebook.com gives only .facebook.com cookies, so the jar sends no
// auth cookie to messenger.com and login succeeds but no message ever
// arrives. Mirror the auth cookies onto .messenger.com.
function withMessengerCopies(appState) {
  const out = [...appState];
  const have = new Set(out.map(i => i.key + "|" + i.domain));
  for (const item of appState) {
    if (!/facebook\.com$/.test(item.domain)) continue;
    if (!["c_user","xs","datr","fr","sb","presence","wd","i_user"].includes(item.key)) continue;
    const id = item.key + "|.messenger.com";
    if (!have.has(id)) { out.push({ ...item, domain: ".messenger.com", hostOnly: false }); have.add(id); }
  }
  return out;
}

function cookieStringToAppState(cookieString) {
  return dedupe(
    String(cookieString)
      .trim()
      .replace(/^cookie:\s*/i, "")
      .split(/[;\n]/)
      .map(pair => {
        const idx = pair.indexOf("=");
        if (idx === -1) return null;
        const key = pair.slice(0, idx).trim();
        if (/^(expires|max-age|domain|path|secure|httponly|samesite)$/i.test(key)) return null;
        return normalizeItem({ key, value: pair.slice(idx + 1) });
      })
  );
}

function isNetScapeCookie(str) {
  return String(str).split(/\r?\n/).some(line =>
    /^#?HttpOnly_?\S*\t|^(\S+)\t(TRUE|FALSE|1|0)\t(\S*)\t(TRUE|FALSE|1|0)\t\d+\t[\w-]+\t/i.test(line.trim())
  );
}

function netScapeToAppState(cookieData) {
  const cookies = [];
  for (const rawLine of String(cookieData).split(/\r?\n/)) {
    let line = rawLine.trim();
    if (!line) continue;
    if (/^#HttpOnly_/i.test(line)) line = line.replace(/^#HttpOnly_/i, "");
    else if (line.startsWith("#")) continue;
    const fields = line.split("\t").map(s => s.trim());
    if (fields.length < 7) continue;
    const item = normalizeItem({
      key: fields[5],
      value: fields.slice(6).join("\t"),
      domain: fields[0],
      path: fields[2] || "/",
      secure: /^(true|1)$/i.test(fields[3]),
      expirationDate: Number(fields[4]) || undefined
    });
    if (item) cookies.push(item);
  }
  return dedupe(cookies);
}

function tryParseJSONAppState(content) {
  let text = String(content || "").trim();
  // Tolerate a JS assignment / trailing semicolon around the JSON.
  text = text.replace(/^(?:const|let|var)\s+\w+\s*=\s*/, "").replace(/;\s*$/, "");
  let parsed;
  try { parsed = JSON.parse(text); }
  catch {
    // Common paste damage: trailing commas.
    try { parsed = JSON.parse(text.replace(/,\s*([}\]])/g, "$1")); }
    catch { return null; }
  }
  let arr = null;
  if (Array.isArray(parsed)) arr = parsed;
  else if (parsed && typeof parsed === "object") {
    for (const k of ["cookies", "appState", "appstate", "data", "cookie", "state"])
      if (Array.isArray(parsed[k])) { arr = parsed[k]; break; }
    if (!arr)
      arr = Object.keys(parsed)
        .filter(k => typeof parsed[k] === "string" || typeof parsed[k] === "number")
        .map(k => ({ key: k, value: String(parsed[k]) }));
  }
  if (!arr || !arr.length) return null;
  const out = withMessengerCopies(dedupe(arr.map(i => typeof i === "string" ? cookieStringToAppState(i)[0] : normalizeItem(i))));
  return out.length ? out : null;
}

function hasRequiredCookies(appState) {
  if (!Array.isArray(appState) || !appState.length) return false;
  const val = key => {
    const item = appState.find(i => i && (i.key || i.name) === key);
    return item ? String(item.value || "") : "";
  };
  const xs = val("xs");
  return /^\d+$/.test(val("c_user")) && xs !== "" && xs !== "deleted" && xs !== "...";
}

function missingAuthCookies(appState) {
  const val = key => {
    const item = Array.isArray(appState) && appState.find(i => i && (i.key || i.name) === key);
    return item ? String(item.value || "") : "";
  };
  const missing = [];
  if (!/^\d+$/.test(val("c_user"))) missing.push("c_user");
  const xs = val("xs");
  if (!xs || xs === "deleted" || xs === "...") missing.push("xs");
  return missing;
}

// Returns {type, data, missing} — missing names only, never values.
// A cookie-ish paste that lacks c_user/xs still returns a type with
// missing filled, so callers can say exactly what is wrong instead
// of a generic invalid / FATAL loop.
function detectAndParseAccount(content) {
  content = stripInstructionLines(content).replace(/^cookie:\s*/i, "");
  if (!content) return null;
  const json = tryParseJSONAppState(content);
  if (json) return { type: "appState", data: json, missing: missingAuthCookies(json) };
  if (/^EAAAA/.test(content.trim())) return { type: "token", data: content.trim(), missing: [] };
  if (isNetScapeCookie(content)) {
    const data = netScapeToAppState(content);
    return { type: "netscape", data: content, appState: withMessengerCopies(data), missing: missingAuthCookies(data) };
  }
  if (/(?:^|[;\n])\s*(?:c_user|xs|datr|fr|sb)\s*=/.test(content)) {
    const data = cookieStringToAppState(content);
    return { type: "cookieString", data: content, appState: withMessengerCopies(data), missing: missingAuthCookies(data) };
  }
  return null;
}

module.exports = {
  stripInstructionLines,
  normalizeItem,
  cookieStringToAppState,
  isNetScapeCookie,
  netScapeToAppState,
  tryParseJSONAppState,
  hasRequiredCookies,
  missingAuthCookies,
  detectAndParseAccount,
  withMessengerCopies
};
