const path = require("node:path");

function sqliteFileUrl(databasePath, pathApi = path) {
  if (!pathApi.isAbsolute(databasePath)) {
    throw new Error("Desktop SQLite database path must be absolute.");
  }
  return "file:" + databasePath.replace(/\\/g, "/");
}

function createRuntimeConfig({ userDataPath, port, authSecret, cronSecret }, pathApi = path) {
  if (!pathApi.isAbsolute(userDataPath)) throw new Error("Desktop user-data directory must be absolute.");
  const numericPort = Number(port);
  if (!Number.isInteger(numericPort) || numericPort < 1024 || numericPort > 65535) {
    throw new Error("Desktop server port must be between 1024 and 65535.");
  }
  for (const [name, secret] of [["AUTH_SECRET", authSecret], ["CRON_SECRET", cronSecret]]) {
    if (typeof secret !== "string" || secret.length < 32 || /change.?me|placeholder|example|default/i.test(secret)) {
      throw new Error(name + " must be a unique non-placeholder secret of at least 32 characters.");
    }
  }
  const databasePath = pathApi.join(userDataPath, "tecnico-pro.sqlite");
  return {
    host: "127.0.0.1",
    port: numericPort,
    databasePath,
    databaseUrl: sqliteFileUrl(databasePath, pathApi),
    authSecret,
    cronSecret,
  };
}

module.exports = { sqliteFileUrl, createRuntimeConfig };
