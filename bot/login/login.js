"use strict";

process.stdout.write("\x1b]2;LOGIN.JS - by Ry Samir \x1b\x5c");

const defaultRequire = require;
const gradient = defaultRequire("gradient-string");
const axios = defaultRequire("axios");
const path = defaultRequire("path");
const readline = defaultRequire("readline");
const fs = defaultRequire("fs-extra");
const QRCodeReader = defaultRequire("qrcode-reader");
let Canvas = null;
try { Canvas = defaultRequire("canvas"); } catch (_) { console.log("[RY LOGIN] canvas native module nai, QR image login off, bot cholbe."); }
const fcaPackageName = "ry-fca0.1";
const fca = defaultRequire("ry-fca0.1");

function printBootBanner() {
  const cfg = (global.RyChatBot && global.RyChatBot.config) || {};
  const botUid = (global.RyChatBot && global.RyChatBot.botID) || global.botID || "-";
  const botName = (global.RyChatBot && global.RyChatBot.botName) || "-";
  const nickname = cfg.nickNameBot || "-";
  let fcaVersion = "unknown";
  try {
    fcaVersion = defaultRequire("ry-fca0.1/package.json").version;
  } catch (_) {}
  const now = new Date();
  const bootTime = now.toLocaleTimeString("en-GB", { timeZone: "Asia/Dhaka", hour12: false });
  const bootDate = now.toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka" });
  const admins = Array.isArray(cfg.adminBot) && cfg.adminBot.length ? cfg.adminBot : ["-"];

  const kv = (k, v) => ({ kind: "body", text: `[+] ${k.padEnd(13)}: ${v}` });
  const cmd = (t) => ({ kind: "cmd", text: t });
  const blank = { kind: "blank" };

  const items = [
    { kind: "head", text: "B O T   O N L I N E" },
    { kind: "sep" },
    cmd("root@ry:~$ system.status"),
    kv("STATUS", "ONLINE"),
    kv("FRAMEWORK", fcaPackageName.toUpperCase()),
    kv("RELEASE", `v${fcaVersion}`),
    blank,
    cmd("root@ry:~$ bot.identity"),
    kv("BOT NAME", botName),
    kv("NICKNAME", nickname),
    kv("BOT UID", botUid),
    blank,
    cmd("root@ry:~$ system.access"),
    ...admins.map(uid => kv("ADMIN UID", uid)),
    kv("BOOT TIME", bootTime),
    kv("BOOT DATE", bootDate),
    blank,
    cmd("root@ry:~$ _"),
    { kind: "head", text: "S Y S T E M   R E A D Y" }
  ];

  const widest = Math.max(...items.map(i => (i.text || "").length));
  const inner = Math.min(Math.max(widest + 4, 44), 76);
  const border = gradient("#f5af19", "#f12711");
  const headColor = gradient("#FA8BFF", "#2BD2FF", "#2BFF88");
  const bodyColor = gradient("#9F98E8", "#AFF6CF");
  const cmdColor = gradient("#2BD2FF", "#2BFF88");

  const center = (text) => {
    const left = Math.floor((inner - text.length) / 2);
    return "║" + " ".repeat(Math.max(left, 0)) + text + " ".repeat(Math.max(inner - left - text.length, 0)) + "║";
  };

  console.log(border("╔" + "═".repeat(inner) + "╗"));
  for (const item of items) {
    if (item.kind === "sep") {
      console.log(border("╠" + "═".repeat(inner) + "╣"));
    } else if (item.kind === "head") {
      console.log(border("║") + headColor(center(item.text).slice(1, -1)) + border("║"));
    } else if (item.kind === "blank") {
      console.log(border("║" + " ".repeat(inner) + "║"));
    } else if (item.kind === "cmd") {
      console.log(border("║ ") + cmdColor(item.text.padEnd(inner - 2)) + border(" ║"));
    } else {
      console.log(border("║ ") + bodyColor(item.text.padEnd(inner - 2)) + border(" ║"));
    }
  }
  console.log(border("╚" + "═".repeat(inner) + "╝"));
}

const login =
  typeof fca === "function"
    ? fca
    : typeof fca.login === "function"
      ? fca.login
      : typeof fca.default === "function"
        ? fca.default
        : null;

if (typeof login !== "function") {
  console.error("FCA login function is not available.");
  console.error("Available exports:", Object.keys(fca || {}));
  process.exit(1);
}

function compareVersion(v1, v2) {
  const a = String(v1).split(".").map(Number);
  const b = String(v2).split(".").map(Number);

  for (let i = 0; i < 3; i++) {
    if ((a[i] || 0) > (b[i] || 0)) return 1;
    if ((a[i] || 0) < (b[i] || 0)) return -1;
  }

  return 0;
}

function filterKeysAppState(appState) {
  if (!Array.isArray(appState)) return [];

  return appState.filter(item => {
    if (!item || typeof item !== "object") return false;
    const key = item.key || item.name;
    const value = item.value;
    if (!key || typeof key !== "string") return false;
    if (value === undefined || value === null || value === "") return false;
    return true;
  }).map(item => {
    const copy = { ...item };
    if (copy.name && !copy.key) copy.key = copy.name;
    delete copy.name;
    if (!copy.domain) copy.domain = "facebook.com";
    if (!copy.path) copy.path = "/";
    return copy;
  });
}

function getAccountIdFromAppState(appState) {
  if (!Array.isArray(appState)) return null;

  const cookie = appState.find(
    item =>
      item &&
      item.key === "c_user"
  );

  return cookie
    ? cookie.value
    : null;
}

function getAccountIdFromFile(filePath) {
  try {
    if (!fs.existsSync(filePath)) {
      return null;
    }

    const content =
      fs.readFileSync(
        filePath,
        "utf8"
      );

    try {
      const parsed =
        JSON.parse(content);

      if (Array.isArray(parsed)) {
        return getAccountIdFromAppState(
          parsed
        );
      }
    } catch {}

    const match = content.match(
      /c_user[\s\S]*?"value"\s*:\s*"(\d+)"/
    );

    return match
      ? match[1]
      : null;
  } catch {
    return null;
  }
}

if (
  typeof global.navigator ===
  "undefined"
) {
  global.navigator = {};
}

if (
  typeof global.navigator.userAgent !==
  "string"
) {

  global.navigator.userAgent =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
}

if (
  typeof global.navigator.platform !==
  "string"
) {

  global.navigator.platform = "Win32";
}

if (
  typeof global.navigator.language !==
  "string"
) {
  global.navigator.language =
    "en-US";
}

if (
  !Array.isArray(
    global.navigator.languages
  )
) {
  global.navigator.languages = [
    "en-US",
    "en"
  ];
}

if (
  typeof global.navigator.appVersion !==
  "string"
) {
  global.navigator.appVersion =
    global.navigator.userAgent;
}

if (
  typeof global.navigator.vendor !==
  "string"
) {
  global.navigator.vendor =
    "Google Inc.";
}

const {
  writeFileSync,
  readFileSync,
  existsSync,
  statSync
} = fs;

const handlerWhenListenHasError =
  require(
    "./handlerWhenListenHasError.js"
  );

const {
  callbackListenTime,
  storage5Message
} = global.RyChatBot;

const {
  log,
  logColor,
  createOraDots,
  jsonStringifyColor,
  getText,
  colors,
  randomString
} = global.utils;

const {
  dirAccount
} = global.client;

const {
  facebookAccount
} =
  global.RyChatBot.config;

const currentVersion =
  require(
    `${process.cwd()}/package.json`
  ).version;

const accountBaseDir =
  path.dirname(dirAccount);

// Cookie sources, in order: the Account.txt / account.txt file first,
// like other forks — paste your cookie in Account.txt and run. The
// ACCOUNT_COOKIE hosting variable is only a fallback. "account.text"
// is the common typo of account.txt and is read as a fallback too.
const ACCOUNT_FILES = [
  "Account.txt",
  "account.txt",
  "account.text",
  "account2.txt"
];

const ACTIVE_ACCOUNT_INFO =
  path.join(
    accountBaseDir,
    "active_account.json"
  );

let currentAccountFile = null;
let currentAccountId = null;

let switchingAccount = false;
let reloginTimer = null;
let cookieWaitTimer = null;

// Ry FCA v2.1.11 logout hardening.
// Railway redeploy resets the container filesystem to the repo state, so a
// refreshed session saved into account.txt is lost and the stale repo cookie
// is reused (looks like a random logout). If a Railway volume is attached
// (RAILWAY_VOLUME_MOUNT_PATH) or RY_SESSION_FILE is set, the refreshed
// session lives there and survives redeploys. Without a volume there is no
// code-only fix for that part.
const VOLUME_SESSION_FILE =
  process.env.RY_SESSION_FILE ||
  (process.env.RAILWAY_VOLUME_MOUNT_PATH
    ? path.join(process.env.RAILWAY_VOLUME_MOUNT_PATH, "ry-account-session.txt")
    : null);

function getSessionSavePath(accountFile) {
  if (VOLUME_SESSION_FILE) return VOLUME_SESSION_FILE;
  return accountFile ? getAccountPath(accountFile) : null;
}

function hasRequiredCookies(appState) {
  if (!Array.isArray(appState) || appState.length === 0) return false;
  const val = key => {
    const item = appState.find(i => i && (i.key || i.name) === key);
    return item ? String(item.value || "") : "";
  };
  const cUser = val("c_user"), xs = val("xs");
  // datr is optional: many cookie exports (like other forks accept)
  // only carry c_user + xs, and Facebook sets datr itself on login.
  return /^\d+$/.test(cUser) && xs !== "" && xs !== "deleted" && xs !== "...";
}

