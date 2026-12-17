"use strict";
(() => {
  const $ = (id) => document.getElementById(id);
  const labels = {
    offset: "GPS mismatch",
    brief: "Brief GPS loss",
    loss: "Long GPS loss",
    blank: "Covered lens",
    duplicate: "Identical blocks",
    stale: "Old map",
    change: "Changed roof",
    normal: "Baseline",
  };
  const result = {
    agree: [
      "Readings agree",
      "The image points to one block. Its position agrees with GPS within the 4 m test threshold.",
    ],
    disagree: [
      "Readings disagree",
      "Argus flags the difference for review and leaves the map unchanged. The cause is unknown.",
    ],
    "visual-only": [
      "Image match only",
      "GPS is unavailable. The camera still matches a block, but this estimate cannot steer the aircraft.",
    ],
    blank: ["View obscured", "The frame lacks contrast. Boombox withholds the ground position."],
    ambiguous: [
      "Two possible locations",
      "Two blocks have identical pixels. Boombox withholds the position even though GPS is available.",
    ],
    unmatched: [
      "No matching image",
      "The roof has changed. The previous map no longer matches these pixels. Try the reviewed map above.",
    ],
    stale: [
      "Map out of date",
      "Survey updates stopped at 40 s. Boombox withholds matches once the reference is over 45 s old.",
    ],
  };
  const boards = GroundCity.build();
  const { width: W, height: H, originX: X, originY: Y } = GroundCity;
  const { route, runs } = GroundRecords;
  let run, index, timer, base;
  const palette = { visual: "#65f7d9", gps: "#ffc069", route: "#cbe3ff", black: "#081824" };
  const toCoord = (pair) => (pair ? pair.map((n) => n.toFixed(1)).join(", ") + " m" : "Unavailable");
  const distance = (n) => (n === null ? "—" : n.toFixed(2) + " m");
  const stamp = (t) => Math.floor(t / 60) + ":" + (t % 60).toFixed(2).padStart(5, "0");
  const bitmap = document.createElement("canvas");
  bitmap.width = W;
  bitmap.height = H;
  function prepare(board) {
    const g = bitmap.getContext("2d"),
      data = g.createImageData(W, H);
    board.cells.forEach((v, i) => {
      data.data.set([(v >> 16) * 0.62 + 3, ((v >> 8) & 255) * 0.69 + 10, (v & 255) * 0.76 + 18, 255], i * 4);
    });
    g.putImageData(data, 0, 0);
  }
  function thumbnail(id, pixels) {
    const g = $(id).getContext("2d"),
      img = g.createImageData(64, 64);
    if (pixels) pixels.forEach((v, i) => img.data.set([v, v, v, 255], i * 4));
    g.putImageData(img, 0, 0);
  }
  function drawMap(f) {
    const ctx = $("city").getContext("2d");
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.drawImage(bitmap, 0, 0);
    const scale = Math.max(1, Math.min(1.7, W / Math.max(300, $("city").clientWidth)));
    function line(points, colour, width, dash = []) {
      ctx.beginPath();
      points.forEach(([x, y]) => ctx.lineTo(X + x, Y - y));
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.setLineDash(dash);
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    function label(text, x, y, color = "white") {
      ctx.font = "600 " + 14 * scale + "px -apple-system, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const w = ctx.measureText(text).width + 18 * scale;
      x = Math.max(w / 2 + 5, Math.min(W - w / 2 - 5, x));
      ctx.fillStyle = "#0b1522ee";
      ctx.beginPath();
      ctx.roundRect(x - w / 2, y - 13 * scale, w, 26 * scale, 5 * scale);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
    }
    if ($("showCoverage").checked) {
      [...f.coverage].forEach((state, i) => {
        if (state === "-") return;
        const x = X + i * 50 - 24;
        ctx.fillStyle = state === "+" ? "#4dfed338" : "#a7ebff14";
        ctx.strokeStyle = state === "+" ? "#7fe9daab" : "#cbefff44";
        ctx.lineWidth = 1;
        ctx.fillRect(x, Y - 65, 48, 99);
        ctx.strokeRect(x, Y - 65, 48, 99);
      });
    }
    line(route, palette.black, 6);
    line(route, palette.route, 2.5, [6, 6]);
    const path = run.frames.slice(0, index + 1).map((s) => [s.x, s.y]);
    line(path, "#cbe3ff", 3);
    for (const x of [0, 800]) {
      ctx.fillStyle = palette.black;
      ctx.fillRect(X + x - 8, Y - 8, 16, 16);
      ctx.strokeStyle = "white";
      ctx.lineWidth = 2;
      ctx.strokeRect(X + x - 6, Y - 6, 12, 12);
      label(x === 0 ? "Depot" : "Drop", X + x, Y + 42 * scale);
    }
    if (f.gps && f.visual && f.status === "disagree") line([f.visual, f.gps], palette.gps, 2, [3, 4]);
    if (f.gps) {
      const [x, y] = f.gps;
      ctx.save();
      ctx.translate(X + x, Y - y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = palette.black;
      ctx.fillRect(-9, -9, 18, 18);
      ctx.lineWidth = 3;
      ctx.strokeStyle = palette.gps;
      ctx.strokeRect(-7, -7, 14, 14);
      ctx.restore();
      if (f.status === "disagree") label("GPS", X + x + 52 * scale, Y - y + 20, palette.gps);
    }
    const circle = (x, y, r, color, w) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.arc(X + x, Y - y, r, 0, 2 * Math.PI);
      ctx.stroke();
    };
    if (f.visual) {
      const [x, y] = f.visual;
      ctx.strokeStyle = palette.visual;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(X + x - 32, Y - y - 32, 64, 64);
      circle(x, y, 16, palette.black, 7);
      circle(x, y, 16, palette.visual, 3.5);
      label("Ground match", X + x, Y - y - 39 - 17 * scale, palette.visual);
    } else label("Simulator", X + f.x, Y - f.y - 46 * scale);
    circle(f.x, f.y, 3, palette.black, 6);
    circle(f.x, f.y, 2, "white", 4);
    ctx.fillStyle = palette.black;
    ctx.fillRect(23, H - 37, 124, 24);
    ctx.fillStyle = "white";
    ctx.fillRect(35, H - 26, 100, 2);
    ctx.fillRect(35, H - 31, 2, 7);
    ctx.fillRect(133, H - 31, 2, 7);
    label("100 m", 85, H - 55);
  }
  function describe(f) {
    const last = index === run.frames.length - 1;
    const returnLeg = run.frames.slice(0, index + 1).some((v) => v.z < 4);
    $("phase").textContent =
      f.t <= 60
        ? "Initial hold"
        : !f.gps
          ? last
            ? "Return decision"
            : "GPS hold"
          : last
            ? "Complete"
            : f.z < 4
              ? "Delivery hold"
              : returnLeg
                ? "Return leg"
                : "Outbound";
    if (run.id === "reviewed" || run.id === "change")
      return "Both replays use identical camera frames and the same completed route. Only the map edition changes.";
    if (run.id === "loss")
      return "After 2 s without GPS, the simulator stops before delivery and requests a return. It does not simulate the return flight.";
    if (run.id === "brief")
      return "The simulator holds during a 1.5 s GPS gap, then resumes after GPS recovers. The camera estimate has no effect on the decision.";
    if (run.id === "normal")
      return "The fictional delivery completes the outbound and return legs. No signal or image faults were added.";
    return "This comparison uses the completed baseline flight. Only the replay inputs change. The delivery controller never receives the result.";
  }
  function show(n) {
    index = Math.min(run.frames.length - 1, Math.max(n, 0));
    const f = run.frames[index];
    $("scrub").value = index;
    $("scrub").setAttribute("aria-valuetext", stamp(f.t));
    $("clock").textContent = stamp(f.t) + " / " + stamp(run.frames.at(-1).t);
    $("prev").disabled = index === 0;
    $("next").disabled = index === run.frames.length - 1;
    $("result").textContent = result[f.status][0];
    $("result").dataset.state = f.status;
    $("meaning").textContent = result[f.status][1];
    $("fix").textContent = toCoord(f.visual);
    $("sat").textContent = toCoord(f.gps);
    $("diff").textContent = distance(f.delta);
    $("error").textContent = distance(f.error);
    $("counts").textContent = f.fresh + " / 17 current blocks";
    const count = f.coverage.replaceAll("-", "").length;
    $("history").textContent =
      count +
      " of 17 blocks revisited on this run. " +
      (f.age === null
        ? "No verified block for this frame."
        : f.sources + " survey views, last checked " + f.age.toFixed(1) + " s ago.");
    const alert = run.alerts[0];
    $("signal").hidden = !alert;
    if (alert) {
      const summary = alert.kind === "disagree"
        ? "GPS mismatch · Peak gap " + distance(alert.peakDifferenceM)
        : "GPS unavailable";
      $("signal").textContent = "Run summary · " + summary + " · " + alert.samples + " samples";
    }
    $("decision").textContent = describe(f);
    $("blocks").replaceChildren(
      ...[...f.coverage].map((state) => {
        const b = document.createElement("b");
        b.dataset.age = state;
        return b;
      }),
    );
    const cameraBoard = run.id === "change" ? boards.changed : base;
    thumbnail("camera", GroundCity.capture(cameraBoard.gray, ...f.camera, index + 101, f.status === "blank"));
    const previous = f.status === "unmatched" && run.id === "change";
    const region = previous ? [320, 30] : f.visual;
    $("caption").textContent = previous ? "Prior survey · fixed view" : "Argus reference";
    thumbnail("reference", region && GroundCity.capture(base.gray, ...region, null));
    $("noMatch").hidden = !!region;
    drawMap(f);
  }
  function stop() {
    clearInterval(timer);
    timer = null;
    $("playShape").setAttribute("d", "M5 3v14l12-7z");
    $("play").setAttribute("aria-label", "Play");
  }
  function seek(n) {
    stop();
    show(n);
  }
  function select(id, keepFrame = false) {
    const change = id === "change";
    $("revision").hidden = !change;
    if (!keepFrame) $("useReview").checked = false;
    const reviewed = change && $("useReview").checked;
    $("version").textContent = reviewed
      ? "Edition 2 · Two matching survey submissions passed a simulated review."
      : "Edition 1 · A new roof appeared after the last survey.";
    run = runs.find((r) => r.id === (reviewed ? "reviewed" : id));
    base = reviewed ? boards.changed : (boards[id] ?? boards.normal);
    prepare(base);
    for (const b of $("cases").children) b.setAttribute("aria-pressed", String(b.dataset.id === id));
    $("scrub").max = run.frames.length - 1;
    $("event").textContent = id === "normal" ? "Checkpoint" : reviewed ? "View roof" : "Jump to event";
    const ctx = $("marks").getContext("2d"),
      step = 900 / (run.frames.length - 1);
    run.frames.forEach((f, i) => {
      ctx.fillStyle = f.status === "agree" ? "#446073" : f.status === "visual-only" ? "#98c8ff" : palette.gps;
      ctx.fillRect(i * step - step / 2, 0, step + 1, 10);
    });
    seek(keepFrame ? index : run.event);
  }
  $("useReview").onchange = () => select("change", true);
  for (const id in labels) {
    const button = document.createElement("button");
    button.textContent = labels[id];
    button.dataset.id = id;
    button.onclick = () => select(id);
    $("cases").append(button);
  }
  $("scrub").oninput = (e) => seek(+e.target.value);
  $("showCoverage").onchange = () => drawMap(run.frames[index]);
  $("event").onclick = () => seek(run.event);
  $("prev").onclick = () => seek(index - 1);
  $("next").onclick = () => seek(index + 1);
  $("play").onclick = () => {
    if (timer) {
      stop();
      return;
    }
    if (index === run.frames.length - 1) show(0);
    $("play").setAttribute("aria-label", "Pause");
    $("playShape").setAttribute("d", "M4 3h4v14H4zm8 0h4v14h-4z");
    timer = setInterval(() => {
      show(index + 1);
      if (index === run.frames.length - 1) stop();
    }, 260);
  };
  window.addEventListener("resize", () => drawMap(run.frames[index]));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });
  select("offset");
})();
