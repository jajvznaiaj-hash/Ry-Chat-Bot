<p align="center"><img src="assets/ry-chat-bot-banner.svg" alt="Ry Chat Bot by Ry Samir" width="100%"></p>

# Ry Chat Bot

**Author: Ry Samir** · Version: `1.0.0`

Ry Chat Bot is Ry Samir's own Messenger bot fork, powered by
[ry-fca0.1](https://www.npmjs.com/package/ry-fca0.1) from npm.
Prefix: `.` (dot)

> **Fork users:** make your fork **private**, paste your cookie in `Account.txt`, then deploy. That is all.

> Unofficial project. Not affiliated with Meta, Facebook or Messenger.
> Use a separate bot account, not your main account. No bot can promise
> no logout, no checkpoint and no ban.

## Run your own bot

Same simple system as other forks — cookie in `Account.txt`, deploy, run:

1. **Fork** this repo on GitHub (top right **Fork** button).
2. Make your fork **private** (your fork → Settings → Danger Zone →
   Change visibility → Make private), so nobody can see your cookie.
3. Open **`Account.txt`** in your fork, delete the instruction lines
   and paste your own bot account cookie/appState JSON there. Commit.
   Also set your owner/admin UID in `config.json`.
4. Deploy your fork:
   - **Render**: New → Blueprint → choose your fork
     (the included `render.yaml` + `Dockerfile` set everything up).
   - **Railway**: New Project → Deploy from GitHub repo → choose your
     fork (the included `railway.json` + `Dockerfile` set everything
     up; Railway gives the port automatically).
5. Wait for `LOGIN SUCCESS` in the deploy logs, then test `.help`
   in a Messenger group.

That is all. No Environment variable setup is needed — the bot reads
the cookie from `Account.txt`, like other forks. If `Account.txt` has
no cookie yet, the bot stays alive and the log says exactly what to do;
it never crashes with a FATAL error.

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/RySamir/Ry-Chat-Bot)

The button above deploys this public repo as-is (no cookie, bot waits).
For your own running bot, use the fork steps above so your cookie
stays in your private fork.

> ⚠️ Never put a real cookie in a **public** repo. Anyone who can see
> it can log in as the bot account, and the cookie stays in commit
> history even if you delete it later. Fork private first, then paste.
> If a cookie was ever exposed, change the account password / log out
> all sessions and use a fresh cookie.

## Cookie Editor / c3c cookie

All of these work in `Account.txt` (private fork/hosting only, never public):

- **Cookie-Editor**: open facebook.com logged in as the bot account →
  Cookie-Editor extension → Export → **JSON** → paste the whole export
  into `Account.txt`.
- **c3c**: export/copy the appState JSON → paste it into `Account.txt`.
- **Raw cookie string**: `c_user=...; xs=...; datr=...` also works.
- **Netscape** `cookies.txt` export also works.

The export must contain **`c_user` and `xs`** — if one is missing the log
says `[RY COOKIE] ... missing: xs` (or `c_user`) and the bot waits instead
of crash-looping. Export again from a logged-in facebook.com tab and paste
the full export. One cookie in one place only: running the same cookie on
Railway + Render/Altare at the same time logs the session out.

## Bot off hoy kano? (why the bot goes off)

Check the log line: `[RY OFF?]` = process/hosting restart (crash, OOM or
free-hosting sleep — it auto-restarts with backoff, never stops forever),
`[RY SESSION]` / `[RY CHECKPOINT]` = Facebook killed the cookie session
(expired, checkpoint, or same cookie in two places — fresh full cookie in
private `Account.txt`, redeploy once). Free hosting can still sleep and
Facebook can still checkpoint an account; no code can guarantee no logout.

## Install

```bash
npm i
```

## Run

```bash
npm start
```

## Commands

127 commands are in the keep/load list (`keepCommands.json`), including
help, ping, uptime, effect, baby, slot, song, bet, shell, wl, avatar and
ffinfo. Run `.help` in Messenger for the full category-wise list.
Without the prefix, commands work for admin/owner only.
Baby/bot chat answers everyone with a plain reply.

## Effects

`love`, `gift_wrap`, `celebration`, `fire`, `halloween`, `nom_nom_dash`,
`new_years`, `valentines_day`, `anti_valentines`

## Get new fixes in your fork

GitHub forks do not update by themselves. Two ways:

1. **Sync fork button:** open your fork on GitHub → **Sync fork** →
   **Update branch**. Your `Account.txt` cookie stays.
2. **Auto-sync:** open your fork → **Actions** tab → enable workflows
   once. The included sync workflow then pulls new fixes from
   `RySamir/Ry-Chat-Bot` every day and never overwrites your
   `Account.txt` or `config.json`. You can also run it anytime from
   Actions → "Sync upstream fixes" → **Run workflow**.

After syncing, redeploy on Render/Railway to run the new code.

## Free hosting note

Render free tier spins the service down after about 15 minutes without
traffic, so the bot can turn off by itself. The bot now pings its own
`/health` every 10 minutes automatically (no setup). For stronger
uptime, add a free external uptime monitor pinging
`https://your-service.onrender.com/health` every 10 minutes.
Free tier still cannot guarantee 24/7.

If logs say `Account.txt is empty (1 bytes, cookie nai)`, the cookie
was not saved in the file — paste the cookie in `Account.txt`, commit,
then redeploy.

## Safety / anti-report hardening

Honest limit first: **no code can stop Facebook reports, checkpoint,
restriction or ban.** Anyone can still report the bot account, and
Facebook decides. What this fork does is reduce spam-like triggers:

- Send queue with 1.2–2s gaps, typing indicator off, presence/seen off
- Per-user limit 8 commands/min, per-group 15/min, 5s cooldown floor
  (owner 1s), group command gap 4s, duplicate command suppression
- Baby/chat 6s cooldown, bot never replies to its own messages
- Mass commands (tag, all, notification, mention, broadcast, kickall…)
  are bot-admin only; outgoing mentions capped at 20, links at 3
- `autosticker`, `autoreact`, `typingindicator` are not loaded
- Error replies are short and rate-limited per group

Safer use: run a separate bot account (not your main), keep the fork
private, use a fresh cookie after any exposure, do not run the same
cookie in two bots at once, and do not spam groups the bot was not
invited to. These settings reduce risk; they are not a guarantee.

## License

MIT

## 3-day uptime setup

Built for long uptime: cache caps/TTL cleanup, MQTT watchdog reconnect,
hourly memory watch, crash auto-restart, send gaps, autosticker/autoreact/
typingindicator off. For 3 days you also need: a **fresh full cookie**
(`c_user` + `xs`) in **private hosting only**, the **same cookie in ONE
hosting only** (Railway OR Render, never both), and hosting that does not
sleep (Render free sleeps ~15m; Railway trial credit can run out).
Fork users: **Sync fork → Update branch**, then redeploy.
Honest limit: if Facebook kills the session/checkpoints the account, no
code can bring it back — fresh cookie + redeploy once.