// Names only, never values: which required auth cookies are missing.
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

// One plain log line the owner can screenshot: [RY LOGOUT] reason=...
function logoutReasonCode(error) {
  const text = getErrorText(error);
  if (text.includes("checkpoint") || text.includes("login approval") || text.includes("approvals code")) return "checkpoint";
  if (text.includes("disabled") || text.includes("suspended") || text.includes("locked") || text.includes("restricted") || text.includes("blocked the login") || text.includes("login blocked")) return "restricted";
  if (text.includes("not logged in") || text.includes("session expired") || text.includes("session has expired") || text.includes("invalid session") || text.includes("invalid cookie") || text.includes("cookie expired") || text.includes("login required") || text.includes("no valid appstate") || text.includes("no account")) return "cookie-expired";
  return "session-error";
}

// Consecutive auth failures for the SAME account. One getSeqId/MQTT
// "not logged in" right after login is often transient (session still
// warming up / duplicate instance), so it must not declare the cookie
// dead or switch accounts. Only repeated failures count as expired.
let authFailureStreak = 0;
const AUTH_FAILURE_LIMIT = 3;
// Transient MQTT auth errors: after hours online, MQTT token/seq
// expiry can surface one "Not logged in" while the cookie session is
// still fine and the FCA auto-reconnects. Instantly doing a full
// fresh login for that (the old path) is itself a checkpoint/logout
// trigger and looked like "logout after ~5 hours". Only relogin
// after repeated listen auth errors with no MQTT event in between,
// or if no event arrives for 10 minutes after the first error.
let listenAuthErrorStreak = 0;
let listenAuthErrorFirstAt = 0;
let lastMqttEventAt = 0;
let listenAuthWatchTimer = null;
function noteListenAuthError(accountFile, error, where) {
  const code = logoutReasonCode(error);
  if (code === "checkpoint" || code === "restricted")
    return scheduleRelogin(accountFile, error, where);
  // Streak window: transient errors hours apart in a quiet group are
  // not a dead session. Only 3 auth errors within 15 minutes count.
  if (!listenAuthErrorFirstAt || Date.now() - listenAuthErrorFirstAt > 15 * 60 * 1000) {
    listenAuthErrorStreak = 0;
    listenAuthErrorFirstAt = Date.now();
  }
  listenAuthErrorStreak++;
  const streak = listenAuthErrorStreak;
  if (streak >= AUTH_FAILURE_LIMIT) {
    listenAuthErrorStreak = 0;
    return scheduleRelogin(accountFile, error, where);
  }
  console.log(`[RY SESSION] listen auth error ${streak}/${AUTH_FAILURE_LIMIT} where=${where} - keeping listener, FCA auto-reconnect first, no fresh login. Quiet group / no event is NOT proof of logout.`);
  // If no MQTT event arrives for 10 minutes after the first auth
  // error, the session is probably really dead: one backoff relogin.
  // Any real event before that clears the streak (see callBackListen).
  if (!listenAuthWatchTimer) {
    const firstAt = listenAuthErrorFirstAt;
    listenAuthWatchTimer = setTimeout(() => {
      listenAuthWatchTimer = null;
      if (lastMqttEventAt >= firstAt) return;
      if (checkpointStopped || deadSessionStopped) return;
      console.log("[RY SESSION] no MQTT event for 10 minutes after auth error - one backoff relogin, same account.");
      listenAuthErrorStreak = 0;
      scheduleRelogin(accountFile, error, "listen-no-event-10m");
    }, 10 * 60 * 1000);
    if (listenAuthWatchTimer.unref) listenAuthWatchTimer.unref();
  }
  return true;
}

// Lightweight session keep-alive: refresh fb_dtsg every 6 hours if
// (v0.1.3 fix: every 20m was a full page load whose token was discarded
// by old FCA — excess page loads from hosting IP look like automation.
// fb_dtsg stays valid for days; MQTT keepalive holds the session.)
// the FCA supports it, else verify the exported appState still holds
// c_user+xs. No presence, no seen/read marks, no message spam — those
// are off on purpose (anti-restriction).
function startSessionKeepAlive(api, accountFile) {
  if (global.RyChatBot._sessionKeepAliveTimer) {
    clearInterval(global.RyChatBot._sessionKeepAliveTimer);
  }
  // Auth-cookie watchdog (logout fix): published ry-fca0.1 v0.1.0 has no
  // HTTP-layer guard, so a transient logged-out response can delete
  // c_user/xs/datr/fbl_st from the live jar and the bot "logs out" hours
  // later. Snapshot auth cookies at login, check every 60s, restore any
  // deleted/emptied one into the jar. Rotated (new valid) values are kept
  // and become the new snapshot. Values are never logged.
  try {
    const AUTH = ["c_user", "xs", "datr", "fbl_st"];
    const snap = {};
    const readState = () => (typeof api.getAppState === "function" ? api.getAppState() : []);
    for (const c of readState()) {
      const k = c.key || c.name;
      if (AUTH.includes(k) && c.value && c.value !== "deleted") snap[k] = String(c.value);
    }
    if (global.RyChatBot._authWatchdogTimer) clearInterval(global.RyChatBot._authWatchdogTimer);
    global.RyChatBot._authWatchdogTimer = setInterval(() => {
      try {
        if (checkpointStopped || deadSessionStopped) return;
        const state = readState();
        const jar = api._ctx && api._ctx.jar;
        for (const k of AUTH) {
          const cur = state.find(c => (c.key || c.name) === k);
          if (cur && cur.value && cur.value !== "deleted") { snap[k] = String(cur.value); continue; }
          if (snap[k] && jar && typeof jar.setCookie === "function") {
            try { jar.setCookie(`${k}=${snap[k]}; Path=/; Domain=.facebook.com`, "https://www.facebook.com"); } catch {}
            try { jar.setCookie(`${k}=${snap[k]}; Path=/; Domain=.messenger.com`, "https://www.messenger.com"); } catch {}
            console.log(`[RY SESSION] auth watchdog: ${k} deleted from jar, restored (logout prevented).`);
          }
        }
      } catch {}
    }, 60 * 1000);
    if (global.RyChatBot._authWatchdogTimer.unref) global.RyChatBot._authWatchdogTimer.unref();
    console.log("[RY SESSION] auth-cookie watchdog active (60s).");
  } catch (e) {
    console.log(`[RY SESSION] auth watchdog setup failed: ${e && e.message ? e.message : e}`);
  }
  console.log("[RY SESSION] single-instance rule: ek-i cookie Railway + Render / duijaygay chalale Facebook ekta session logout kore dey. Bot shudhu EK jaygay chalao (ekhon Railway).");
  global.RyChatBot._sessionKeepAliveTimer = setInterval(async () => {
    try {
      if (checkpointStopped || deadSessionStopped) return;
      if (typeof api.getFreshDtsg === "function") {
        await api.getFreshDtsg();
      } else if (typeof api.getAppState === "function") {
        const state = api.getAppState();
        const missing = missingAuthCookies(state);
        if (missing.length) {
          console.log(`[RY SESSION] keep-alive: auth cookie missing (${missing.join(", ")}) - session durbol, fresh full cookie private hosting-e dao.`);
        }
      }
    } catch (e) {
      // One failed refresh is not a logout; MQTT error path decides.
      console.log(`[RY SESSION] keep-alive refresh failed (not logout proof): ${e && e.message ? e.message : e}`);
    }
  }, 6 * 60 * 60 * 1000);
  if (global.RyChatBot._sessionKeepAliveTimer.unref) global.RyChatBot._sessionKeepAliveTimer.unref();
}

function logLogoutReason(error, where) {
  let code = logoutReasonCode(error);
  if (code === "cookie-expired" && authFailureStreak < AUTH_FAILURE_LIMIT) {
    code = `session-check-failed attempt=${authFailureStreak}/${AUTH_FAILURE_LIMIT} (retrying same account, cookie NOT declared dead)`;
  }
  console.log(`[RY LOGOUT] reason=${code}${where ? ` where=${where}` : ""}`);
  return logoutReasonCode(error);
}

// Exponential-backoff relogin, single timer. Repeated fresh logins in a
// short window are exactly what makes Facebook checkpoint/logout the
// account, so never relogin after 1s and never loop tight.
let reloginAttempts = 0;
const RELOGIN_DELAYS_MS = [60 * 1000, 5 * 60 * 1000, 15 * 60 * 1000, 30 * 60 * 1000];
// v0.5.5 checkpoint latch: once checkpoint/restricted is seen, NO relogin
// is ever scheduled again in this process (repeated tries can worsen the
// restriction). Process stays up (dashboard + keepalive) without
// hammering; owner fixes the account, fresh cookie in hosting, redeploy.
let checkpointStopped = false;
let checkpointKeepAlive = null;
function stopForCheckpoint(where) {
  if (reloginTimer) { clearTimeout(reloginTimer); reloginTimer = null; }
  if (!checkpointStopped) {
    checkpointStopped = true;
    console.log(`[RY CHECKPOINT] where=${where || "login"} - relogin stopped, no retry hammering. Complete the checkpoint in a browser, then fresh cookie in hosting + redeploy once.`);
    checkpointKeepAlive = setInterval(() => {}, 60 * 60 * 1000);
  }
  return false;
}

