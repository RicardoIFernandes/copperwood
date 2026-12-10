/* Copperwood live digital twin: a small auto repair shop, seen from above.
   A customer drops off the car and checks in at the front office, the car is
   fixed in a bay (sometimes waiting for parts), washed and parked for pickup,
   the invoice goes out, the customer comes back, pays and drives away.
   When the waiting lot is full, new customers drive past. 1 second = 12 minutes. */
(function () {
  const root = document.getElementById("twin");
  if (!root) return;
  const svg = root.querySelector("svg");
  const NS = "http://www.w3.org/2000/svg";
  const FF = "-apple-system,BlinkMacSystemFont,Inter,Helvetica,Arial,sans-serif";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const SIM = 12, SPEED = 260, WALK = 190, DAY = 600, WINDOW = 1200;
  const LANE = 488, WALKWAY = 452, AISLE = 255;
  const DESK = [115, 360];
  const QPOS = [[115, 418], [60, LANE], [20, LANE], [-20, LANE], [-60, LANE]];
  const DOOR = [140, 225], CHECKIN_SPOT = [104, 184], PAY_SPOT = [172, 184], CARD = [137, 99];
  const BAYX = [295, 445, 595, 745], BAYY = 120;
  const WASH = [880, 120];
  const LOTX = [290, 360, 430, 500, 570, 640], LOTY = 335;
  const PICKX = [752, 804, 856, 908];
  const COLORS = ["#e9edf5", "#7ea0ff", "#c9ced8", "#E2A56F", "#5b6b85", "#b8c7ff", "#d98f7a"];
  const SKIN = ["#f1d1b5", "#d9a77f", "#a8714d", "#6b4630"];
  const JOBS = [["Brake job", 480], ["Oil change", 89], ["Timing belt", 720], ["AC repair", 390], ["New tires", 640], ["Diagnostics", 120], ["Suspension", 560]];

  const SCENARIOS = {
    today: { bays: 3, parts: 0.6, note: "Today: bays sit idle waiting for parts while the lot fills up. When it is full, customers drive away." },
    bay:   { bays: 4, parts: 0.6, note: "A 4th bay fixes more cars, but it costs a lift, the space and another mechanic." },
    parts: { bays: 3, parts: 0.08, note: "Order parts when the customer books: same 3 bays, more cars fixed, almost nobody turned away. Almost free." },
  };

  // ---------- drawing helpers ----------
  const el = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); (parent || svg).appendChild(n); return n; };
  const txt = (s, attrs, parent) => { const n = el("text", Object.assign({ "font-family": FF, "text-anchor": "middle" }, attrs), parent); n.textContent = s; return n; };
  const line = (x1, y1, x2, y2, attrs, parent) => el("line", Object.assign({ x1, y1, x2, y2 }, attrs), parent);
  function person(shirt, skin, parent) {
    const g = el("g", {}, parent), b = el("g", {}, g);
    el("ellipse", { cx: 0, cy: 0, rx: 5.5, ry: 9, fill: shirt, stroke: "rgba(0,0,0,.4)", "stroke-width": 1 }, b);
    el("circle", { cx: 1, cy: 0, r: 4.6, fill: skin }, b);
    g.b = b; return g;
  }
  const place = (g, x, y, h) => { g.setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)})`); g.b.setAttribute("transform", `rotate(${Math.round(h)})`); };

  const defs = el("defs", {});
  const glow = el("filter", { id: "tw-glow", x: "-50%", y: "-50%", width: "200%", height: "200%" }, defs);
  el("feGaussianBlur", { stdDeviation: 5, result: "b" }, glow);
  const mg = el("feMerge", {}, glow); el("feMergeNode", { in: "b" }, mg); el("feMergeNode", { in: "SourceGraphic" }, mg);

  // street + sidewalk
  el("rect", { x: 0, y: 444, width: 1000, height: 20, fill: "#122030" });
  el("rect", { x: 0, y: 464, width: 1000, height: 56, fill: "#0b131c" });
  line(0, 508, 1000, 508, { stroke: "rgba(255,255,255,.18)", "stroke-width": 2, "stroke-dasharray": "18 14" });
  txt("Street", { x: 960, y: 516, fill: "rgba(255,255,255,.3)", "font-size": 13, "text-anchor": "end" });
  // building floor + walls (entrance bottom-left, exit on the right)
  el("rect", { x: 40, y: 30, width: 920, height: 410, fill: "rgba(120,160,255,.035)" });
  const wall = { stroke: "rgba(255,255,255,.28)", "stroke-width": 4, "stroke-linecap": "round" };
  [[40, 30, 960, 30], [40, 30, 40, 440], [40, 440, 82, 440], [148, 440, 960, 440], [960, 30, 960, 222], [960, 288, 960, 440]]
    .forEach(([a, b, c, d]) => line(a, b, c, d, wall));
  txt("Out", { x: 980, y: 214, fill: "rgba(255,255,255,.4)", "font-size": 12 });
  // aisle
  line(115, AISLE, 960, AISLE, { stroke: "rgba(255,255,255,.08)", "stroke-width": 34 });
  line(115, AISLE, 960, AISLE, { stroke: "rgba(226,165,111,.35)", "stroke-width": 1.5, "stroke-dasharray": "10 12" });

  // front office with the live work order / invoice screen
  el("rect", { x: 50, y: 40, width: 175, height: 185, fill: "rgba(10,34,56,.9)" });
  const ow = { stroke: "rgba(120,160,255,.5)", "stroke-width": 2 };
  [[50, 40, 225, 40], [50, 40, 50, 225], [225, 40, 225, 225], [50, 225, 122, 225], [158, 225, 225, 225]].forEach(([a, b, c, d]) => line(a, b, c, d, ow));
  txt("Front office", { x: 137, y: 60, fill: "#fff", "font-size": 15, "font-weight": 600 });
  const card = el("g", {});
  el("rect", { x: 64, y: 70, width: 146, height: 58, rx: 7, fill: "#fbfaf7" }, card);
  const cTitle = txt("", { x: 73, y: 87, "text-anchor": "start", fill: "#1d1d1f", "font-size": 11.5, "font-weight": 700 }, card);
  const cDot = el("circle", { cx: 199, cy: 83, r: 5, fill: "#ccc" }, card);
  const cJob = txt("", { x: 73, y: 103, "text-anchor": "start", fill: "#6e6e73", "font-size": 11 }, card);
  const cAmt = txt("", { x: 201, y: 103, "text-anchor": "end", fill: "#1d1d1f", "font-size": 12, "font-weight": 700 }, card);
  const cPill = el("rect", { x: 73, y: 110, width: 46, height: 13, rx: 6.5, fill: "#2251FF" }, card);
  const cPillT = txt("", { x: 96, y: 120, fill: "#fff", "font-size": 8.5, "font-weight": 700, "letter-spacing": ".06em" }, card);
  el("rect", { x: 64, y: 153, width: 146, height: 8, rx: 3, fill: "rgba(255,255,255,.3)" });
  place(person("#E2A56F", SKIN[1]), 137, 142, 90);
  const CARD_STYLE = { open: ["Work order", "OPEN", "#2251FF"], sent: ["Invoice", "SENT", "#C8834B"], paid: ["Invoice", "PAID ✓", "#1f9d55"] };
  function setCard(kind, c) {
    const [title, pill, color] = CARD_STYLE[kind];
    cTitle.textContent = `${title} #${c.no}`; cJob.textContent = c.job[0];
    cAmt.textContent = kind === "open" ? "" : `$${c.job[1]}`;
    cPill.setAttribute("fill", color); cPillT.textContent = pill; cDot.setAttribute("fill", c.color);
  }

  // drop-off, waiting lot, pickup
  txt("Drop-off", { x: 150, y: 398, fill: "rgba(255,255,255,.55)", "font-size": 13, "text-anchor": "start" });
  const stripe = { stroke: "rgba(255,255,255,.22)", "stroke-width": 2 };
  for (let k = 0; k <= LOTX.length; k++) line(255 + 70 * k, 308, 255 + 70 * k, 364, stripe);
  const lotLabel = txt("Waiting lot", { x: 465, y: 398, fill: "rgba(255,255,255,.75)", "font-size": 15, "font-weight": 600 });
  for (let k = 0; k <= PICKX.length; k++) line(726 + 52 * k, 308, 726 + 52 * k, 364, stripe);
  txt("Ready for pickup", { x: 830, y: 398, fill: "rgba(255,255,255,.75)", "font-size": 15, "font-weight": 600 });

  // bays + wash
  function bayBox(cx, name, parent) {
    const g = el("g", {}, parent);
    const ring = el("rect", { x: cx - 64, y: 38, width: 128, height: 164, rx: 14, fill: "none", stroke: "#E2A56F", "stroke-width": 2.5, opacity: 0, filter: "url(#tw-glow)" }, g);
    el("rect", { x: cx - 62, y: 40, width: 124, height: 160, rx: 12, fill: "rgba(10,34,56,.75)", stroke: "rgba(120,160,255,.35)", "stroke-width": 1.2 }, g);
    line(cx - 54, 200, cx + 54, 200, { stroke: "rgba(226,165,111,.6)", "stroke-width": 3, "stroke-dasharray": "8 6" }, g);
    txt(name, { x: cx, y: 62, fill: "#fff", "font-size": 15, "font-weight": 600 }, g);
    return ring;
  }
  const bays = BAYX.map((cx, i) => {
    const holder = el("g", {});
    const live = el("g", {}, holder);
    const ring = bayBox(cx, "Bay " + (i + 1), live);
    el("rect", { x: cx - 31, y: 96, width: 6, height: 48, rx: 2, fill: "rgba(255,255,255,.25)" }, live);
    el("rect", { x: cx + 25, y: 96, width: 6, height: 48, rx: 2, fill: "rgba(255,255,255,.25)" }, live);
    const status = txt("Free", { x: cx, y: 172, fill: "rgba(255,255,255,.55)", "font-size": 13 }, live);
    el("rect", { x: cx - 40, y: 181, width: 80, height: 5, rx: 2.5, fill: "rgba(255,255,255,.12)" }, live);
    const bar = el("rect", { x: cx - 40, y: 181, width: 0, height: 5, rx: 2.5, fill: "#2251FF" }, live);
    const ghost = el("g", {}, holder);
    el("rect", { x: cx - 62, y: 40, width: 124, height: 160, rx: 12, fill: "none", stroke: "rgba(255,255,255,.2)", "stroke-width": 1.5, "stroke-dasharray": "6 6" }, ghost);
    txt("Room for", { x: cx, y: 114, fill: "rgba(255,255,255,.35)", "font-size": 13 }, ghost);
    txt("a 4th bay", { x: cx, y: 132, fill: "rgba(255,255,255,.35)", "font-size": 13 }, ghost);
    return { cx, live, ghost, ring, status, bar, mech: null, car: null, active: true };
  });
  bayBox(WASH[0], "Wash");
  const washStatus = txt("Free", { x: WASH[0], y: 172, fill: "rgba(255,255,255,.55)", "font-size": 13 });
  const carsG = el("g", {}), peopleG = el("g", {}), flyG = el("g", {});
  bays.forEach((b, i) => { b.mech = person("#5b7bff", SKIN[(i + 2) % 4], b.live); });
  const feed = txt("", { x: 990, y: -16, fill: "rgba(255,255,255,.6)", "font-size": 14, "text-anchor": "end", class: "tw-feed" });

  // ---------- simulation ----------
  let rnd, cars, people, flyers, deskQ, t, rt, nextSpawn, delivered, lost, wash, lot, pick, invoiceNo, warming;
  let scenario = "today", sc, baseline = null;
  const mulberry = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let x = Math.imul(s ^ s >>> 15, 1 | s); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
  const range = (a, b) => a + (b - a) * rnd();
  const pickOne = arr => arr[Math.floor(rnd() * arr.length)];
  const via = (o, tx, ty) => [[o.x, AISLE], [tx, AISLE], [tx, ty]];
  const clock = () => { const m = 480 + Math.floor(t % DAY); return `Day ${Math.floor(t / DAY) + 1} · ${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`; };
  const log = msg => { feed.textContent = `${clock()}  ·  ${msg}`; };

  function reset(name) {
    scenario = name; sc = SCENARIOS[name];
    rnd = mulberry(20261210);
    [cars, people, flyers].forEach(list => list && list.forEach(o => o.node && o.node.remove()));
    cars = []; people = []; flyers = []; deskQ = [];
    t = 0; rt = 0; nextSpawn = 0; delivered = []; lost = []; invoiceNo = 1001;
    wash = null; lot = LOTX.map(() => null); pick = PICKX.map(() => null);
    bays.forEach((b, i) => { b.car = null; b.active = i < sc.bays; b.live.style.display = b.active ? "" : "none"; b.ghost.style.display = b.active ? "none" : ""; });
    root.querySelector(".twin-note").textContent = sc.note;
    root.querySelectorAll("[data-scenario]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.scenario === name)));
    warming = true;
    for (let i = 0; i < 3600; i++) step(1 / 15); // warm up about four working days
    warming = false;
  }

  // ----- cars -----
  function driveAway(c) { c.state = "lost"; c.path = [[1060, LANE]]; lost.push(t); }

  function spawn() {
    const freeBays = bays.filter(b => b.active && !b.car).length;
    const freeLot = lot.filter(s => !s).length;
    const c = { x: -40, y: LANE, h: 0, color: pickOne(COLORS), skin: pickOne(SKIN), path: [], node: null };
    cars.push(c);
    if (freeBays + freeLot - deskQ.length > 0) { c.state = "queue"; deskQ.push(c); updateQueue(); }
    else driveAway(c);
    nextSpawn = t + Math.max(20, -Math.log(1 - rnd()) * 44);
  }

  function updateQueue() {
    deskQ.forEach((c, i) => {
      const target = i === 0 ? DESK : QPOS[Math.min(i - 1, QPOS.length - 1)];
      if (c.qt === target) return;
      c.qt = target;
      if (target[1] === LANE) c.path = [[target[0], LANE]];
      else if (c.y === LANE) c.path = [[115, LANE], target.slice()];
      else c.path = [target.slice()];
    });
  }

  function startCheckin(c) {
    c.state = "checkin"; c.no = invoiceNo++; c.job = pickOne(JOBS);
    walker(c, [c.x + 24, c.y], [[140, c.y], DOOR.slice(), CHECKIN_SPOT.slice()], p => {
      setCard("open", c); log(`Work order #${c.no} opened · ${c.job[0]}`);
      p.h = -90;
      wait(p, 6, p => {
        p.path = [DOOR.slice(), [140, WALKWAY], [-30, WALKWAY]];
        p.onArrive = p => { p.gone = true; };
        deskQ.shift(); c.qt = null; updateQueue(); assign(c);
      });
    });
  }

  function assign(c) {
    const b = bays.find(b => b.active && !b.car);
    const queue = cars.some(o => o.state === "lot" || o.state === "toLot");
    if (b && !queue) return toBay(c, b);
    const k = lot.findIndex(s => !s);
    if (k < 0) return driveAway(c);
    lot[k] = c; c.slot = k; c.state = "toLot"; c.path = via(c, LOTX[k], LOTY);
  }

  function timer(c, minutes, state) { c.state = state; c.t0 = t; c.until = t + minutes; }
  function toBay(c, b) { b.car = c; c.bay = b; c.state = "toBay"; c.path = via(c, b.cx, BAYY); }

  function sendInvoice(c) {
    log(`Invoice #${c.no} sent · $${c.job[1]} · ${c.job[0]}`);
    if (warming) setCard("sent", c);
    else flyers.push({ x0: c.x, y0: c.y - 16, start: rt, done: () => setCard("sent", c), node: null });
  }

  function customerReturns(c) {
    c.state = "customerComing";
    walker(c, [-30, WALKWAY], [[140, WALKWAY], DOOR.slice(), PAY_SPOT.slice()], p => {
      p.h = -90;
      wait(p, 4, p => {
        setCard("paid", c); log(`Invoice #${c.no} paid · $${c.job[1]}`);
        p.path = [DOOR.slice(), [140, AISLE], [c.x + 22, AISLE], [c.x + 22, c.y]];
        p.onArrive = p => {
          p.gone = true; pick[c.pslot] = null; c.state = "out";
          c.path = [[c.x, AISLE], [990, AISLE], [990, LANE], [1060, LANE]];
        };
      });
    });
  }

  function arrive(c) {
    switch (c.state) {
      case "queue": if (deskQ[0] === c && c.x === DESK[0] && c.y === DESK[1]) startCheckin(c); break;
      case "toLot": c.state = "lot"; c.since = t; break;
      case "toBay": c.parts = rnd() < sc.parts; timer(c, range(25, 40), "work1"); break;
      case "toWash": timer(c, 15, "wash"); break;
      case "toPick": c.state = "awaitCustomer"; c.returnAt = t + range(10, 40); sendInvoice(c); break;
      case "out": delivered.push(t); c.gone = true; break;
      case "lost": c.gone = true; break;
    }
  }

  function due(c) {
    switch (c.state) {
      case "work1": if (c.parts) timer(c, range(120, 200), "parts"); else timer(c, range(75, 105), "work2"); break;
      case "parts": timer(c, range(75, 105), "work2"); break;
      case "work2": c.state = "readyBay"; break;
      case "wash": c.state = "readyWash"; break;
    }
  }

  // ----- people -----
  function walker(c, start, path, onArrive) {
    const p = { x: start[0], y: start[1], h: 0, path, onArrive, until: null, shirt: c.color, skin: c.skin, node: null };
    people.push(p); return p;
  }
  function wait(p, minutes, then) { p.until = t + minutes; p.onTimer = then; }

  function travel(o, dist) {
    while (dist > 0 && o.path.length) {
      const [tx, ty] = o.path[0], dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);
      if (d > 0.5) o.h = Math.atan2(dy, dx) * 180 / Math.PI;
      if (d <= dist) { o.x = tx; o.y = ty; o.path.shift(); dist -= d; }
      else { o.x += dx / d * dist; o.y += dy / d * dist; dist = 0; }
    }
    return !o.path.length;
  }

  function step(dt) {
    t += dt * SIM; rt += dt;
    if (t >= nextSpawn) spawn();
    for (const c of cars) {
      if (c.path.length) { if (travel(c, SPEED * dt)) arrive(c); }
      else if (c.until != null && t >= c.until) { c.until = null; due(c); }
      if (c.state === "readyBay" && !wash) { wash = c; c.bay.car = null; c.bay = null; c.state = "toWash"; c.path = via(c, WASH[0], WASH[1]); }
      if (c.state === "readyWash") { const k = pick.findIndex(s => !s); if (k >= 0) { pick[k] = c; c.pslot = k; wash = null; c.state = "toPick"; c.path = via(c, PICKX[k], LOTY); } }
      if (c.state === "awaitCustomer" && t >= c.returnAt) customerReturns(c);
    }
    for (const p of people) {
      if (p.path.length) { if (travel(p, WALK * dt) && p.onArrive) { const f = p.onArrive; p.onArrive = null; f(p); } }
      else if (p.until != null && t >= p.until) { p.until = null; const f = p.onTimer; p.onTimer = null; f(p); }
    }
    // free bays call the next car from the lot (first come, first served)
    bays.forEach(b => {
      if (!b.active || b.car) return;
      const next = cars.filter(c => c.state === "lot").sort((a, z) => a.since - z.since)[0];
      if (next) { lot[next.slot] = null; toBay(next, b); }
    });
    cars = cars.filter(c => { if (c.gone && c.node) c.node.remove(); return !c.gone; });
    people = people.filter(p => { if (p.gone && p.node) p.node.remove(); return !p.gone; });
    delivered = delivered.filter(x => t - x < WINDOW);
    lost = lost.filter(x => t - x < WINDOW);
  }

  // ---------- rendering ----------
  function carNode(c) {
    const g = el("g", {}, carsG), body = el("g", {}, g);
    el("rect", { x: -18, y: -10, width: 36, height: 20, rx: 6, fill: c.color }, body);
    el("rect", { x: 4, y: -8, width: 7, height: 16, rx: 2, fill: "rgba(7,20,32,.8)" }, body);
    el("rect", { x: -13, y: -8, width: 5, height: 16, rx: 2, fill: "rgba(7,20,32,.6)" }, body);
    el("rect", { x: 15, y: -8, width: 3, height: 4, rx: 1, fill: "#fff8d6" }, body);
    el("rect", { x: 15, y: 4, width: 3, height: 4, rx: 1, fill: "#fff8d6" }, body);
    if (c.state === "lost") {
      body.setAttribute("opacity", ".55");
      txt("Lot full, drove away", { x: 0, y: -18, fill: "#ff8a8a", "font-size": 13, "font-weight": 600 }, g);
    }
    g.b = body; return g;
  }
  function flyerNode() {
    const g = el("g", {}, flyG);
    el("rect", { x: -10, y: -12, width: 20, height: 24, rx: 2.5, fill: "#fff", filter: "url(#tw-glow)" }, g);
    el("rect", { x: -6, y: -7, width: 12, height: 2, fill: "#c9c9d1" }, g);
    el("rect", { x: -6, y: -2, width: 12, height: 2, fill: "#c9c9d1" }, g);
    el("rect", { x: -6, y: 4, width: 7, height: 2.5, fill: "#C8834B" }, g);
    return g;
  }

  const $ = s => root.querySelector(s);
  const perDay = arr => Math.round(arr.length * DAY / Math.min(WINDOW, Math.max(t, 1)));

  function render() {
    cars.forEach(c => { if (!c.node) c.node = carNode(c); place(c.node, c.x, c.y, c.h); });
    people.forEach(p => { if (!p.node) p.node = person(p.shirt, p.skin, peopleG); place(p.node, p.x, p.y, p.h); });
    flyers = flyers.filter(f => {
      const k = (rt - f.start) / 1.2;
      if (k >= 1) { if (f.node) f.node.remove(); f.done(); return false; }
      if (!f.node) f.node = flyerNode();
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const x = f.x0 + (CARD[0] - f.x0) * e, y = f.y0 + (CARD[1] - f.y0) * e - 90 * Math.sin(Math.PI * k);
      f.node.setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${(1 + 0.5 * Math.sin(Math.PI * k)).toFixed(2)})`);
      return true;
    });
    let stuck = 0;
    bays.forEach(b => {
      if (!b.active) return;
      const c = b.car, here = c && !c.path.length;
      let s = "Free", color = "rgba(255,255,255,.5)", p = 0, ring = 0, busy = false;
      if (here && (c.state === "work1" || c.state === "work2")) { s = "Working"; color = "#b8c7ff"; p = (t - c.t0) / (c.until - c.t0); busy = true; }
      else if (here && c.state === "parts") { s = "Waiting for parts"; color = "#E2A56F"; p = (t - c.t0) / (c.until - c.t0); ring = 0.55 + 0.45 * Math.sin(t / 3); stuck++; }
      else if (here && c.state === "readyBay") { s = "Done"; color = "#34c759"; p = 1; }
      else if (c) { s = "Car coming"; }
      b.status.textContent = s; b.status.setAttribute("fill", color);
      b.bar.setAttribute("width", (80 * Math.min(1, p)).toFixed(1));
      b.bar.setAttribute("fill", s === "Waiting for parts" ? "#E2A56F" : "#2251FF");
      b.ring.setAttribute("opacity", ring.toFixed(2));
      if (busy) place(b.mech, b.cx + 40 + Math.sin(t * 1.7) * 3, 120 + Math.cos(t * 2.3) * 16, 180);
      else place(b.mech, b.cx + 44, 150, 180);
      b.mech.setAttribute("opacity", busy ? 1 : 0.6);
    });
    washStatus.textContent = wash && !wash.path.length ? (wash.state === "wash" ? "Washing" : "Done") : "Free";
    const used = lot.filter(Boolean).length;
    lotLabel.textContent = `Waiting lot · ${used} of ${lot.length}`;
    lotLabel.setAttribute("fill", used === lot.length ? "#ff8a8a" : "rgba(255,255,255,.75)");

    const fixed = perDay(delivered), away = perDay(lost);
    $("#kpi-out").innerHTML = `${fixed}<small>cars/day</small>`;
    $("#kpi-queue").innerHTML = `${away}<small>customers/day</small>`;
    $("#kpi-bottleneck").innerHTML = `${stuck}<small>of ${sc.bays} bays</small>`;
    const d = $("#kpi-out-d"), dl = $("#kpi-lost-d");
    if (baseline && scenario !== "today") {
      const diff = fixed - baseline.fixed;
      d.textContent = `${diff >= 0 ? "+" : ""}${diff} vs. today`; d.className = "d " + (diff > 0 ? "up" : diff < 0 ? "down" : "");
      dl.textContent = `vs. ${baseline.away} today`; dl.className = "d " + (away < baseline.away ? "up" : "");
    } else { d.textContent = "in a 10-hour day"; d.className = "d"; dl.textContent = "found the lot full"; dl.className = "d"; }
  }

  root.querySelectorAll("[data-scenario]").forEach(b => b.addEventListener("click", () => { reset(b.dataset.scenario); render(); }));

  reset("today");
  baseline = { fixed: perDay(delivered), away: perDay(lost) };
  render();
  if (reduce) return; // static picture for people who prefer less motion

  let visible = false, last = 0;
  new IntersectionObserver(es => { const was = visible; visible = es[0].isIntersecting; if (visible && !was) { last = 0; requestAnimationFrame(tick); } }, { threshold: 0.05 }).observe(root);
  function tick(now) {
    if (!visible) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60; last = now;
    step(dt); render();
    requestAnimationFrame(tick);
  }
})();
