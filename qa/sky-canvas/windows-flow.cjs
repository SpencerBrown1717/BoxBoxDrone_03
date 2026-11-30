"use strict";

const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { once } = require("node:events");
const { existsSync, readFileSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");
const { setTimeout: pause } = require("node:timers/promises");
const { pathToFileURL } = require("node:url");
const { app } = require("electron");

async function until(description, check) {
  const deadline = Date.now() + 25_000;
  do {
    const result = await check();
    if (result) return result;
    await pause(100);
  } while (Date.now() < deadline);
  throw new Error(`Timed out waiting for ${description}`);
}

async function exercise() {
  assert.equal(process.versions.electron, "45.5.0");
  const installed = process.env.SKY_FLOW_INSTALLED_APP;
  const profile = process.env.SKYCANVAS_USER_DATA_DIR;
  assert.ok(installed && profile && !existsSync(profile), "Expected installed app files and a fresh profile path");
  const { version } = require(join(installed, "package.json"));
  assert.equal(version, "0.2.2");

  const dist = join(installed, "dist");
  const created = once(app, "browser-window-created");
  require(join(dist, "main.js"));
  const [, browserWindow] = await created;
  const page = browserWindow.webContents;
  const { sandbox, nodeIntegration, contextIsolation } = page.getLastWebPreferences();
  assert.equal(sandbox, true);
  assert.equal(nodeIntegration, false);
  assert.equal(contextIsolation, true);
  const renderer = pathToFileURL(join(dist, "renderer", "index.html")).href;

  function inPage(fn, ...args) {
    return page.executeJavaScript(`(${fn.toString()})(...${JSON.stringify(args)})`, true);
  }

  async function click(id) {
    assert.ok(await inPage((id) => {
      const control = document.getElementById(id);
      if (!control?.getClientRects().length || control.disabled) return false;
      control.click();
      return true;
    }, id), `Expected an available ${id} control`);
  }

  async function ask(command) {
    const responseCount = await inPage((command) => {
      const field = document.querySelector("#agent-input");
      if (!field?.getClientRects().length) throw new Error("Open the Agent before entering a command");
      const count = document.querySelectorAll("#agent-log .msg.agent").length;
      field.value = command;
      field.form.requestSubmit();
      return count;
    }, command);
    return until(`the Agent response to ${command}`, () => inPage((previous) => {
      const responses = document.querySelectorAll("#agent-log .msg.agent");
      const text = responses[previous]?.textContent;
      return text && text !== "Working on it…" ? text : null;
    }, responseCount));
  }

  await until("the installed renderer to load", async () => !page.isLoading() && page.getURL() === renderer);
  const ready = await until("the app to render its starting show", () => inPage(() => window.__skycanvasReady));
  assert.equal(ready.drones, 100);
  await click("agent-open");
  assert.match(await ask("American flag, 100 drones, over Palo Alto"), /American flag, 100 drones/i);
  assert.equal(await inPage(() => document.querySelector("#site").value), "palo-alto");
  console.log("PASS The installed renderer and Agent designed the 100-drone flag at the requested site.");

  assert.match(await ask("play the show"), /playing/i);
  const time = () => inPage(() => Number(document.querySelector("#scrub").value));
  const initialTime = await time();
  await until("the preview timeline to advance", async () => await time() > initialTime);
  console.log("PASS Agent playback advanced the preview timeline.");

  const exportPath = join(profile, "windows-flow.sky");
  let downloads = 0;
  let downloadState;
  let downloadName;
  page.session.on("will-download", (_event, item) => {
    downloads += 1;
    downloadName = item.getFilename();
    item.setSavePath(exportPath);
    item.once("done", (_event, state) => { downloadState = state; });
  });
  assert.match(await ask("export the show"), /blocked/i);
  assert.equal(downloads, 0);
  assert.equal(existsSync(exportPath), false);
  await click("agent-close");
  await click("checks-tab");
  await click("confirm-weather");
  await click("agent-open");
  assert.match(await ask("run the safety check"), /safety passed/i);
  assert.match(await ask("export the show"), /exported.*100 per-drone/i);
  assert.equal(await until("the verified export download to finish", () => downloadState), "completed");
  assert.equal(downloads, 1);
  assert.match(downloadName, /\.sky$/);
  console.log("PASS The export gate blocked the unchecked show, then produced one .sky after the safety check.");

  const archive = readFileSync(exportPath);
  const { checksum, ...bundle } = JSON.parse(archive);
  const { canonicalPayload, checksumOf } = require(join(dist, "verified", "skyExport.js"));
  assert.equal(checksumOf(canonicalPayload(bundle)), checksum);
  assert.equal(bundle.droneCount, 100);
  assert.equal(bundle.files.length, 100);
  assert.equal(new Set(bundle.files.map(({ droneId }) => droneId)).size, 100);

  const { runJointShow } = require(join(dist, "boombox", "jointSim.js"));
  const replay = runJointShow(bundle.files);
  assert.equal(replay.source, "boombox");
  assert.equal(replay.dronesLoaded, 100);
  assert.equal(replay.dronesRejected, 0);
  assert.ok(replay.safetyGatesPassed, JSON.stringify(replay.faults));
  const completed = replay.perDrone.filter(({ status }) => status === "completed").length;
  assert.equal(completed, 100);
  const sha256 = createHash("sha256").update(archive).digest("hex");
  console.log(`PASS Boombox replay completed the 100 trajectories in the downloaded .sky (SHA-256 ${sha256}).`);

  const receipt = {
    version,
    electron: process.versions.electron,
    platform: process.platform,
    arch: process.arch,
    sandbox,
    downloads,
    sha256,
    replay: { completed, safetyPassed: replay.safetyGatesPassed },
  };
  writeFileSync(join(profile, "windows-flow.json"), JSON.stringify(receipt, null, 2));
}

exercise().then(() => app.exit(0), (error) => {
  console.error(error);
  app.exit(1);
});