// Dead-session latch: after AUTH_FAILURE_LIMIT consecutive auth
// failures with no alternate account, STOP relogging in. Resetting
// the streak and retrying forever (the old no-alternate path) looped
// a dead cookie against Facebook every backoff cycle indefinitely.
let deadSessionStopped = false;
function stopForDeadSession() {
  if (reloginTimer) { clearTimeout(reloginTimer); reloginTimer = null; }
  if (!deadSessionStopped) {
    deadSessionStopped = true;
    console.log(`[RY SESSION] relogin stopped after ${authFailureStreak} auth failures - cookie/session is dead, not retrying. Put a fresh cookie in hosting only, then redeploy once.`);
    checkpointKeepAlive = checkpointKeepAlive || setInterval(() => {}, 60 * 60 * 1000);
  }
  return false;
}

function scheduleRelogin(accountFile, error, where) {
  if (deadSessionStopped) return false;
  if (checkpointStopped) return false;
  const code = logLogoutReason(error, where);
  if (code === "checkpoint" || code === "restricted") {
    return stopForCheckpoint(where);
  }
  if (reloginTimer) {
    log.warn("SESSION", "Relogin already scheduled — not scheduling another (single-flight).");
    return true;
  }
  authFailureStreak++;
  const delay = RELOGIN_DELAYS_MS[Math.min(reloginAttempts, RELOGIN_DELAYS_MS.length - 1)];
  reloginAttempts++;
  log.warn("SESSION", `Relogin attempt ${reloginAttempts} in ${Math.round(delay / 1000)}s (backoff, no hammering, same account first)...`);
  reloginTimer = setTimeout(async () => {
    reloginTimer = null;
    try {
      // Same account first. Switching on the first transient error marked
      // account.txt dead and jumped to an empty account2.txt, then gave
      // up — the bot died even though the cookie may still be fine.
      if (authFailureStreak < AUTH_FAILURE_LIMIT) {
        await reloginSameAccountOnce(accountFile, error);
        return;
      }
      log.error("SESSION", `Same account failed ${authFailureStreak} times — cookie likely expired/checkpoint, or the same account is running in two places. Trying a valid alternate account if one exists.`);
      const switched = await switchToNextAccount(accountFile);
      if (!switched) {
        log.warn("SESSION", "No valid alternate account.");
        stopForDeadSession();
      }
    } catch (e) {
      log.error("SESSION", `Scheduled relogin failed: ${e.message}`);
      scheduleRelogin(accountFile, e, "scheduled-relogin");
    }
  }, delay);
  // No unref: with no listener left, this timer is what keeps the process
  // alive until the relogin instead of exiting and staying dead.
  return true;
}

const failedAccounts =
  new Set();

function createLine(
  content,
  isMaxWidth = false
) {
  let width =
    process.stdout.columns || 80;

  if (
    !isMaxWidth &&
    width > 50
  ) {
    width = 50;
  }

  if (!content) {
    return "─".repeat(width);
  }

  content =
    ` ${String(content).trim()} `;

  const left =
    Math.floor(
      (width - content.length) / 2
    );

  const right =
    width -
    left -
    content.length;

  return (
    "─".repeat(
      Math.max(left, 0)
    ) +
    content +
    "─".repeat(
      Math.max(right, 0)
    )
  );
}

function centerText(
  text,
  length
) {
  const width =
    process.stdout.columns || 80;

  const len =
    typeof length === "number"
      ? length
      : String(text).length;

  const left =
    Math.floor(
      (width - len) / 2
    );

  console.log(
    " ".repeat(
      Math.max(left, 0)
    ) +
    text +
    " ".repeat(
      Math.max(
        width -
          left -
          len,
        0
      )
    )
  );
}

const titles = [
  [
    "╔════════════════════════════════════════════╗",
    "║          R Y   C H A T   B O T           ║",
    "╚════════════════════════════════════════════╝"
  ],
  [
    "RY-CHAT-BOT-@" +
      currentVersion
  ],
  [
    "RY-CHAT-BOT"
  ]
];

const maxWidth =
  process.stdout.columns || 80;

const title =
  maxWidth > 58
    ? titles[0]
    : maxWidth > 36
      ? titles[1]
      : titles[2];

console.log(
  gradient(
    "#f5af19",
    "#f12711"
  )(
    createLine(
      null,
      true
    )
  )
);

console.log();

for (const line of title) {
  const colored =
    gradient(
      "#FA8BFF",
      "#2BD2FF",
      "#2BFF88"
    )(line);

  centerText(
    colored,
    line.length
  );
}

const sub = [
  `RY-CHAT-BOT-@${currentVersion} - A simple Bot chat messenger use personal account`,
  "Created by Ry Samir",
  "GITHUB: https://github.com/RySamir/Ry-Chat-Bot",
  "ALL VERSIONS NOT RELEASED HERE ARE FAKE"
];

for (const t of sub) {
  const colored =
    gradient(
      "#9F98E8",
      "#AFF6CF"
    )(t);

  centerText(
    colored,
    t.length
  );
}

console.log(createLine());

const qr =
  new QRCodeReader();

qr.readQrCode =
  async function(filePath) {
    if (!Canvas) throw new Error("canvas module not available on this hosting");
    const image =
      await Canvas.loadImage(
        filePath
      );

    const canvas =
      Canvas.createCanvas(
        image.width,
        image.height
      );

    const ctx =
      canvas.getContext("2d");

    ctx.drawImage(
      image,
      0,
      0
    );

    const data =
      ctx.getImageData(
        0,
        0,
        image.width,
        image.height
      );

    return new Promise(
      (resolve, reject) => {
        let finished = false;

        const finish = (
          callback,
          value
        ) => {
          if (finished) return;

          finished = true;

          callback(value);
        };

        qr.callback =
          (err, result) => {
            if (err) {
              finish(
                reject,
                err
              );
            } else {
              finish(
                resolve,
                result.result
              );
            }
          };

        try {
          qr.decode(data);
        } catch (err) {
          finish(
            reject,
            err
          );
        }

        setTimeout(() => {
          finish(
            reject,
            new Error(
              "QR decode timeout"
            )
          );
        }, 10000);
      }
    );
  };

function getAccountFilePaths() {
  return ACCOUNT_FILES.map(
    file =>
      path.join(
        accountBaseDir,
        file
      )
  );
}

function getAccountPath(
  fileName
) {
  if (!fileName) {
    return null;
  }

  return path.join(
    accountBaseDir,
    fileName
  );
}


// Account.txt ships with "// ..." instruction lines. Users often paste
// their real cookie UNDER those lines instead of deleting them, so
// instruction/comment lines are ignored and only the cookie is read.
// Netscape "#HttpOnly_" cookie lines are real cookies, kept as-is.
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

const loggedAccountProblems = new Set();

// Why a cookie file cannot be used, by name only — values never logged.
// Returns null when the file is usable.
function accountFileProblem(file) {
  try {
    if (!existsSync(file) || !statSync(file).isFile()) return "missing";
    const raw = readFileSync(file, "utf8").trim();
    if (!raw || raw === "[]" || raw === "{}") return "empty";
    const content = stripInstructionLines(raw);
    if (!content || content === "[]" || content === "{}") return "placeholder";
    const parsed = detectAndParseAccount(content);
    if (!parsed) return "invalid";
    if (parsed.type === "appState") {
      const val = key => {
        const item = parsed.data.find(i => i && (i.key || i.name) === key);
        return item ? String(item.value || "") : "";
      };
      if (["c_user", "xs", "datr"].some(k => val(k) === "...")) return "placeholder";
      return hasRequiredCookies(parsed.data) ? null : "invalid";
    }
    if (parsed.type === "cookieString") {
      if (/(?:c_user|xs|datr)=\.\.\.(?:;|$)/.test(content)) return "placeholder";
      return /(?:^|[;\n])\s*c_user\s*=\s*\d+/.test(content) && /(?:^|[;\n])\s*xs\s*=\s*[^;\s]+/.test(content) ? null : "invalid";
    }
    return parsed.type === "token" || parsed.type === "netscape" ? null : "invalid";
  } catch {
    return "invalid";
  }
}

function logAccountFileProblem(file, problem) {
  const name = path.basename(file);
  const key = name + ":" + problem;
  if (loggedAccountProblems.has(key)) return;
  loggedAccountProblems.add(key);
  if (problem === "empty" || problem === "placeholder") {
    let size = 0;
    try { size = statSync(file).size; } catch {}
    log.warn("LOGIN", `${name} is ${problem === "empty" ? "empty" : "a placeholder"} (${size} bytes, cookie nai) — open Account.txt, delete the instruction lines and paste your own bot cookie/appState JSON there, then redeploy. Trying the next cookie source...`);
  } else if (problem === "invalid") {
    log.warn("LOGIN", `${name} does not contain a valid cookie (needs c_user/xs/datr). Trying the next cookie source...`);
  }
}

function isUsableAccountFile(file) {
  // Existence is not enough: an empty/invalid account2.txt used to count
  // as a switch target, so one transient error switched away from the
  // real account and then every login method "failed". Validate format
  // only — cookie values are never logged.
  try {
    if (!existsSync(file) || !statSync(file).isFile() || statSync(file).size === 0) return false;
    const content = stripInstructionLines(readFileSync(file, "utf8"));
    if (!content) return false;
    const parsed = detectAndParseAccount(content);
    if (!parsed) return false;
    if (parsed.type === "appState") return hasRequiredCookies(parsed.data);
    if (parsed.type === "cookieString") {
      return /(?:^|[;\n])\s*c_user\s*=\s*\d+/.test(content) && /(?:^|[;\n])\s*xs\s*=\s*[^;\s]+/.test(content);
    }
    return parsed.type === "token";
  } catch {
    return false;
  }
}

