const { stopChildProcess } = require("./server-lifecycle.cjs");

function isAddressInUse(error, stderr = "") {
  const errorText = error && (error.message || String(error));
  return Boolean(error && error.code === "EADDRINUSE") ||
    /EADDRINUSE|address already in use/i.test(String(errorText || "") + "\n" + stderr);
}

async function startServerWithPortRetry({
  initialConfig,
  reservePort,
  startServer,
  waitForServer,
  maxAttempts = 3,
  onOutput = () => {},
}) {
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 5) {
    throw new Error("maxAttempts must be between 1 and 5");
  }

  let port = initialConfig.port;
  let lastError;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const config = { ...initialConfig, port };
    const url = "http://127.0.0.1:" + port;
    const child = startServer(config);
    let stderr = "";

    if (child.stdout) child.stdout.on("data", (chunk) => onOutput("stdout", chunk));
    if (child.stderr) child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
      onOutput("stderr", chunk);
    });

    try {
      await waitForServer(url, child, config.readyToken);
      return { child, config, url, attempts: attempt };
    } catch (error) {
      lastError = error;
      const shouldRetry = isAddressInUse(error, stderr) && attempt < maxAttempts;
      try {
        await stopChildProcess(child, { gracePeriodMs: 1000, forcePeriodMs: 1000 });
      } catch (shutdownError) {
        error.message += " Local server cleanup also failed: " + shutdownError.message;
        throw error;
      }
      if (!shouldRetry) throw error;
      port = await reservePort();
      if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error("Could not reserve a valid loopback port after an address collision.");
      }
    }
  }

  throw lastError || new Error("The local Técnico Pro server could not be started.");
}

module.exports = { isAddressInUse, startServerWithPortRetry };
