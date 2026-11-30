function hasExited(child) {
  return !child || child.exitCode !== null || child.signalCode !== null;
}

function waitForExit(child, timeoutMs) {
  if (hasExited(child)) return Promise.resolve(true);
  return new Promise((resolve) => {
    let settled = false;
    const finish = (exited) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      child.removeListener("close", onExit);
      child.removeListener("exit", onExit);
      resolve(exited);
    };
    const onExit = () => finish(true);
    const timer = setTimeout(() => finish(hasExited(child)), timeoutMs);
    child.once("close", onExit);
    child.once("exit", onExit);
    if (hasExited(child)) finish(true);
  });
}

async function stopChildProcess(child, {
  gracePeriodMs = 5000,
  forcePeriodMs = 2000,
} = {}) {
  if (!child || hasExited(child)) return { stopped: true, forced: false };
  if (!Number.isInteger(gracePeriodMs) || gracePeriodMs < 0 ||
      !Number.isInteger(forcePeriodMs) || forcePeriodMs < 0) {
    throw new Error("Shutdown wait periods must be non-negative integers.");
  }

  try {
    child.kill();
  } catch (error) {
    if (hasExited(child)) return { stopped: true, forced: false };
  }
  if (await waitForExit(child, gracePeriodMs)) {
    return { stopped: true, forced: false };
  }

  try {
    child.kill("SIGKILL");
  } catch (error) {
    if (hasExited(child)) return { stopped: true, forced: true };
  }
  if (await waitForExit(child, forcePeriodMs)) {
    return { stopped: true, forced: true };
  }
  throw new Error("The Técnico Pro local server did not stop after graceful and forced shutdown.");
}

module.exports = { hasExited, stopChildProcess };