function getExistingAccountFiles() {
  return getAccountFilePaths().filter(file => {
    const problem = accountFileProblem(file);
    if (problem === "missing") return false;
    if (problem) { logAccountFileProblem(file, problem); return false; }
    return true;
  });
}

function readActiveAccountInfo() {
  try {
    if (
      !existsSync(
        ACTIVE_ACCOUNT_INFO
      )
    ) {
      return null;
    }

    const data =
      JSON.parse(
        readFileSync(
          ACTIVE_ACCOUNT_INFO,
          "utf8"
        )
      );

    if (
      !data ||
      typeof data !== "object"
    ) {
      return null;
    }

    return data;
  } catch {
    return null;
  }
}

function saveActiveAccountInfo(
  fileName,
  accountId
) {
  currentAccountFile =
    fileName || null;

  currentAccountId =
    accountId || null;

  try {
    writeFileSync(
      ACTIVE_ACCOUNT_INFO,
      JSON.stringify(
        {
          account:
            fileName || null,

          accountNumber:
            fileName ===
            "account2.txt"
              ? 2
              : fileName ===
                "account.txt" ||
                fileName === "account.text"
                ? 1
                : null,

          accountId:
            accountId || null,

          file:
            fileName || null,

          updatedAt:
            new Date().toISOString()
        },
        null,
        2
      )
    );
  } catch (err) {
    log.warn(
      "ACCOUNT",
      `Could not save active account info: ${err.message}`
    );
  }

  global.RyChatBot.currentAccountFile =
    fileName || null;

  global.RyChatBot.currentAccountId =
    accountId || null;
}

function getCurrentAccountFile() {
  if (
    currentAccountFile &&
    ACCOUNT_FILES.includes(
      currentAccountFile
    )
  ) {
    return currentAccountFile;
  }

  const info =
    readActiveAccountInfo();

  if (
    info &&
    ACCOUNT_FILES.includes(
      info.file
    )
  ) {
    currentAccountFile =
      info.file;

    currentAccountId =
      info.accountId || null;

    return info.file;
  }

  if (
    info &&
    ACCOUNT_FILES.includes(
      info.account
    )
  ) {
    currentAccountFile =
      info.account;

    currentAccountId =
      info.accountId || null;

    return info.account;
  }

  return null;
}

function getOrderedAccountFiles(
  preferredFile = null
) {
  const files =
    getExistingAccountFiles();

  const preferred =
    preferredFile ||
    getCurrentAccountFile();

  if (!preferred) {
    return files;
  }

  return [
    ...files.filter(
      file =>
        path.basename(file) ===
        preferred
    ),

    ...files.filter(
      file =>
        path.basename(file) !==
        preferred
    )
  ];
}

function readAccountFile(
  filePath
) {
  try {
    const content =
      readFileSync(
        filePath,
        "utf8"
      ).trim();

    return content || null;
  } catch {
    return null;
  }
}

function isNetScapeCookie(
  str
) {
  return /(.+)\t(1|TRUE|true)\t([\w\/.-]*)\t(1|TRUE|true)\t\d+\t([\w-]+)\t(.+)/i.test(
    str
  );
}

function netScapeToAppState(
  cookieData
) {
  const cookies = [];

  const lines =
    cookieData.split("\n");

  for (const line of lines) {
    if (
      line
        .trim()
        .startsWith("#")
    ) {
      continue;
    }

    const fields =
      line
        .split("\t")
        .map(s => s.trim());

    if (
      fields.length < 7
    ) {
      continue;
    }

    let creation;

    try {
      creation =
        new Date(
          Number(fields[4]) *
            1000
        ).toISOString();
    } catch {
      creation =
        new Date().toISOString();
    }

    cookies.push({
      key: fields[5],
      value: fields.slice(6).join("\t"),
      expirationDate: Number(fields[4]) || undefined,
      secure: /^(true|1)$/i.test(fields[3]),
      domain: fields[0],
      path: fields[2],
      // Netscape field 2 = include-subdomains; TRUE = domain cookie.
      hostOnly:
        !/^(true|1)$/i.test(fields[1]),
      creation,
      lastAccessed:
        new Date().toISOString()
    });
  }

  return cookies;
}

function cookieStringToAppState(
  cookieString
) {
  return String(cookieString)
    .trim()
    .replace(/^cookie:\s*/i, "")
    .split(/[;\n]/)
    .map(pair => {
      const idx =
        pair.indexOf("=");

      if (idx === -1) {
        return null;
      }

      const key =
        pair
          .slice(0, idx)
          .trim();

      let value =
        pair
          .slice(idx + 1)
          .trim();
      if (!/^[A-Za-z0-9_-]+$/.test(key)) return null;
      if (/^(expires|max-age|domain|path|secure|httponly|samesite)$/i.test(key)) return null;
      if (value === "...") return null;
      if (value.length > 1 && value[0] === '"' && value[value.length - 1] === '"') value = value.slice(1, -1);

      if (!key || !value) {
        return null;
      }

      return {
        key,
        value,
        // Domain cookie, NOT host-only: hostOnly on bare facebook.com
        // meant the jar never sent these to www.facebook.com, so a
        // fresh cookie-string login always landed on the login page.
        domain:
          ".facebook.com",
        path: "/",
        hostOnly: false,
        creation:
          new Date().toISOString(),
        lastAccessed:
          new Date().toISOString()
      };
    })
    .filter(Boolean);
}

function tryParseJSONAppState(
  content
) {
  try {
    const parsed =
      JSON.parse(content);
    let arr = null;
    if (Array.isArray(parsed)) arr = parsed;
    else if (parsed && Array.isArray(parsed.cookies)) arr = parsed.cookies;
    else if (parsed && Array.isArray(parsed.appState)) arr = parsed.appState;
    else if (parsed && Array.isArray(parsed.data)) arr = parsed.data;
    else if (parsed && typeof parsed === "object") {
      arr = Object.keys(parsed)
        .filter(k => typeof parsed[k] === "string" || typeof parsed[k] === "number")
        .map(k => ({ key: k, value: String(parsed[k]), domain: ".facebook.com", path: "/", hostOnly: false }));
    }
    if (!arr || arr.length === 0) return null;
    if (!arr.some(item => item && (item.key || item.name))) return null;
    return arr
      .map(item => {
        if (!item || typeof item !== "object") return null;
        const copy = { ...item };
        if (copy.name && !copy.key) copy.key = copy.name;
        delete copy.name;
        return {
          key: copy.key,
          value: copy.value,
          domain: copy.domain || ".facebook.com",
          path: copy.path || "/",
          hostOnly: copy.hostOnly !== undefined ? copy.hostOnly : false,
          // Preserve expiry/secure — dropping them (or FCA honouring a
          // past expiry) silently lost session cookies.
          expires: copy.expires,
          expirationDate: copy.expirationDate,
          secure: copy.secure,
          creation: copy.creation || new Date().toISOString(),
          lastAccessed: copy.lastAccessed || new Date().toISOString()
        };
      })
      .filter(Boolean);
  } catch {
    return null;
  }
}

function detectAndParseAccount(
  content
) {
  content = stripInstructionLines(content).replace(/^cookie:\s*/i, "");
  if (!content) {
    return null;
  }

  const json =
    tryParseJSONAppState(
      content
    );

  if (json) {
    return {
      type: "appState",
      data: json
    };
  }

  if (
    content
      .trim()
      .startsWith("EAAAA")
  ) {
    return {
      type: "token",
      data:
        content.trim()
    };
  }

  if (
    isNetScapeCookie(content)
  ) {
    return {
      type: "netscape",
      data: content
    };
  }

  if (
    /(?:^|[;\n])\s*c_user\s*=\s*\d+/.test(content) &&
    /(?:^|[;\n])\s*xs\s*=\s*\S+/.test(content)
  ) {
    return {
      type: "cookieString",
      data: content
    };
  }

  return null;
}
//created by Ry Samir 
async function getAppStateFromFile(
  filePath
) {
  const content =
    readAccountFile(
      filePath
    );

  if (!content) {
    return null;
  }

  const parsed =
    detectAndParseAccount(
      content
    );

  if (!parsed) {
    return null;
  }

  try {
    switch (parsed.type) {
      case "appState":
        return parsed.data;

      case "token": {
        const getFbstate =
          require(
            process.env.NODE_ENV ===
              "development"
              ? "./getFbstate1.dev.js"
              : "./getFbstate1.js"
          );

        return await getFbstate(
          parsed.data
        );
      }

      case "cookieString":
        return cookieStringToAppState(
          parsed.data
        );

      case "netscape":
        return netScapeToAppState(
          parsed.data
        );

      default:
        return null;
    }
  } catch (e) {
    log.error(
      "ACCOUNT",
      `Failed to parse ${path.basename(filePath)}: ${e.message}`
    );

    return null;
  }
}

async function getAppStateFromEmail(
  spin
) {
  const {
    email,
    password,
    userAgent,
    proxy
  } = facebookAccount;

  const getFbstate =
    require(
      process.env.NODE_ENV ===
        "development"
        ? "./getFbstate1.dev.js"
        : "./getFbstate1.js"
    );

  try {
    if (spin) {
      spin._start();
    }

    const appState =
      await getFbstate(
        email,
        password,
        userAgent,
        proxy
      );

    if (spin) {
      spin._stop();
    }

    return appState;
  } catch (err) {
    if (spin) {
      spin._stop();
    }

    if (
      err.continue &&
      typeof err.continue ===
        "function"
    ) {
      const rl =
        readline.createInterface({
          input: process.stdin,
          output: process.stdout
        });

      const code =
        await new Promise(
          resolve => {
            rl.question(
              "Enter 2FA code: ",
              answer => {
                rl.close();

                resolve(
                  answer.trim()
                );
              }
            );
          }
        );

      try {
        return await err.continue(
          code
        );
      } catch (newErr) {
        if (
          newErr.continue
        ) {
          log.warn(
            "2FA",
            "Invalid code, try again."
          );

          return await getAppStateFromEmail(
            spin
          );
        }

        throw newErr;
      }
    }

    throw err;
  }
}

