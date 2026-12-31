const os = require("os");

function formatTime(sec) {
  sec = Math.floor(sec);
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return `${d}d ${h}h ${m}m ${sec % 60}s`;
}

module.exports = {
  config: {
    name: "uptime",
    aliases: ["up", "upt"],
    version: "1.0",
    author: "Ry Samir",
    countDown: 5,
    role: 0,
    shortDescription: "Bot uptime and status",
    longDescription: "Shows uptime and status of Ry Messenger Bot",
    category: "system",
    guide: "{pn}"
  },

  onStart: async function ({ api, event }) {
    const ping = Math.max(0, Date.now() - Number(event.timestamp || Date.now()));
    const ram = (process.memoryUsage().rss / 1024 / 1024).toFixed(1);
    const totalRam = (os.totalmem() / 1024 / 1024 / 1024).toFixed(1);
    const commands = global.RyChatBot?.commands?.size ?? "N/A";
    const users = global.db?.allUserData?.length ?? "N/A";
    const groups = global.db?.allThreadData?.length ?? "N/A";
    const prefix = global.utils?.getPrefix?.(event.threadID) ?? global.RyChatBot?.config?.prefix ?? "¢";
    const now = new Date().toLocaleString("en-GB", { timeZone: "Asia/Dhaka", hour12: true });

    const msg = [
      "╭─── RY MESSENGER BOT ───╮",
      `⏱ Uptime: ${formatTime(process.uptime())}`,
      `📶 Ping: ${ping} ms`,
      `💾 Bot RAM: ${ram} MB`,
      `🖥 Server RAM: ${totalRam} GB`,
      `📦 Commands: ${commands}`,
      `👤 Users: ${users}`,
      `👥 Groups: ${groups}`,
      `🔑 Prefix: ${prefix}`,
      `⚙️ Node: ${process.version}`,
      `🕒 ${now}`,
      "╰──── Admin: Ryomen Sukuna☠ ────╯"
    ].join("\n");

    const effects = ["avatar_love", "avatar_anger", "avatar_laugh", "avatar_cry"];
    const effect = effects[Math.floor(Math.random() * effects.length)];

    return api.sendMessage({ body: msg, effect }, event.threadID, event.messageID);
  }
};
