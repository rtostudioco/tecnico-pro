const test = require("node:test");
const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const { PassThrough } = require("node:stream");
const { isAddressInUse, startServerWithPortRetry } = require("./server-launch.cjs");

function childProcess() {
  const child = new EventEmitter();
  child.stdout = new PassThrough();
  child.stderr = new PassThrough();
  child.exitCode = null;
  child.signalCode = null;
  child.killed = false;
  child.kill = () => { child.killed = true; child.exitCode = 1; return true; };
  return child;
}

test("recognizes only explicit address-in-use startup failures", () => {
  assert.equal(isAddressInUse({ code: "EADDRINUSE" }), true);
  assert.equal(isAddressInUse(new Error("listen EADDRINUSE")), true);
  assert.equal(isAddressInUse(new Error("address already in use")), true);
  assert.equal(isAddressInUse(new Error("server failed")), false);
});

test("retries a genuine port collision with a fresh port and keeps the same runtime secrets", async () => {
  const attempts = [];
  const children = [];
  let reserveCount = 0;
  const result = await startServerWithPortRetry({
    initialConfig: { host: "127.0.0.1", port: 41000, readyToken: "same-token", authSecret: "same-secret" },
    reservePort: async () => { reserveCount += 1; return 41001; },
    startServer: (config) => {
      attempts.push(config);
      const child = childProcess();
      children.push(child);
      return child;
    },
    waitForServer: async (url, child) => {
      if (url.endsWith(":41000")) {
        child.stderr.write("Error: listen EADDRINUSE: address already in use");
        child.exitCode = 1;
        throw new Error("The local server stopped before becoming ready.");
      }
    },
  });

  assert.equal(reserveCount, 1);
  assert.equal(result.attempts, 2);
  assert.equal(result.url, "http://127.0.0.1:41001");
  assert.equal(result.config.port, 41001);
  assert.equal(attempts[0].authSecret, attempts[1].authSecret);
  assert.equal(attempts[0].readyToken, attempts[1].readyToken);
  assert.equal(children[0].killed, false);
});

test("waits for a collided server process to exit before reserving another port", async () => {
  let firstChild;
  let reserveCalled = false;
  let starts = 0;
  const result = await startServerWithPortRetry({
    initialConfig: { port: 42000, readyToken: "token" },
    reservePort: async () => {
      reserveCalled = true;
      assert.equal(firstChild.signalCode, "SIGTERM");
      return 42001;
    },
    startServer: () => {
      starts += 1;
      if (starts === 1) {
        firstChild = new EventEmitter();
        firstChild.exitCode = null;
        firstChild.signalCode = null;
        firstChild.kill = () => {
          setTimeout(() => {
            firstChild.signalCode = "SIGTERM";
            firstChild.emit("close", null, "SIGTERM");
          }, 10);
          return true;
        };
        return firstChild;
      }
      return childProcess();
    },
    waitForServer: async (url) => {
      if (url.endsWith(":42000")) throw new Error("listen EADDRINUSE");
    },
  });
  assert.equal(reserveCalled, true);
  assert.equal(result.url, "http://127.0.0.1:42001");
});

test("does not retry a non-port startup failure", async () => {
  let starts = 0;
  let reservations = 0;
  await assert.rejects(() => startServerWithPortRetry({
    initialConfig: { port: 41000, readyToken: "token" },
    reservePort: async () => { reservations += 1; return 41001; },
    startServer: () => { starts += 1; return childProcess(); },
    waitForServer: async () => { throw new Error("database bootstrap failure"); },
  }), /database bootstrap failure/);
  assert.equal(starts, 1);
  assert.equal(reservations, 0);
});

test("bounds repeated address collisions and does not exceed the configured attempts", async () => {
  let starts = 0;
  let reservations = 0;
  await assert.rejects(() => startServerWithPortRetry({
    initialConfig: { port: 41000, readyToken: "token" },
    maxAttempts: 2,
    reservePort: async () => { reservations += 1; return 41000 + reservations; },
    startServer: () => { starts += 1; return childProcess(); },
    waitForServer: async (_url, child) => {
      child.stderr.write("EADDRINUSE");
      child.exitCode = 1;
      throw new Error("server did not bind");
    },
  }), /server did not bind/);
  assert.equal(starts, 2);
  assert.equal(reservations, 1);
});