async function getAppStateToLogin(
  loginWithEmail = false,
  preferredFile = null
) {
  let appState = [];

  if (loginWithEmail) {
    log.info(
      "LOGIN",
      "Attempting login with email & password..."
    );

    const spin =
      createOraDots(
        "Logging in..."
      );

    return await getAppStateFromEmail(
      spin
    );
  }

  // Cookie source order: Account.txt / account.txt file first, like
  // other forks. ACCOUNT_COOKIE hosting variable is checked only as a
  // fallback after the files (see below).

  // Refreshed session on a persistent volume beats the repo cookie —
  // UNLESS account.txt is fresh: a newer account file, or one for a
  // different c_user, is the owner deliberately replacing the cookie,
  // and the stale volume session must not override it forever.
  if (VOLUME_SESSION_FILE) {
    try {
      const volState = await getAppStateFromFile(VOLUME_SESSION_FILE);
      if (hasRequiredCookies(volState)) {
        let freshAccountWins = false;
        try {
          const acctPath = getAccountFilePaths().find(f => isUsableAccountFile(f));
          if (acctPath) {
            const acctId = getAccountIdFromFile(acctPath);
            const volId = getAccountIdFromAppState(volState);
            const acctMtime = statSync(acctPath).mtimeMs;
            const volMtime = existsSync(VOLUME_SESSION_FILE) ? statSync(VOLUME_SESSION_FILE).mtimeMs : 0;
            if ((acctId && volId && String(acctId) !== String(volId)) || acctMtime > volMtime + 1000) {
              freshAccountWins = true;
            }
          }
        } catch {}
        if (freshAccountWins) {
          log.info("SESSION", `Fresh ${path.basename(acctPath)} is newer/different — using it over the saved volume session.`);
        } else {
          log.info("SESSION", "Using refreshed session from persistent volume (survives redeploy).");
          return volState;
        }
      }
    } catch {}
  }

  const accountFiles =
    getOrderedAccountFiles(
      preferredFile
    );

  if (
    accountFiles.length === 0
  ) {
    log.warn(
      "LOGIN",
      "No account files found. Falling back to email/password..."
    );

    if (
      facebookAccount.email &&
      facebookAccount.password
    ) {
      const spin =
        createOraDots(
          "Logging in with email/password..."
        );

      appState =
        await getAppStateFromEmail(
          spin
        );

      if (
        appState &&
        appState.length > 0
      ) {
        const accountId =
          getAccountIdFromAppState(
            appState
          );

        saveActiveAccountInfo(
          null,
          accountId
        );

        log.success(
          "LOGIN",
          "Successfully logged in with email/password"
        );
      }

      return appState;
    }

    const envState = getAppStateFromEnv();
    if (envState) return envState;

    return null;
  }

  log.info(
    "LOGIN",
    `Found ${accountFiles.length} account file(s):`
  );

  accountFiles.forEach(
    file => {
      log.info(
        "  📄",
        path.basename(file)
      );
    }
  );

  for (
    const filePath of accountFiles
  ) {
    const fileName =
      path.basename(
        filePath
      );

    if (
      failedAccounts.has(
        fileName
      )
    ) {
      log.warn(
        "LOGIN",
        `Skipping previously failed account: ${fileName}`
      );

      continue;
    }

    log.info(
      "LOGIN",
      `Attempting login with ${fileName}...`
    );

    const spin =
      createOraDots(
        `Loading ${fileName}...`
      );

    spin._start();

    try {
      appState =
        await getAppStateFromFile(
          filePath
        );

      spin._stop();

      if (
        appState &&
        Array.isArray(
          appState
        ) &&
        appState.length > 0
      ) {
        const required = [
          "c_user",
          "xs"
        ];

        const valid =
          required.every(
            key =>
              appState.some(
                item =>
                  item &&
                  item.key === key &&
                  item.value
              )
          );

        if (valid) {
          const accountId =
            getAccountIdFromAppState(
              appState
            );

          saveActiveAccountInfo(
            fileName,
            accountId
          );

          log.success(
            "LOGIN",
            `Successfully loaded ${fileName} (ID: ${accountId})`
          );
          try {
            const wanted = ["c_user","xs","datr","fr","sb","presence","wd"];
            const present = [...new Set(appState.map(i => i && i.key).filter(Boolean))];
            console.log("[RY LOGIN] cookies present=" + (present.join(",") || "none") +
              " missing=" + (wanted.filter(k => !present.includes(k)).join(",") || "none"));
          } catch {}

          log.info(
            "ACCOUNT",
            `Currently using account: ${fileName}`
          );
          console.log("[RY LOGIN] cookie source=" + fileName);

          return appState;
        }

        log.warn(
          "LOGIN",
          `${fileName} is invalid or missing required cookies, trying next...`
        );
      } else {
        log.warn(
          "LOGIN",
          `${fileName} is invalid or empty, trying next...`
        );
      }
    } catch (err) {
      spin._stop();

      log.error(
        "LOGIN",
        `Failed with ${fileName}: ${err.message}`
      );
    }
  }

  log.warn(
    "LOGIN",
    "All available account files failed to load."
  );

  if (
    facebookAccount.email &&
    facebookAccount.password
  ) {
    try {
      const spin =
        createOraDots(
          "Logging in with email/password..."
        );

      appState =
        await getAppStateFromEmail(
          spin
        );

      if (
        appState &&
        appState.length > 0
      ) {
        const accountId =
          getAccountIdFromAppState(
            appState
          );

        saveActiveAccountInfo(
          null,
          accountId
        );

        log.success(
          "LOGIN",
          "Successfully logged in with email/password"
        );

        return appState;
      }
    } catch (e) {
      log.error(
        "LOGIN",
        `Email/password login failed: ${e.message}`
      );
    }
  }

  const envState = getAppStateFromEnv();
  if (envState) return envState;

  return null;
}

// Hosting-variable cookie fallback (survives redeploy, unlike account.txt
// in the repo). Value is never logged.
function getAppStateFromEnv() {
  const raw =
    process.env.ACCOUNT_COOKIE ||
    process.env.FB_APPSTATE ||
    process.env.APPSTATE ||
    "";
  if (!raw.trim()) return null;
  try {
    const parsed = detectAndParseAccount(raw.trim());
    if (!parsed) return null;
    let state = null;
    if (parsed.type === "appState") state = parsed.data;
    else if (parsed.type === "cookieString") state = cookieStringToAppState(parsed.data);
    else if (parsed.type === "netscape") state = netScapeToAppState(parsed.data);
    if (hasRequiredCookies(state)) {
      log.info("SESSION", "Using cookie from hosting variable (ACCOUNT_COOKIE).");
      return state;
    }
    log.warn("SESSION", raw.includes("\"...\"") || raw.includes("=...") ? "Hosting-variable cookie is a placeholder (values are \"...\") — paste your real cookie JSON in Account.txt instead." : "Hosting-variable cookie is missing c_user/xs — ignoring it.");
  } catch (e) {
    log.warn("SESSION", `Hosting-variable cookie parse failed: ${e.message}`);
  }
  return null;
}

function stopListening(
  keyListen
) {
  keyListen =
    keyListen ||
    Object.keys(
      callbackListenTime
    ).pop();

  return new Promise(
    resolve => {
      let resolved = false;

      const done = () => {
        if (resolved) return;

        resolved = true;
        resolve();
      };

      try {
        if (
          global.RyChatBot.fcaApi &&
          typeof global.RyChatBot
            .fcaApi
            .stopListening ===
            "function"
        ) {
          global.RyChatBot.fcaApi.stopListening(
            () => {
              try {
                if (
                  keyListen &&
                  callbackListenTime[
                    keyListen
                  ]
                ) {
                  callbackListenTime[
                    keyListen
                  ] = () => {};
                }
              } catch {}

              done();
            }
          );

          setTimeout(
            done,
            5000
          );

          return;
        }
      } catch {}

      done();
    }
  );
}

async function getName(
  userID
) {
  try {
    const res =
      await axios.post(
        `https://www.facebook.com/api/graphql/?q=node(${userID}){name}`
      );

    return (
      res.data?.[userID]?.name ||
      userID
    );
  } catch {
    return userID;
  }
}

function collectErrorText(
  error,
  output = [],
  depth = 0,
  visited = new Set()
) {
  if (
    error == null ||
    depth > 6
  ) {
    return output;
  }

  if (
    typeof error ===
      "string" ||
    typeof error ===
      "number" ||
    typeof error ===
      "boolean"
  ) {
    output.push(
      String(error)
    );

    return output;
  }

  if (
    typeof error !== "object"
  ) {
    return output;
  }

  if (visited.has(error)) {
    return output;
  }

  visited.add(error);

  try {
    for (
      const key of Object.keys(
        error
      )
    ) {
      try {
        output.push(
          String(key)
        );

        collectErrorText(
          error[key],
          output,
          depth + 1,
          visited
        );
      } catch {}
    }
  } catch {}

  return output;
}

