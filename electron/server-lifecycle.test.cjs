const test = require("node:test");
const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const { hasExited, stopChildProcess } = require("./server-lifecycle.cjs");

function fakeChild({ gracefulExit = true, forcedExit = true } = {}) {
  const child = new EventEmitter();
  child.exitCode = null;
  child.signalCode = null;
  child.kills = [];
  child.kill = (signal) => {
    child.kills.push(signal || "SIGTERM");
    if ((!signal && gracefulExit) || (signal === "SIGKILL" && forcedExit)) {
      child.signalCode = signal || "SIGTERM";
      queueMicrotask(() => child.emit("close", null, child.signalCode));
    }
    return true;
  };
  return child;
}

test("recognizes an absent or already-exited child", async () => {
  assert.equal(hasExited(null), true);
  const child = fakeChild();
  child.exitCode = 0;
  assert.equal(hasExited(child), true);
  assert.deepEqual(await stopChildProcess(child), { stopped: true, forced: false });
  assert.deepEqual(await stopChildProcess(null), { stopped: true, forced: false });
});

test("requests graceful shutdown and waits for process close", async () => {
  const child = fakeChild();
  const result = await stopChildProcess(child, { gracePeriodMs: 50, forcePeriodMs: 50 });
  assert.deepEqual(result, { stopped: true, forced: false });
  assert.deepEqual(child.kills, ["SIGTERM"]);
});

test("escalates to forced termination when graceful shutdown times out", async () => {
  const child = fakeChild({ gracefulExit: false, forcedExit: true });
  const result = await stopChildProcess(child, { gracePeriodMs: 5, forcePeriodMs: 50 });
  assert.deepEqual(result, { stopped: true, forced: true });
  assert.deepEqual(child.kills, ["SIGTERM", "SIGKILL"]);
});

test("reports a child that survives both shutdown deadlines", async () => {
  const child = fakeChild({ gracefulExit: false, forcedExit: false });
  await assert.rejects(
    stopChildProcess(child, { gracePeriodMs: 5, forcePeriodMs: 5 }),
    /did not stop after graceful and forced shutdown/
  );
  assert.deepEqual(child.kills, ["SIGTERM", "SIGKILL"]);
});

test("rejects invalid shutdown deadlines", async () => {
  await assert.rejects(stopChildProcess(fakeChild(), { gracePeriodMs: -1 }), /non-negative integers/);
});