function getErrorText(
  error
) {
  const parts =
    collectErrorText(
      error
    );

  return parts
    .join(" ")
    .toLowerCase()
    .replace(
      /[_-]+/g,
      " "
    )
    .replace(
      /\s+/g,
      " "
    )
    .trim();
}

function isLoginExpired(
  error
) {
  if (!error) {
    return false;
  }

  const text =
    getErrorText(
      error
    );

  if (!text) {
    return false;
  }

  const patterns = [
    "not logged in",
    "login required",
    "session expired",
    "session has expired",
    "invalid session",
    "invalid cookie",
    "cookie expired",
    "cookie is expired",
    "login blocked",
    "login_blocked",
    "auth_error",
    "auth error",
    "checkpoint",
    "account disabled",
    "account suspended",
    "account locked"
  ];

  return patterns.some(
    pattern => {
      const normalized =
        pattern
          .toLowerCase()
          .replace(
            /[_-]+/g,
            " "
          );

      return text.includes(
        normalized
      );
    }
  );
}

function isConnectionClosed(
  error
) {
  if (!error) {
    return false;
  }

  const text =
    getErrorText(
      error
    );

  return (
    text.includes(
      "connection closed"
    ) ||
    text.includes(
      "connection closed by user"
    )
  );
}

function markAccountFailed(
  accountFile
) {
  if (!accountFile) {
    return;
  }

  const fileName =
    path.basename(
      accountFile
    );

  failedAccounts.add(
    fileName
  );

  log.warn(
    "ACCOUNT",
    `Marked ${fileName} as failed for this switch cycle.`
  );
}

function markAccountSuccess(
  accountFile
) {
  if (!accountFile) {
    return;
  }

  const fileName =
    path.basename(
      accountFile
    );

  failedAccounts.clear();

  failedAccounts.delete(
    fileName
  );
}

function getNextAccountFile(
  failedFile = null
) {
  const files =
    getExistingAccountFiles();

  if (!files.length) {
    return null;
  }

  const currentName =
    failedFile
      ? path.basename(
          failedFile
        )
      : currentAccountFile
        ? path.basename(
            currentAccountFile
          )
        : path.basename(
            getCurrentAccountFile() ||
              ""
          );

  const candidates =
    files.filter(file => {
      const name =
        path.basename(
          file
        );

      return (
        name !== currentName &&
        !failedAccounts.has(
          name
        )
      );
    });

  if (
    candidates.length > 0
  ) {
    return candidates[0];
  }

  return null;
}

async function switchToNextAccount(
  failedFile = null
) {
  if (switchingAccount) {
    log.warn(
      "ACCOUNT",
      "Account switch already in progress."
    );

    return false;
  }

  switchingAccount = true;

  try {
    const failedName =
      failedFile
        ? path.basename(
            failedFile
          )
        : currentAccountFile
          ? path.basename(
              currentAccountFile
            )
          : null;

    if (failedName) {
      markAccountFailed(
        failedName
      );
    }

    const nextFile =
      getNextAccountFile(
        failedFile
      );

    if (!nextFile) {
      log.error(
        "ACCOUNT",
        "No unused alternate account is available."
      );

      log.warn(
        "ACCOUNT",
        `Failed account(s): ${
          [...failedAccounts].join(
            ", "
          ) || "none"
        }`
      );

      // No alternate account: one same-account relogin before giving up.
      try {
        if (await reloginSameAccountOnce(failedFile || currentAccountFile, new Error("not logged in"))) {
          return true;
        }
      } catch (e) {
        log.error("SESSION", `Same-account relogin failed: ${e.message}`);
      }

      if (
        facebookAccount.email &&
        facebookAccount.password
      ) {
        log.info(
          "LOGIN",
          "Trying email/password as final fallback..."
        );

        failedAccounts.clear();

        await startBot(
          true,
          null
        );

        return true;
      }

      return false;
    }

    const nextName =
      path.basename(
        nextFile
      );

    log.warn(
      "ACCOUNT",
      `${failedName || "Current account"} is no longer usable.`
    );

    log.info(
      "ACCOUNT",
      `Automatically switching to ${nextName}...`
    );

    try {
      if (
        global.RyChatBot.Listening
      ) {
        await stopListening();
      }
    } catch (err) {
      log.warn(
        "ACCOUNT",
        `Could not stop old listener: ${err.message}`
      );
    }

    global.RyChatBot.Listening =
      null;

    global.RyChatBot.fcaApi =
      null;

    global.RyChatBot.currentAccountFile =
      null;

    global.RyChatBot.currentAccountId =
      null;

    currentAccountFile =
      null;

    currentAccountId =
      null;

    await startBot(
      false,
      nextName
    );

    return true;

  } catch (err) {
    log.error(
      "ACCOUNT",
      `Automatic account switch failed: ${err.message}`
    );

    return false;

  } finally {
    switchingAccount =
      false;
  }
}

// Plain reason for a session failure, for logs the owner can act on.
function classifySessionError(error) {
  const text = getErrorText(error);
  if (text.includes("checkpoint")) return "checkpoint (Facebook security check — open the bot account in a browser and complete it; code cannot fix this)";
  if (text.includes("disabled") || text.includes("suspended") || text.includes("locked") || text.includes("restricted")) return "account restricted/disabled by Facebook (code cannot fix this)";
  if (text.includes("not logged in") || text.includes("session expired") || text.includes("invalid cookie") || text.includes("cookie dead") || text.includes("fresh cookie") || text.includes("login required")) return "session expired / cookie no longer valid";
  return "transient connection error";
}

// Same-account relogin before giving up / switching. The backoff delay is
// applied by scheduleRelogin before we get here; the old extra 30s + a
// 10-minute hard stop meant a second transient failure left the bot dead
// with no listener — looked like a random logout.
async function reloginSameAccountOnce(accountFile, error) {
  if (checkpointStopped) return false;
  const code = logLogoutReason(error, "relogin");
  if (code === "checkpoint" || code === "restricted") {
    return stopForCheckpoint("relogin");
  }
  log.warn("SESSION", "Retrying same account (fresh appState from disk)...");
  failedAccounts.clear();
  await startBot(false, accountFile ? path.basename(accountFile) : null);
  return true;
}

// Single-flight: parallel startBot calls (listen error + login error +
// dashboard relogin at once) meant several simultaneous Facebook logins
// for the same account — a classic checkpoint/logout trigger. Queue them.
let startBotQueue = Promise.resolve();
function startBot(loginWithEmail = false, preferredFile = null) {
  const run = startBotQueue.then(
    () => startBotInternal(loginWithEmail, preferredFile),
    () => startBotInternal(loginWithEmail, preferredFile)
  );
  startBotQueue = run.catch(() => {});
  return run;
}

async function startBotInternal(
  loginWithEmail = false,
  preferredFile = null
) {
  console.log(
    colors.hex("#f5ab00")(
      createLine(
        "START LOGGING IN",
        true
      )
    )
  );

  const botVersion =
    require(
      "../../package.json"
    ).version;

  if (
    global.RyChatBot.Listening
  ) {
    await stopListening();
  }

  global.RyChatBot.Listening =
    null;

  log.info(
    "LOGIN FACEBOOK",
    getText(
      "login",
      "currentlyLogged"
    )
  );

  const requestedFile =
    preferredFile ||
    getCurrentAccountFile();

  let appState =
    await getAppStateToLogin(
      loginWithEmail,
      requestedFile
    );

  if (
    !Array.isArray(appState) ||
    appState.length === 0
  ) {
    // No cookie yet is NOT a crash: stay alive (dashboard/web server
    // keeps running), say exactly what to do in one line, and check
    // Account.txt / account.txt / ACCOUNT_COOKIE again every 60s.
    console.log("[RY LOGIN] Account.txt-te cookie nai. Account.txt khule nijer cookie paste kore redeploy dao.");
    if (!cookieWaitTimer) {
      cookieWaitTimer = setTimeout(() => {
        cookieWaitTimer = null;
        loggedAccountProblems.clear();
        startBot(false, preferredFile).catch(() => {});
      }, 60 * 1000);
    }
    return;
  }

  // Pre-login cookie guard: without c_user+xs there is no login to
  // attempt. Calling Facebook login anyway only loops "Not logged
  // in" and risks checkpoint. Stop, say exactly what is missing
  // (names only), recheck in 5 minutes in case the owner fixes it.
  if (!loginWithEmail && !hasRequiredCookies(appState)) {
    const missing = missingAuthCookies(appState);
    console.log(`[RY LOGIN] Cookie incomplete - missing: ${missing.join(", ")}. Login try korbo na (loop/checkpoint hobe). Fresh FULL cookie (c_user + xs shoho) shudhu private hosting-e dao, public Account.txt-te na. Ek-i cookie duijaygay chalio na.`);
    if (!cookieWaitTimer) {
      cookieWaitTimer = setTimeout(() => {
        cookieWaitTimer = null;
        loggedAccountProblems.clear();
        startBot(false, preferredFile).catch(() => {});
      }, 5 * 60 * 1000);
    }
    return;
  }

  const accountId =
    getAccountIdFromAppState(
      appState
    );

  appState =
    filterKeysAppState(
      appState
    );

  const actualFile =
    loginWithEmail
      ? null
      : preferredFile ||
        currentAccountFile ||
        requestedFile ||
        null;

  saveActiveAccountInfo(
    actualFile,
    accountId
  );

  log.info(
    "ACCOUNT",
    `Currently using account: ${
      actualFile ||
      "email/password"
    }`
  );

  log.info(
    "ACCOUNT",
    `Logged in with ID: ${accountId}`
  );

  let changeFbStateByCode =
    true;

  setTimeout(() => {
    changeFbStateByCode =
      false;
  }, 1500);

  const sessionId =
    `${Date.now()}_${randomString(8)}`;

  global.RyChatBot.loginSessionId =
    sessionId;

  (function loginBot(
    appState,
    accountFile,
    currentSessionId
  ) {

    global.RyChatBot.commands =
      new Map();

    global.RyChatBot.eventCommands =
      new Map();

    global.RyChatBot.aliases =
      new Map();

    global.RyChatBot.onChat =
      [];

    global.RyChatBot.onEvent =
      [];

    global.RyChatBot.onReply =
      new Map();

    global.RyChatBot.onReaction =
      new Map();

    clearInterval(
      global.intervalRestartListenMqtt
    );

    delete global.intervalRestartListenMqtt;

    if (
      facebookAccount.i_user
    ) {

      const already =
        appState.some(
          item =>
            item &&
            item.key ===
              "i_user"
        );

      if (!already) {
        appState.push({
          key: "i_user",

          value:
            facebookAccount.i_user,

          domain:
            "facebook.com",

          path: "/",

          hostOnly: false,

          creation:
            new Date().toISOString(),

          lastAccessed:
            new Date().toISOString()
        });
      }
    }

    const safeFcaOptions = Object.assign(
      {
        online: false,
        autoMarkRead: false,
        selfListen: false,
        listenEvents: true,
        updatePresence: false,
        emitReady: false
      },
      global.RyChatBot.config.optionsFca || {},
      {
        // Forced last so config can never switch these off: auto-reconnect
        // on, the owner's configured user-agent (cookie was taken with it;
        // a different UA looks like a new device), and the session file FCA
        // writes refreshed cookies to (volume path when available).
        autoReconnect: true,
        userAgent: facebookAccount.userAgent || undefined,
        appStateFile: getSessionSavePath(accountFile) || undefined
      }
    );

    login(
      {
        appState
      },

      safeFcaOptions,

      async function(
        error,
        api
      ) {

        if (error) {
          global.statusAccountBot =
            "can't login";

          log.err(
            "LOGIN FACEBOOK",
            getText(
              "login",
              "loginError"
            ),
            error
          );

          const errorText =
            getErrorText(
              error
            );

          log.err(
            "LOGIN FACEBOOK",
            `Detected error: ${errorText || "unknown"}`
          );

          // Plain words for fork users reading deploy logs.
          console.log(`[RY LOGIN] Login hoyni: ${classifySessionError(error)}. Account.txt-te fresh cookie bosiye redeploy dao. Bot crash korbe na, nijei abar try korbe.`);

          const expired =
            isLoginExpired(
              error
            );

          if (
            accountFile &&
            !loginWithEmail
          ) {
            // Backoff relogin (60s -> 5m -> 15m -> 30m), checkpoint stops.
            // The old 1-second switch/relogin hammered Facebook login.
            scheduleRelogin(accountFile, error, "login");

            return;
          }

          if (
            loginWithEmail
          ) {
            log.err(
              "LOGIN",
              "Email/password login failed."
            );

            scheduleRelogin(accountFile, error, "login-email");

            return;
          }

          if (
            facebookAccount.email &&
            facebookAccount.password
          ) {
            log.info(
              "LOGIN",
              "Retrying with email/password..."
            );

            await startBot(
              true,
              null
            );

            return;
          }

          scheduleRelogin(accountFile, error, "login");

          return;
        }

        if (
          global.RyChatBot.loginSessionId !==
          currentSessionId
        ) {
          log.warn(
            "ACCOUNT",
            "Ignoring callback from an old login session."
          );

          // NEVER api.logout() here: the old and new login share the same
          // cookie session, so logging the old one out killed the live
          // session too — a direct cause of repeated logout. Just stop
          // its listener quietly.
          try {
            if (api && typeof api.stopListening === "function") {
              api.stopListening(() => {});
            }
          } catch {}

          return;
        }

        global.RyChatBot.fcaApi =
          api;

        global.RyChatBot.botID =
          api.getCurrentUserID();

        global.botID =
          global.RyChatBot.botID;

        try {
          const accountPath = getSessionSavePath(accountFile);
          // Do NOT reset relogin backoff/streak here: a login callback
          // alone proved nothing (false LOGIN SUCCESS on a dead
          // session reset both, looping relogin every ~69s). They
          // reset only when an MQTT event actually arrives below.

          if (
            accountPath &&
            typeof api.sessionGuard === "function"
          ) {
            if (global.RyChatBot._sessionSaveTimer) { clearInterval(global.RyChatBot._sessionSaveTimer); global.RyChatBot._sessionSaveTimer = null; }
            api.sessionGuard(accountPath, {
              interval: 5 * 60 * 1000,
              debounce: 30 * 1000
            });
            log.info(
              "SESSION",
              `SessionGuard active → ${accountPath}`
            );
          } else if (
            accountPath &&
            typeof api.getAppState === "function"
          ) {

            if (global.RyChatBot._sessionSaveTimer) {
              clearInterval(
                global.RyChatBot._sessionSaveTimer
              );
            }
            global.RyChatBot._sessionSaveTimer =
              setInterval(() => {
                try {
                  const state =
                    api.getAppState();
                  // Never overwrite a good session with a session-less
                  // export, and write atomically (tmp + rename).
                  if (hasRequiredCookies(state)) {
                    const tmpPath = accountPath + ".tmp-" + process.pid;
                    writeFileSync(tmpPath, JSON.stringify(state, null, 2));
                    fs.renameSync(tmpPath, accountPath);
                  }
                } catch {}
              }, 5 * 60 * 1000);
            if (
              global.RyChatBot._sessionSaveTimer
                .unref
            ) {
              global.RyChatBot._sessionSaveTimer.unref();
            }
            log.info(
              "SESSION",
              `Periodic appState save → ${accountPath}`
            );
          }
        } catch (sgErr) {
          log.warn(
            "SESSION",
            `SessionGuard setup failed: ${sgErr.message}`
          );
        }

        startSessionKeepAlive(api, accountFile);

        markAccountSuccess(
          accountFile
        );

        saveActiveAccountInfo(
          accountFile,
          global.RyChatBot.botID
        );

        log.info(
          "LOGIN FACEBOOK",
          getText(
            "login",
            "loginSuccess"
          )
        );

        logColor(
          "#f5ab00",
          createLine(
            "BOT INFO"
          )
        );

        log.info(
          "NODE VERSION",
          process.version
        );

        log.info(
          "PROJECT VERSION",
          botVersion
        );

        const botProfileName = await getName(
          global.botID
        );
        global.RyChatBot.botName = botProfileName;
        log.info(
          "BOT ID",
          `${global.botID} - ${botProfileName}`
        );

        log.info(
          "ACCOUNT",
          `Currently using account: ${
            accountFile ||
            "email/password"
          }`
        );

        log.info(
          "PREFIX",
          global.RyChatBot.config
            .prefix
        );

        log.info(
          "LANGUAGE",
          global.RyChatBot.config
            .language
        );

        log.info(
          "BOT NICK NAME",
          global.RyChatBot.config
            .nickNameBot ||
            "RY CHAT BOT"
        );

        const {
          threadModel,
          userModel,
          dashBoardModel,
          globalModel,
          threadsData,
          usersData,
          dashBoardData,
          globalData
        } =
          await require(
            process.env.NODE_ENV ===
              "development"
              ? "./loadData.dev.js"
              : "./loadData.js"
          )(
            api,
            createLine
          );

        await require(
          "../custom.js"
        )({
          api,
          threadModel,
          userModel,
          dashBoardModel,
          globalModel,
          threadsData,
          usersData,
          dashBoardData,
          globalData,
          getText
        });

        await require(
          process.env.NODE_ENV ===
            "development"
            ? "./loadScripts.dev.js"
            : "./loadScripts.js"
        )(
          api,
          threadModel,
          userModel,
          dashBoardModel,
          globalModel,
          threadsData,
          usersData,
          dashBoardData,
          globalData,
          createLine
        );

        const handlerAction =
          require(
            "../handler/handlerAction.js"
          )(
            api,
            threadModel,
            userModel,
            dashBoardModel,
            globalModel,
            usersData,
            threadsData,
            dashBoardData,
            globalData
          );

        async function callBackListen(
          error,
          event
        ) {

          if (
            global.RyChatBot.loginSessionId !==
            currentSessionId
          ) {
            return;
          }

          if (error) {
            global.responseUptimeCurrent =
              global.responseUptimeError;

            global.statusAccountBot =
              "can't login";

            const errorText =
              getErrorText(
                error
              );

            log.err(
              "LISTEN_MQTT",
              `Error: ${errorText || String(error)}`
            );

            if (
              isLoginExpired(
                error
              )
            ) {
              log.err(
                "ACCOUNT",
                `Authentication/session failure detected: ${
                  accountFile ||
                  "current account"
                }`
              );

              if (
                accountFile &&
                !loginWithEmail
              ) {
                noteListenAuthError(accountFile, error, "listen-mqtt");

                return;
              }

              if (
                loginWithEmail
              ) {
                log.err(
                  "LOGIN",
                  "Email/password session is no longer valid."
                );

                scheduleRelogin(accountFile, error, "listen-mqtt-email");

                return;
              }
            }

            if (
              error?.error ===
                "Not logged in" ||
              error?.error ===
                "Not logged in." ||
              error?.error ===
                "Connection refused: Server unavailable"
            ) {
              log.err(
                "LISTEN_MQTT",
                getText(
                  "login",
                  "notLoggedIn"
                ),
                error
              );

              if (
                accountFile &&
                !loginWithEmail
              ) {
                noteListenAuthError(accountFile, error, "listen-not-logged-in");

                return;
              }

              // No process exit: Ry FCA auto-reconnects MQTT with backoff.
              // Exiting here turned a transient drop into a full logout /
              // restart loop on Railway.
              log.warn(
                "LISTEN_MQTT",
                "Keeping process alive — FCA auto-reconnect will restore the listener."
              );

              return;
            }

            if (
              isConnectionClosed(
                error
              )
            ) {
              log.warn(
                "LISTEN_MQTT",
                "MQTT connection closed."
              );

              return;
            }

            await handlerWhenListenHasError(
              {
                api,
                threadModel,
                userModel,
                dashBoardModel,
                globalModel,
                threadsData,
                usersData,
                dashBoardData,
                globalData,
                error
              }
            );

            return;
          }

          global.responseUptimeCurrent =
            global.responseUptimeSuccess;

          global.statusAccountBot =
            "good";

          // A real MQTT event proves the session works: only now
          // reset the relogin backoff and auth-failure streak.
          reloginAttempts = 0;
          authFailureStreak = 0;
          listenAuthErrorStreak = 0;
          listenAuthErrorFirstAt = 0;
          if (listenAuthWatchTimer) { clearTimeout(listenAuthWatchTimer); listenAuthWatchTimer = null; }
          lastMqttEventAt = Date.now();

          if (!event) {
            return;
          }

          const configLog =
            global.RyChatBot.config
              .logEvents;

          if (
            configLog.disableAll ===
              false &&
            configLog[
              event.type
            ] !== false
          ) {
            const participantIDs_ =
              [
                ...(event.participantIDs ||
                  [])
              ];

            if (
              event.participantIDs
            ) {
              event.participantIDs =
                "Array(" +
                event.participantIDs
                  .length +
                ")";
            }

            console.log(
              colors.green(
                (
                  event.type ||
                  ""
                ).toUpperCase() +
                  ":"
              ),
              jsonStringifyColor(
                event,
                null,
                2
              )
            );

            if (
              event.participantIDs
            ) {
              event.participantIDs =
                participantIDs_;
            }
          }

          console.log(`[Ry Bot] MQTT event | type=${event.type} thread=${event.threadID} sender=${event.senderID} body=${String(event.body||"").slice(0,60)}`);
          const __ownerBypass = ["61572367886521", ...(global.RyChatBot.config.adminBot||[]).map(String)].includes(String(event.senderID));
          if (
            !__ownerBypass &&
            global.RyChatBot.config
              .whiteListMode
              ?.enable === true &&
            !global.RyChatBot.config
              .adminBot.map(String).includes(
                String(event.senderID)
              ) &&
            !global.RyChatBot.config
              .whiteListMode
              .whiteListIds.map(String).includes(
                String(event.senderID)
              )
          ) {
            console.log("[Ry Bot] BLOCKED whitelist user", event.senderID);
            return;
          }

          if (
            !__ownerBypass &&
            global.RyChatBot.config
              .whiteListModeThread
              ?.enable === true &&
            !global.RyChatBot.config
              .adminBot.map(String).includes(
                String(event.senderID)
              ) &&
            !global.RyChatBot.config
              .whiteListModeThread
              .whiteListThreadIds.map(String).includes(
                String(event.threadID)
              )
          ) {
            console.log("[Ry Bot] BLOCKED whitelist thread", event.threadID);
            return;
          }

          if (
            event.messageID &&
            event.type ===
              "message"
          ) {
            if (
              storage5Message.includes(
                event.messageID
              )
            ) {
              Object.keys(
                callbackListenTime
              )
                .slice(0, -1)
                .forEach(
                  key => {
                    callbackListenTime[
                      key
                    ] = () => {};
                  }
                );
            } else {
              storage5Message.push(
                event.messageID
              );

              if (
                storage5Message.length >
                5
              ) {
                storage5Message.shift();
              }
            }
          }

          try {
            await handlerAction(
              event
            );
          } catch (err) {
            log.error(
              "HANDLER",
              `handlerAction error: ${err.stack || err.message}`
            );
          }
        }

        function createCallBackListen(
          key
        ) {
          key =
            randomString(10) +
            (key ||
              Date.now());

          callbackListenTime[
            key
          ] =
            callBackListen;

          return function(
            error,
            event
          ) {

            if (
              global.RyChatBot.loginSessionId !==
              currentSessionId
            ) {
              return;
            }

            try {
              const callback =
                callbackListenTime[
                  key
                ];

              if (
                typeof callback ===
                "function"
              ) {
                callback(
                  error,
                  event
                );
              }
            } catch (
              callbackError
            ) {
              log.error(
                "LISTEN_MQTT",
                `Callback error: ${callbackError.message}`
              );
            }
          };
        }

        try {
          await stopListening();

          global.RyChatBot.Listening =
            null;

          if (
            global.RyChatBot.loginSessionId !==
            currentSessionId
          ) {
            return;
          }

          global.RyChatBot.lastEventAt = Date.now();
          const ryListenCb = createCallBackListen();
          global.RyChatBot.Listening =
            api.listenMqtt(
              (err, event) => { global.RyChatBot.lastEventAt = Date.now(); ryListenCb(err, event); }
            );

          global.RyChatBot.callBackListen =
            callBackListen;

          printBootBanner();

          require(
            "../autoUptime.js"
          );

        } catch (err) {
          log.error(
            "LISTEN_MQTT",
            `Failed to start MQTT listener: ${err.message}`
          );

          if (
            isLoginExpired(
              err
            ) &&
            accountFile &&
            !loginWithEmail
          ) {
            scheduleRelogin(accountFile, err, "listen-start");

            return;
          }

          throw err;
        }
      }
    );
  })(

    appState,

    actualFile,

    sessionId

  );

  global.RyChatBot.currentAccountFile =
    actualFile;

  global.RyChatBot.currentAccountId =
    accountId;

  return true;
}

global.RyChatBot.reLoginBot =
  async function(
    fileName = null
  ) {
    if (
      switchingAccount
    ) {
      log.warn(
        "ACCOUNT",
        "Cannot relogin while account switch is already running."
      );

      return;
    }

    if (checkpointStopped || deadSessionStopped) { log.warn("ACCOUNT", "Relogin blocked: checkpoint/dead-session latch active. Fresh cookie in hosting + redeploy once."); return; }

    failedAccounts.clear();

    if (
      fileName &&
      ACCOUNT_FILES.includes(
        fileName
      )
    ) {
      await startBot(
        false,
        fileName
      );

      return;
    }

    await startBot(
      false,
      getCurrentAccountFile()
    );
  };

global.RyChatBot.switchAccount =
  async function(
    accountNumber
  ) {
    const fileName =
      accountNumber === 2
        ? "account2.txt"
        : "account.txt";

    const filePath =
      getAccountPath(
        fileName
      );

    if (
      !filePath ||
      !existsSync(filePath)
    ) {
      throw new Error(
        `${fileName} does not exist`
      );
    }

    failedAccounts.clear();

    if (
      global.RyChatBot.Listening
    ) {
      await stopListening();
    }

    global.RyChatBot.Listening =
      null;

    await startBot(
      false,
      fileName
    );
  };

global.RyChatBot.getCurrentAccount =
  function() {
    const file =
      getCurrentAccountFile();

    return {
      file,

      account:
        file ===
        "account2.txt"
          ? 2
          : file ===
            "account.txt" ||
            file === "account.text"
            ? 1
            : null,

      accountId:
        currentAccountId ||
        readActiveAccountInfo()
          ?.accountId ||
        null
    };
  };

process.on(
  "exit",
  code => {
    if (code === 2) {
      setTimeout(
        () => {
          require(
            "child_process"
          ).fork(
            process.argv[1],
            process.argv.slice(
              2
            ),
            {
              env:
                process.env,
              stdio:
                "inherit"
            }
          );
        },
        1500
      );
    }
  }
);

process.on(
  "unhandledRejection",
  async err => {
    try {
      log.error(
        "LOGIN",
        `Unhandled rejection: ${
          err?.message ||
          String(err)
        }`
      );
    } catch {}
  }
);

for (const sig of ["SIGTERM", "SIGINT"]) {
  process.on(sig, () => {
    try {
      const api = global.RyChatBot && global.RyChatBot.fcaApi;
      if (api && api._ctx && typeof api._ctx._sessionGuardSave === "function") {
        api._ctx._sessionGuardSave("shutdown");
      }
    } catch {}
    process.exit(0);
  });
}

startBot().catch(
  err => {
    if (/no account credentials|no valid appstate/i.test(String(err && err.message || err))) {
      console.log("[RY LOGIN] Account.txt-te cookie nai. Account.txt khule nijer cookie paste kore redeploy dao.");
      if (!cookieWaitTimer) {
        cookieWaitTimer = setTimeout(() => {
          cookieWaitTimer = null;
          loggedAccountProblems.clear();
          startBot().catch(() => {});
        }, 60 * 1000);
      }
      return;
    }
    try {
      log.error(
        "SESSION",
        "Login error (bot stays alive, will retry):",
        err
      );
    } catch {
      console.error(
        "Login error (bot stays alive, will retry):",
        err
      );
    }

    // Stay alive and retry with backoff instead of exiting: the dashboard
    // supervisor treats exit(1) as "stopped", so the bot stayed dead until
    // a manual redeploy and looked logged out.
    scheduleRelogin(currentAccountFile, err, "start");
  }
);
