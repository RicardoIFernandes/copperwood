/* Copperwood digital twins: a small shared engine plus five businesses
   (pizzeria, law firm, back office, lawn care, home builder). Each one has a
   "today" picture, an expensive fix and a smart fix, with live numbers.
   The numbers are illustrative: a real twin runs on the client's own data. */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const FF = "-apple-system,BlinkMacSystemFont,Inter,Helvetica,Arial,sans-serif";
  const SKIN = ["#f1d1b5", "#d9a77f", "#a8714d", "#6b4630"];
  const SHIRTS = ["#e9edf5", "#7ea0ff", "#c9ced8", "#E2A56F", "#8fa3c4", "#b8c7ff", "#d98f7a"];
  const BLUE = "#2251FF", COPPER = "#E2A56F", GREEN = "#34c759", RED = "#ff8a8a";
  const DEFS = {};
  const mulberry = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let x = Math.imul(s ^ s >>> 15, 1 | s); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };

  // ---------- drawing + motion toolkit, one per twin ----------
  function toolkit(svg, id) {
    const k = { BLUE, COPPER, GREEN, RED, SKIN, SHIRTS };
    const el = k.el = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); for (const a in attrs) n.setAttribute(a, attrs[a]); (parent || svg).appendChild(n); return n; };
    const txt = k.txt = (s, attrs, parent) => { const n = el("text", Object.assign({ "font-family": FF, "text-anchor": "middle" }, attrs), parent); n.textContent = s; return n; };
    k.line = (x1, y1, x2, y2, attrs, parent) => el("line", Object.assign({ x1, y1, x2, y2 }, attrs), parent);
    k.rect = (x, y, width, height, attrs, parent) => el("rect", Object.assign({ x, y, width, height }, attrs), parent);
    k.g = parent => el("g", {}, parent);
    k.person = (shirt, skin, parent) => {
      const g = el("g", {}, parent), b = el("g", {}, g);
      el("ellipse", { cx: 0, cy: 0, rx: 5.5, ry: 9, fill: shirt, stroke: "rgba(0,0,0,.4)", "stroke-width": 1 }, b);
      el("circle", { cx: 1, cy: 0, r: 4.6, fill: skin }, b);
      g.b = b; return g;
    };
    k.place = (g, x, y, h) => { g.setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)})`); if (g.b && h != null) g.b.setAttribute("transform", `rotate(${Math.round(h)})`); };
    k.show = (n, on) => { n.style.display = on ? "" : "none"; };

    const defs = el("defs", {});
    const f = el("filter", { id: "tg-" + id, x: "-50%", y: "-50%", width: "200%", height: "200%" }, defs);
    el("feGaussianBlur", { stdDeviation: 5, result: "b" }, f);
    const mg = el("feMerge", {}, f); el("feMergeNode", { in: "b" }, mg); el("feMergeNode", { in: "SourceGraphic" }, mg);
    k.glow = `url(#tg-${id})`;

    k.travel = (o, dist) => {
      while (dist > 0 && o.path.length) {
        const [tx, ty] = o.path[0], dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);
        if (d > 0.5) o.h = Math.atan2(dy, dx) * 180 / Math.PI;
        if (d <= dist) { o.x = tx; o.y = ty; o.path.shift(); dist -= d; }
        else { o.x += dx / d * dist; o.y += dy / d * dist; dist = 0; }
      }
      return !o.path.length;
    };

    // a dark room with a title
    k.room = (x, y, w, h, title, parent) => {
      const g = el("g", {}, parent);
      k.rect(x, y, w, h, { rx: 12, fill: "rgba(10,34,56,.75)", stroke: "rgba(120,160,255,.35)", "stroke-width": 1.2 }, g);
      if (title) g.title = txt(title, { x: x + w / 2, y: y + 22, fill: "#fff", "font-size": 15, "font-weight": 600 }, g);
      return g;
    };
    // dashed placeholder for "you could add this"
    k.ghost = (x, y, w, h, l1, l2, parent) => {
      const g = el("g", {}, parent);
      k.rect(x, y, w, h, { rx: 12, fill: "none", stroke: "rgba(255,255,255,.2)", "stroke-width": 1.5, "stroke-dasharray": "6 6" }, g);
      txt(l1, { x: x + w / 2, y: y + h / 2 - 4, fill: "rgba(255,255,255,.35)", "font-size": 13 }, g);
      if (l2) txt(l2, { x: x + w / 2, y: y + h / 2 + 14, fill: "rgba(255,255,255,.35)", "font-size": 13 }, g);
      return g;
    };
    // the white "live record" card, same look as the auto shop's work order
    k.card = (x, y, parent) => {
      const g = el("g", {}, parent);
      k.rect(x, y, 146, 58, { rx: 7, fill: "#fbfaf7" }, g);
      const title = txt("", { x: x + 9, y: y + 17, "text-anchor": "start", fill: "#1d1d1f", "font-size": 11.5, "font-weight": 700 }, g);
      const sub = txt("", { x: x + 9, y: y + 33, "text-anchor": "start", fill: "#6e6e73", "font-size": 11 }, g);
      const amt = txt("", { x: x + 137, y: y + 33, "text-anchor": "end", fill: "#1d1d1f", "font-size": 12, "font-weight": 700 }, g);
      const pill = k.rect(x + 9, y + 40, 62, 13, { rx: 6.5, fill: BLUE }, g);
      const pillT = txt("", { x: x + 40, y: y + 50, fill: "#fff", "font-size": 8.5, "font-weight": 700, "letter-spacing": ".06em" }, g);
      return { g, set(t, s, a, p, color) {
        title.textContent = t; sub.textContent = s; amt.textContent = a || ""; pillT.textContent = p; pill.setAttribute("fill", color);
        const w = Math.max(44, p.length * 6.1 + 14); pill.setAttribute("width", w); pillT.setAttribute("x", x + 9 + w / 2);
      } };
    };
    k.bar = (cx, y, w, parent) => {
      k.rect(cx - w / 2, y, w, 5, { rx: 2.5, fill: "rgba(255,255,255,.12)" }, parent);
      const b = k.rect(cx - w / 2, y, 0, 5, { rx: 2.5, fill: BLUE }, parent);
      return { set(p, color) { b.setAttribute("width", (w * Math.max(0, Math.min(1, p))).toFixed(1)); b.setAttribute("fill", color || BLUE); } };
    };
    k.street = () => {
      k.rect(0, 444, 1000, 20, { fill: "#122030" });
      k.rect(0, 464, 1000, 56, { fill: "#0b131c" });
      k.line(0, 508, 1000, 508, { stroke: "rgba(255,255,255,.18)", "stroke-width": 2, "stroke-dasharray": "18 14" });
    };
    k.carNode = (color, parent) => {
      const g = el("g", {}, parent), b = el("g", {}, g);
      k.rect(-18, -10, 36, 20, { rx: 6, fill: color }, b);
      k.rect(4, -8, 7, 16, { rx: 2, fill: "rgba(7,20,32,.8)" }, b);
      k.rect(-13, -8, 5, 16, { rx: 2, fill: "rgba(7,20,32,.6)" }, b);
      k.rect(15, -8, 3, 4, { rx: 1, fill: "#fff8d6" }, b);
      k.rect(15, 4, 3, 4, { rx: 1, fill: "#fff8d6" }, b);
      g.b = b; return g;
    };
    k.paper = (parent, color) => {
      const g = el("g", {}, parent);
      k.rect(-9, -11, 18, 22, { rx: 2, fill: color || "#fff" }, g);
      k.rect(-5, -6, 10, 2, { fill: "#c9c9d1" }, g);
      k.rect(-5, -1, 10, 2, { fill: "#c9c9d1" }, g);
      k.rect(-5, 4, 6, 2.5, { fill: "#C8834B" }, g);
      return g;
    };

    // things that fly across the screen (papers, boxes) and floating tags
    const flyG = el("g", {});
    const flyers = [];
    k.top = () => svg.appendChild(flyG);
    k.fly = (x0, y0, x1, y1, draw, done, dur) => {
      if (k.warming) { if (done) done(); return; }
      const node = draw(flyG); node.style.display = "none";
      flyers.push({ x0, y0, x1, y1, node, done, start: k.rt, dur: dur || 0.9, arc: Math.min(90, Math.hypot(x1 - x0, y1 - y0) * 0.25) });
    };
    k.tag = (x, y, s, color) => {
      if (k.warming) return;
      const node = txt(s, { x, y, fill: color || RED, "font-size": 13, "font-weight": 600 }, flyG);
      flyers.push({ x0: x, y0: y, x1: x, y1: y - 34, node, start: k.rt, dur: 2.2, arc: 0, fade: true });
    };
    k.renderFlyers = () => {
      for (let i = flyers.length - 1; i >= 0; i--) {
        const f = flyers[i], p = (k.rt - f.start) / f.dur;
        if (p >= 1) { f.node.remove(); flyers.splice(i, 1); if (f.done) f.done(); continue; }
        const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        const x = f.x0 + (f.x1 - f.x0) * e, y = f.y0 + (f.y1 - f.y0) * e - f.arc * Math.sin(Math.PI * p);
        f.node.style.display = "";
        f.node.setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)})`);
        if (f.fade) { f.node.setAttribute("x", 0); f.node.setAttribute("y", 0); f.node.setAttribute("opacity", (1 - p * p).toFixed(2)); }
      }
    };
    k.clearFlyers = () => { flyers.forEach(f => f.node.remove()); flyers.length = 0; };

    // rolling counters: events inside a moving time window
    k.meter = win => {
      let a = [];
      return {
        add(t, v) { a.push([t, v == null ? 1 : v]); },
        sum(t) { a = a.filter(x => t - x[0] < win); return a.reduce((s, x) => s + x[1], 0); },
        count(t) { a = a.filter(x => t - x[0] < win); return a.length; },
        mean(t) { const n = this.count(t); return n ? this.sum(t) / n : 0; },
        rate(t, per) { return this.sum(t) * per / Math.min(win, Math.max(t, 1)); },
      };
    };
    k.feed = txt("", { x: 990, y: -16, fill: "rgba(255,255,255,.6)", "font-size": 14, "text-anchor": "end", class: "tw-feed" });
    return k;
  }

  // ---------- mounting: markup, scenarios, KPIs, animation loop ----------
  function mount(root) {
    const def = DEFS[root.dataset.twin];
    if (!def || root.dataset.ready) return;
    root.dataset.ready = "1";
    const esc = s => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
    root.innerHTML =
      `<div class="twin"><div class="twin-stage"><span class="twin-live"><i></i><span>Live simulation<span class="twin-scale"> · ${def.scale}</span></span></span>` +
      `<svg viewBox="0 -44 1000 564" role="img" aria-label="${esc(def.label)}"></svg></div><div class="twin-side">` +
      def.kpis.map((q, i) => `<div class="kpi${q.hot ? " hot" : ""}${q.wide ? " wide" : ""}"><div class="k">${q.label}</div><div class="v" data-v="${i}">0</div><div class="d" data-d="${i}">${q.sub}</div></div>`).join("") +
      `</div></div><div class="twin-ctrl">` +
      def.scenarios.map(([key, label]) => `<button type="button" data-sc="${key}" aria-pressed="false">${label}</button>`).join("") +
      `</div><p class="twin-note" aria-live="polite"></p>`;
    const svg = root.querySelector("svg");
    const k = toolkit(svg, root.dataset.twin);
    let rng = mulberry(20261210);
    k.rnd = () => rng();
    k.range = (a, b) => a + (b - a) * rng();
    k.pick = arr => arr[Math.floor(rng() * arr.length)];
    k.exp = mean => -Math.log(1 - rng()) * mean;
    k.rt = 0;
    const sim = def.build(k);
    k.log = msg => { k.feed.textContent = `${sim.clock()}  ·  ${msg}`; };
    k.top();
    const scen = Object.fromEntries(def.scenarios.map(([key, , cfg]) => [key, cfg]));
    const first = def.scenarios[0][0];
    let current = first, baseline = null;
    const vEl = [...root.querySelectorAll("[data-v]")], dEl = [...root.querySelectorAll("[data-d]")];
    const fmt = x => Number.isInteger(x) ? String(x) : x.toFixed(1);

    function reset(key) {
      current = key; rng = mulberry(20261210);
      k.clearFlyers(); k.rt = 0;
      sim.reset(scen[key]);
      root.querySelector(".twin-note").textContent = scen[key].note;
      root.querySelectorAll("[data-sc]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.sc === key)));
      k.warming = true;
      for (let i = 0, n = def.warm * 15; i < n; i++) step(1 / 15);
      k.warming = false;
    }
    function step(dt) { k.rt += dt; sim.step(dt); }
    function render() {
      sim.render(); k.renderFlyers();
      const vals = sim.kpis();
      vals.forEach((v, i) => {
        const q = def.kpis[i], unit = typeof q.unit === "function" ? q.unit() : q.unit;
        vEl[i].innerHTML = `${fmt(v)}<small>${unit}</small>`;
        const d = dEl[i];
        if (baseline && current !== first) {
          const b = baseline[i], better = q.better === "up" ? v > b : v < b, worse = q.better === "up" ? v < b : v > b;
          d.textContent = q.better === "up" ? `${v - b >= 0 ? "+" : ""}${fmt(Math.round((v - b) * 10) / 10)} vs. today` : `vs. ${fmt(b)} today`;
          d.className = "d " + (better ? "up" : worse ? "down" : "");
        } else { d.textContent = q.sub; d.className = "d"; }
      });
    }
    root.querySelectorAll("[data-sc]").forEach(b => b.addEventListener("click", () => { reset(b.dataset.sc); render(); }));
    reset(first);
    baseline = sim.kpis();
    render();
    root._twin = { reset, step, render, kpis: () => sim.kpis(), scenarios: def.scenarios.map(s => s[0]) };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let visible = false, last = 0;
    new IntersectionObserver(es => { const was = visible; visible = es[0].isIntersecting; if (visible && !was) { last = 0; requestAnimationFrame(tick); } }, { threshold: 0.05 }).observe(root);
    function tick(now) {
      if (!visible) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60; last = now;
      step(dt); render();
      requestAnimationFrame(tick);
    }
  }

  const define = (id, def) => { DEFS[id] = def; };

  /* =====================================================================
     1. PIZZERIA: the phone is the bottleneck on a Friday night.
     ===================================================================== */
  define("pizza", {
    scale: "1 second = 1.5 minutes",
    label: "Animated pizzeria kitchen seen from above: phone and online orders come in, cooks make the pizzas, the oven bakes them, they are boxed and the delivery cars drive them out. When both cooks are busy, the phone rings out and the order is lost.",
    warm: 260,
    scenarios: [
      ["today", "Friday night", { staff: 2, online: 0, note: "Friday night: two cooks make the pizzas and answer the phone. When both have their hands in the dough, the phone rings out." }],
      ["hire", "Hire a 3rd cook", { staff: 3, online: 0, note: "A third cook catches more calls, but it is another wage every night, busy or not." }],
      ["online", "Take orders online", { staff: 2, online: 0.75, note: "Most orders arrive online, straight on the make line. Same two cooks, almost no missed calls, more pizzas out the door." }],
    ],
    kpis: [
      { label: "Pizzas delivered", unit: "per night", sub: "5 to 10 p.m.", better: "up" },
      { label: "Calls missed", unit: "orders lost", sub: "phone rang out", better: "down", hot: true },
      { label: "Wait for the customer", unit: "minutes", sub: "from order to doorstep", better: "down", wide: true },
    ],
    build(k) {
      const SIM = 1.5, WALK = 300, NIGHT = 300, DRIVE = 260, LANE = 488, Y = 212;
      const PHONE = [176, 196], ANSWER = [[222, Y], [222, Y - 30], [222, Y + 30]];
      const MAKE = [330, 425, 520], OVEN0 = 672, OVEN1 = 920, OVENY = 135, BAKE = 8;
      const CARX = [700, 790, 880], CARY = 392, SHELF = [662, 250];
      const { el, txt, rect, line, person, place } = k;

      k.street();
      rect(40, 30, 920, 410, { fill: "rgba(120,160,255,.035)" });
      const wall = { stroke: "rgba(255,255,255,.28)", "stroke-width": 4, "stroke-linecap": "round" };
      [[40, 30, 960, 30], [40, 30, 40, 440], [960, 30, 960, 440], [40, 440, 640, 440]].forEach(([a, b, c, d]) => line(a, b, c, d, wall));
      // phone + order desk
      k.room(50, 40, 180, 215, "Phone & orders");
      const card = k.card(67, 70);
      card.set("Order #—", "Waiting for calls", "", "OPEN", BLUE);
      const ringG = k.g();
      [16, 26].forEach(r => el("circle", { cx: PHONE[0], cy: PHONE[1], r, fill: "none", stroke: COPPER, "stroke-width": 2 }, ringG));
      rect(PHONE[0] - 13, PHONE[1] - 8, 26, 16, { rx: 4, fill: "#d8dbe2" });
      rect(PHONE[0] - 16, PHONE[1] - 14, 32, 8, { rx: 4, fill: "#5b6b85" });
      const ringT = txt("", { x: 140, y: 245, fill: "rgba(255,255,255,.55)", "font-size": 12.5 });
      // online orders tablet
      const onlineG = k.room(50, 278, 180, 92, "Online orders");
      const onlineT = txt("", { x: 140, y: 343, fill: "#b8c7ff", "font-size": 13 }, onlineG);
      const onlineGhost = k.ghost(50, 278, 180, 92, "Online ordering", "not set up");
      // make line + ticket rail
      txt("Make line", { x: 290, y: 52, fill: "#fff", "font-size": 15, "font-weight": 600, "text-anchor": "start" });
      line(375, 47, 625, 47, { stroke: "rgba(255,255,255,.35)", "stroke-width": 2 });
      const ticketG = k.g();
      const ticketMore = txt("", { x: 612, y: 86, fill: "rgba(255,255,255,.6)", "font-size": 12, "text-anchor": "end" });
      rect(280, 100, 345, 84, { rx: 10, fill: "rgba(200,210,225,.10)", stroke: "rgba(200,210,225,.35)", "stroke-width": 1.2 });
      [300, 340, 380, 560, 600].forEach((x, i) => el("circle", { cx: x, cy: 112, r: 6, fill: ["#c8452c", "#f0e2b6", "#5d8a3a", "#c8452c", "#8a5a3c"][i], opacity: .7 }));
      // oven
      rect(650, 60, 290, 130, { rx: 12, fill: "#24120d", stroke: "rgba(226,165,111,.45)", "stroke-width": 1.5 });
      const ovenGlow = rect(662, 108, 266, 54, { rx: 8, fill: "#b4471d", opacity: .25 });
      line(OVEN0, OVENY, OVEN1, OVENY, { stroke: "rgba(255,255,255,.15)", "stroke-width": 30 });
      txt("Oven", { x: 795, y: 86, fill: "#fff", "font-size": 15, "font-weight": 600 });
      // shelf + boxing
      rect(650, 232, 290, 62, { rx: 10, fill: "rgba(200,210,225,.08)", stroke: "rgba(200,210,225,.3)", "stroke-width": 1.2 });
      txt("Ready shelf", { x: 700, y: 310, fill: "rgba(255,255,255,.55)", "font-size": 12.5 });
      txt("Drivers box it", { x: 875, y: 310, fill: "rgba(255,255,255,.55)", "font-size": 12.5 });
      [845, 905].forEach((x, i) => place(person("#c8452c", SKIN[i + 2]), x, 222, 90));
      // dining room, for life
      txt("Dining room", { x: 440, y: 425, fill: "rgba(255,255,255,.35)", "font-size": 13 });
      [[330, 300], [450, 300], [570, 300], [390, 370], [510, 370]].forEach(([x, y], i) => {
        el("circle", { cx: x, cy: y, r: 18, fill: "rgba(255,255,255,.08)", stroke: "rgba(255,255,255,.2)" });
        if (i % 2 === 0) { place(person(SHIRTS[i], SKIN[i % 4]), x - 26, y, 0); place(person(SHIRTS[i + 1], SKIN[(i + 1) % 4]), x + 26, y, 180); }
      });
      // delivery spots
      for (let i = 0; i <= CARX.length; i++) line(655 + 90 * i, 360, 655 + 90 * i, 424, { stroke: "rgba(255,255,255,.22)", "stroke-width": 2 });
      txt("Delivery", { x: 600, y: 396, fill: "rgba(255,255,255,.55)", "font-size": 13, "text-anchor": "end" });
      const foodG = k.g(), carsG = k.g(), staffG = k.g();

      let t, staff, calls, orders, tickets, pizzas, shelf, cars, nextOrder, no, sc, onlineCount;
      const delivered = k.meter(NIGHT), missed = k.meter(NIGHT), waits = k.meter(NIGHT);

      function pizzaNode() {
        const g = k.g(foodG);
        el("circle", { r: 15, fill: "#f3dcae" }, g);
        g.sauce = el("circle", { r: 12, fill: "#c8452c", opacity: 0 }, g);
        g.top = k.g(g);
        [[-5, -4], [5, -3], [0, 6], [-6, 5], [6, 5]].forEach(([x, y]) => el("circle", { cx: x, cy: y, r: 2.6, fill: "#8f2a1c" }, g.top));
        g.top.style.display = "none";
        return g;
      }
      function boxNode(parent) {
        const g = k.g(parent);
        rect(-12, -12, 24, 24, { rx: 2, fill: "#d9b48a", stroke: "#a77d52" }, g);
        line(-12, 0, 12, 0, { stroke: "#a77d52" }, g);
        return g;
      }

      function newOrder(kind) {
        const o = { no: no++, n: k.pick([1, 1, 2, 2, 2, 3]), t0: t, made: 0, baked: 0, state: "ticket", kind };
        o.toMake = o.n; orders.push(o); tickets.push(o);
        card.set(`Order #${o.no}`, `${o.n} pizza${o.n > 1 ? "s" : ""}`, "", kind === "online" ? "ONLINE" : "PHONE", kind === "online" ? "#1f9d55" : BLUE);
        k.log(`Order #${o.no} · ${o.n} pizza${o.n > 1 ? "s" : ""} · by ${kind}`);
        return o;
      }

      function arrival() {
        if (k.rnd() < sc.online) {
          onlineCount++;
          k.fly(140, 320, 400, 70, p => k.paper(p), () => newOrder("online"), 0.8);
        } else calls.push({ t0: t, by: null });
        nextOrder = t + Math.max(0.6, k.exp(3.9));
      }

      const go = (s, x, y, then) => { s.path = [[s.x, Y], [x, Y], [x, y]]; s.then = then; };
      const busy = (s, minutes, what, then) => { s.what = what; s.t0 = t; s.until = t + minutes; s.done = then; };

      function decide(s) {
        // when the rail is full of tickets, nobody leaves the dough: the phone rings out
        const backlog = tickets.reduce((n, o) => n + o.toMake, 0);
        const call = backlog < 6 && calls.find(c => !c.by);
        if (call) {
          call.by = s;
          const spot = ANSWER[s.i];
          return go(s, spot[0], spot[1], () => { s.h = 180; busy(s, 3, "phone", () => { calls.splice(calls.indexOf(call), 1); newOrder("phone"); }); });
        }
        const tk = tickets[0];
        if (tk && !pizzas.some(p => p.slot === s.i && p.stage !== "oven" && p.stage !== "done")) {
          tk.toMake--; if (!tk.toMake) tickets.shift();
          const p = { order: tk, stage: "make", slot: s.i, x: MAKE[s.i], y: 148 };
          (tk.pz = tk.pz || []).push(p); pizzas.push(p);
          return go(s, MAKE[s.i], Y - 14, () => { s.h = -90; busy(s, k.range(2.4, 3.4), "make", () => { p.stage = "wait"; p.ready = t; }); });
        }
        if (s.x !== MAKE[s.i] || s.y !== Y) go(s, MAKE[s.i], Y, () => { s.h = -90; });
      }

      function reset(cfg) {
        sc = cfg; t = 0; no = 214; onlineCount = 0;
        [staff, pizzas, cars].forEach(list => list && list.forEach(o => o.node && o.node.remove()));
        ticketG.innerHTML = "";
        staff = [0, 1, 2].slice(0, sc.staff).map(i => ({ i, x: MAKE[i], y: Y, h: -90, path: [], node: null, until: null }));
        calls = []; orders = []; tickets = []; pizzas = []; shelf = [];
        cars = CARX.map(x => ({ x, y: CARY, h: 90, home: x, path: [], state: "home", node: null }));
        nextOrder = 0;
        [delivered, missed, waits].forEach(m => m.sum(1e9));
        k.show(onlineG, sc.online > 0); k.show(onlineGhost, !sc.online);
        card.set("Order #—", "Waiting for calls", "", "OPEN", BLUE);
      }

      function step(dt) {
        t += dt * SIM;
        if (t >= nextOrder) arrival();
        // calls nobody picked up ring out
        for (let i = calls.length - 1; i >= 0; i--) {
          const c = calls[i];
          if (!c.by && t - c.t0 > 2.5) {
            calls.splice(i, 1); missed.add(t);
            card.set("Missed call", "Rang out, no answer", "", "LOST", "#d14343");
            k.log("Phone rang out · order lost"); k.tag(PHONE[0], PHONE[1] - 34, "Missed call");
          }
        }
        for (const s of staff) {
          if (s.path.length) { if (k.travel(s, WALK * dt) && s.then) { const f = s.then; s.then = null; f(); } }
          else if (s.until != null) { if (t >= s.until) { s.until = null; s.what = null; const f = s.done; s.done = null; f(); } }
          else decide(s);
        }
        // oven: a conveyor, one pizza in every 1.2 minutes
        const inOven = pizzas.filter(p => p.stage === "oven");
        const lastIn = inOven.reduce((m, p) => Math.max(m, p.t0), -9);
        const waiting = pizzas.filter(p => p.stage === "wait").sort((a, z) => a.ready - z.ready)[0];
        if (waiting && t - lastIn > 1.2 && inOven.length < 7) { waiting.stage = "oven"; waiting.t0 = t; }
        for (const p of inOven) if (t - p.t0 >= BAKE) {
          p.stage = "done"; const o = p.order; o.baked++;
          if (o.baked === o.n) { o.state = "boxing"; o.boxAt = t + 1 + 0.3 * o.n; }
        }
        // the drivers box the pizzas, then load the cars
        for (const o of orders) if (o.state === "boxing" && t >= o.boxAt) { o.state = "shelf"; o.pz.forEach(p => { p.gone = true; }); shelf.push(o); }
        // delivery cars take boxed orders from the shelf
        for (const c of cars) {
          if (c.state === "home" && shelf.length) {
            const load = shelf.splice(0, 3), o = load[0]; c.state = "loading";
            k.fly(SHELF[0], SHELF[1], c.x, c.y, p => boxNode(p), () => {
              c.state = "out"; c.trip = k.range(12, 20); c.back = t + c.trip;
              load.forEach((o, j) => { delivered.add(t, o.n); waits.add(t, t + c.trip * (0.3 + 0.25 * j) - o.t0); });
              card.set(`Order #${o.no}`, "Out for delivery", "", "ON THE WAY", "#C8834B");
              k.log(`Order${load.length > 1 ? "s" : ""} #${load.map(x => x.no).join(" + #")} out for delivery`);
              c.path = [[c.x, LANE], [1060, LANE]];
            }, 0.6);
          }
          if (c.path.length) { if (k.travel(c, DRIVE * dt) && c.state === "in") { c.state = "home"; c.h = 90; } }
          else if (c.state === "out" && t >= c.back) { c.state = "in"; c.x = 1060; c.y = LANE + 16; c.path = [[c.home, LANE + 16], [c.home, CARY]]; }
        }
        pizzas = pizzas.filter(p => { if (p.gone && p.node) p.node.remove(); return !p.gone; });
        orders = orders.filter(o => o.state !== "shelf");
      }

      function render() {
        staff.forEach(s => {
          if (!s.node) s.node = person(COPPER, SKIN[s.i + 1], staffG);
          const bob = s.until != null && s.what === "make" ? Math.sin(t * 9) * 2 : 0;
          place(s.node, s.x + bob, s.y, s.h);
        });
        const doneSlots = {};
        pizzas.forEach(p => {
          if (!p.node) p.node = pizzaNode();
          let x = p.x, y = p.y, sauce = 0, top = false, glow = 0;
          if (p.stage === "make") { const tk = staff.find(s => s.i === p.slot); sauce = tk && tk.what === "make" ? (t - tk.t0) / (tk.until - tk.t0) : 0; top = sauce > 0.6; }
          else if (p.stage === "wait") { sauce = 1; top = true; }
          else if (p.stage === "oven") { sauce = 1; top = true; x = OVEN0 + (OVEN1 - OVEN0) * Math.min(1, (t - p.t0) / BAKE); y = OVENY; glow = 1; }
          else { sauce = 1; top = true; const k2 = doneSlots[p.order.no] = (doneSlots[p.order.no] || 0) + 1; x = 875 + (k2 - 2) * 10; y = 262 - k2 * 4; }
          p.node.sauce.setAttribute("opacity", Math.min(1, sauce).toFixed(2));
          p.node.top.style.display = top ? "" : "none";
          p.node.setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)})${p.stage === "done" ? " scale(.8)" : ""}`);
        });
        ovenGlow.setAttribute("opacity", (0.25 + 0.1 * Math.sin(t * 2)).toFixed(2));
        // shelf boxes
        if (!render.shelf) render.shelf = [];
        render.shelf.forEach(n => n.remove()); render.shelf = [];
        shelf.slice(0, 8).forEach((o, i) => { const b = boxNode(foodG); b.setAttribute("transform", `translate(${672 + (i % 4) * 28},${250 + Math.floor(i / 4) * 26})`); render.shelf.push(b); });
        // tickets on the rail
        const open = tickets.length;
        ticketG.innerHTML = "";
        tickets.slice(0, 8).forEach((o, i) => {
          const x = 390 + i * 27;
          rect(x, 52, 21, 30, { rx: 2, fill: o.kind === "online" ? "#e7f6ec" : "#fff" }, ticketG);
          rect(x + 4, 60, 13, 2, { fill: "#c9c9d1" }, ticketG); rect(x + 4, 66, 9, 2, { fill: "#c9c9d1" }, ticketG);
        });
        ticketMore.textContent = open > 8 ? `+${open - 8}` : "";
        const ringing = calls.filter(c => !c.by).length;
        ringG.setAttribute("opacity", ringing ? (0.4 + 0.6 * Math.abs(Math.sin(k.rt * 9))).toFixed(2) : 0);
        ringT.textContent = ringing ? `${ringing} call${ringing > 1 ? "s" : ""} ringing` : calls.length ? "On the phone" : "Phone quiet";
        ringT.setAttribute("fill", ringing ? COPPER : "rgba(255,255,255,.55)");
        onlineT.textContent = `${onlineCount} orders tonight`;
        cars.forEach(c => {
          if (!c.node) c.node = k.carNode("#c8452c", carsG);
          place(c.node, c.x, c.y, c.h);
          c.node.style.display = c.state === "out" && !c.path.length ? "none" : "";
        });
      }

      return {
        reset, step, render,
        clock() { const m = 17 * 60 + Math.floor(t % NIGHT), h = Math.floor(m / 60) - 12; return `Night ${Math.floor(t / NIGHT) + 1} · ${h}:${String(m % 60).padStart(2, "0")} p.m.`; },
        kpis: () => [Math.round(delivered.rate(t, NIGHT)), Math.round(missed.rate(t, NIGHT)), Math.round(waits.mean(t))],
      };
    },
  });

  /* =====================================================================
     2. LAW FIRM: leads go cold while lawyers type engagement letters.
     ===================================================================== */
  define("law", {
    scale: "1 second = 20 minutes",
    label: "Animated small law firm seen from above: new leads arrive in the intake inbox, a lawyer meets each prospect in the conference room, signed clients go on the board and the lawyer drafts their paperwork. Leads that wait more than two days hire another firm.",
    warm: 300,
    scenarios: [
      ["today", "Today", { lawyers: 2, screen: false, draft: 180, note: "Today: the lawyers take every intake meeting and type every engagement letter by hand. Leads wait, and after two days they hire another firm." }],
      ["hire", "Hire a 3rd lawyer", { lawyers: 3, screen: false, draft: 180, note: "A third lawyer meets more leads, but it is another full salary, and the paperwork still eats the day." }],
      ["auto", "Automate intake", { lawyers: 2, screen: true, draft: 30, note: "An intake form screens out bad fits and drafts the paperwork from templates. Same two lawyers, more clients, more hours they can bill." }],
    ],
    kpis: [
      { label: "New clients", unit: "per week", sub: "signed and opened", better: "up" },
      { label: "Leads gone cold", unit: "per week", sub: "hired another firm", better: "down", hot: true },
      { label: "Billable hours", unit: "per lawyer, per day", sub: "time you can actually invoice", better: "up", wide: true },
    ],
    build(k) {
      const SIM = 20, WALK = 480, DAY = 540, WEEK = 2700, COLD = 1080, QUOTA = 300, CORR = 262;
      const OFF = [375, 585, 795], DESKY = 120, SEATS = [[360, 330, 382], [480, 330, 382]], DOOR = [150, 470];
      const { el, txt, rect, line, person, place } = k;
      rect(40, 30, 920, 410, { fill: "rgba(120,160,255,.035)" });
      const wall = { stroke: "rgba(255,255,255,.28)", "stroke-width": 4, "stroke-linecap": "round" };
      [[40, 30, 960, 30], [40, 30, 40, 440], [960, 30, 960, 440], [40, 440, 125, 440], [175, 440, 960, 440]].forEach(([a, b, c, d]) => line(a, b, c, d, wall));
      txt("Entrance", { x: 150, y: 462, fill: "rgba(255,255,255,.35)", "font-size": 12 });
      k.room(50, 40, 180, 210, "Intake inbox");
      const card = k.card(67, 70);
      card.set("Lead #—", "No new leads yet", "", "NEW", BLUE);
      const envG = k.g(), envMore = txt("", { x: 140, y: 242, fill: "rgba(255,255,255,.55)", "font-size": 12 });
      const offices = OFF.map((cx, i) => {
        const live = k.room(cx - 95, 40, 190, 190, "Lawyer " + "ABC"[i]);
        rect(cx - 50, DESKY - 22, 100, 34, { rx: 4, fill: "#3b2a20", stroke: "rgba(226,165,111,.35)" }, live);
        rect(cx - 12, DESKY - 18, 24, 15, { rx: 2, fill: "#0e1b2a", stroke: "rgba(255,255,255,.25)" }, live);
        const pile = k.g(live);
        const status = txt("At the desk", { x: cx, y: 198, fill: "rgba(255,255,255,.55)", "font-size": 13 }, live);
        const bar = k.bar(cx, 208, 90, live);
        const ghost = k.ghost(cx - 95, 40, 190, 190, "Room for", "a 3rd lawyer");
        return { cx, live, ghost, pile, status, bar };
      });
      k.room(270, 280, 300, 150, "Conference room");
      el("ellipse", { cx: 420, cy: 356, rx: 110, ry: 22, fill: "#3b2a20", stroke: "rgba(226,165,111,.35)" });
      k.room(600, 280, 350, 150, "Signed, last two weeks");
      const boardG = k.g();
      const peopleG = k.g();

      let t, lawyers, leads, people, sc, no, consults;
      const won = k.meter(2 * WEEK), cold = k.meter(2 * WEEK), billed = k.meter(2 * WEEK);

      function folder(parent) { const g = k.g(parent); rect(-11, -8, 22, 16, { rx: 2, fill: COPPER }, g); rect(-11, -11, 9, 4, { rx: 1, fill: COPPER }, g); return g; }
      function envelope(parent, color) { const g = k.g(parent); rect(-13, -9, 26, 18, { rx: 2, fill: color || "#fff" }, g); el("path", { d: "M-13 -9 L0 2 L13 -9", fill: "none", stroke: "#9aa3b2", "stroke-width": 1.2 }, g); return g; }

      function newLead() {
        const L = { no: no++, t0: t, fit: k.rnd() < 0.65, by: null };
        const who = k.pick(["Car accident", "Divorce", "Will & estate", "Small business", "Landlord dispute", "Workers' comp"]);
        L.what = who;
        k.fly(-20, 150, 140, 190, p => envelope(p), () => {
          if (sc.screen && !L.fit) {
            card.set(`Lead #${L.no}`, who, "", "AUTO-REPLIED", "#6e6e73");
            k.log(`Lead #${L.no} · not a fit · answered by the intake form`);
            return;
          }
          leads.push(L);
          card.set(`Lead #${L.no}`, who, "", "NEW", BLUE);
          k.log(`New lead #${L.no} · ${who}`);
        }, 0.9);
        k.nextLead = t + k.exp(95);
      }

      function walker(shirt, skin, start, path, then) { const p = { x: start[0], y: start[1], h: 0, path, then, shirt, skin, node: null }; people.push(p); return p; }

      function decide(L) {
        const left = DAY - (t % DAY), owed = QUOTA - L.billedToday;
        if (owed > 0 && owed >= left - 30) return work(L, Math.min(60, left), "Client work");
        if (L.drafts > 0) { L.drafts--; return task(L, sc.draft, "Drafting paperwork", () => {}); }
        const seat = SEATS.findIndex(s => !s.used);
        const lead = leads.find(x => !x.by);
        if (lead && seat >= 0) {
          lead.by = L; SEATS[seat].used = true; L.what = "Walking to a meeting"; L.until = Infinity;
          const [sx, cy, ly] = SEATS[seat];
          const client = walker(k.pick(SHIRTS), k.pick(SKIN), DOOR, [[150, CORR], [sx, CORR], [sx, cy]], null);
          L.walk = { path: [[L.cx, CORR], [sx, CORR], [sx, ly]] };
          L.walk.then = () => {
            leads.splice(leads.indexOf(lead), 1);
            card.set(`Lead #${lead.no}`, lead.what, "", "MEETING", "#C8834B");
            task(L, 50, "Intake meeting", () => {
              SEATS[seat].used = false;
              client.path = [[sx, CORR], [150, CORR], DOOR.slice()]; client.then = () => { client.gone = true; };
              if (lead.fit && k.rnd() < 0.9) {
                L.drafts++; won.add(t);
                card.set(`Client #${lead.no}`, lead.what, "", "SIGNED ✓", "#1f9d55");
                k.log(`Lead #${lead.no} signed · ${lead.what}`);
              } else { card.set(`Lead #${lead.no}`, lead.what, "", "NOT A FIT", "#6e6e73"); k.log(`Lead #${lead.no} · not a fit`); }
              L.back = true;
            });
          };
          return;
        }
        work(L, Math.min(60, left), "Client work");
      }
      function task(L, minutes, what, then) { L.what = what; L.t0 = t; L.until = t + minutes; L.then = then; }
      function work(L, minutes, what) { task(L, minutes, what, () => { L.billedToday += minutes; billed.add(t, minutes); }); }

      function reset(cfg) {
        sc = cfg; t = 0; no = 301; consults = 0;
        [lawyers, people].forEach(list => list && list.forEach(o => o.node && o.node.remove()));
        offices.forEach((o, i) => { k.show(o.live, i < sc.lawyers); k.show(o.ghost, i >= sc.lawyers); });
        SEATS.forEach(s => { s.used = false; });
        lawyers = offices.slice(0, sc.lawyers).map((o, i) => ({ i, cx: o.cx, x: o.cx, y: DESKY + 26, h: -90, drafts: 0, billedToday: 0, day: 0, until: null, node: null }));
        leads = []; people = []; k.nextLead = 0;
        [won, cold, billed].forEach(m => m.sum(1e9));
        card.set("Lead #—", "No new leads yet", "", "NEW", BLUE);
      }

      function step(dt) {
        t += dt * SIM;
        if (t >= k.nextLead) newLead();
        for (let i = leads.length - 1; i >= 0; i--) {
          const L = leads[i];
          if (!L.by && t - L.t0 > COLD) {
            leads.splice(i, 1); cold.add(t);
            card.set(`Lead #${L.no}`, L.what, "", "GONE COLD", "#d14343");
            k.log(`Lead #${L.no} waited 2 days · hired another firm`); k.tag(140, 160, "Hired another firm");
          }
        }
        for (const L of lawyers) {
          const day = Math.floor(t / DAY);
          if (day !== L.day) { L.day = day; L.billedToday = 0; }
          if (L.walk) { L.path = L.walk.path; const f = L.walk.then; L.walk = null; L.until = null; L.onArrive = f; }
          if (L.path && L.path.length) { if (k.travel(L, WALK * dt) && L.onArrive) { const f = L.onArrive; L.onArrive = null; L.h = -90; f(); } continue; }
          if (L.until == null) decide(L);
          else if (t >= L.until) {
            L.until = null; const f = L.then; L.then = null; f();
            if (L.back) { L.back = false; L.path = [[L.x, CORR], [L.cx, CORR], [L.cx, DESKY + 26]]; L.onArrive = () => { L.h = -90; }; }
          }
        }
        for (const p of people) if (p.path.length && k.travel(p, WALK * dt) && p.then) { const f = p.then; p.then = null; f(); }
        people = people.filter(p => { if (p.gone && p.node) p.node.remove(); return !p.gone; });
      }

      function render() {
        lawyers.forEach(L => {
          if (!L.node) L.node = person("#1d2a44", SKIN[(L.i + 1) % 4], peopleG);
          place(L.node, L.x, L.y, L.h);
          const o = offices[L.i], away = L.y > 200;
          let s = L.what || "At the desk", p = 0, color = "rgba(255,255,255,.55)";
          if (L.until != null && L.until !== Infinity) p = (t - L.t0) / (L.until - L.t0);
          if (s === "Client work") color = "#b8c7ff";
          if (s === "Drafting paperwork") color = COPPER;
          if (s === "Intake meeting") color = "#34c759";
          if (away && s !== "Intake meeting") s = "Walking";
          o.status.textContent = s; o.status.setAttribute("fill", color);
          o.bar.set(p, s === "Drafting paperwork" ? COPPER : BLUE);
          o.pile.innerHTML = "";
          const n = L.drafts + (s === "Drafting paperwork" ? 1 : 0);
          for (let j = 0; j < Math.min(n * 3, 15); j++) rect(o.cx + 56, DESKY - 6 - j * 3, 22, 4, { rx: 1, fill: j % 3 === 2 ? "#f0e9dc" : "#fff", stroke: "rgba(0,0,0,.2)" }, o.pile);
        });
        people.forEach(p => { if (!p.node) p.node = person(p.shirt, p.skin, peopleG); place(p.node, p.x, p.y, p.h); });
        envG.innerHTML = "";
        const waiting = leads.filter(L => !L.by);
        waiting.slice(0, 12).forEach((L, i) => {
          const age = (t - L.t0) / COLD, color = age > 0.66 ? "#ffb4a8" : age > 0.33 ? "#f6d8b8" : "#fff";
          envelope(envG, color).setAttribute("transform", `translate(${78 + (i % 4) * 41},${152 + Math.floor(i / 4) * 27})`);
        });
        envMore.textContent = waiting.length > 12 ? `+${waiting.length - 12} more waiting` : waiting.length ? `${waiting.length} waiting` : "Inbox clear";
        boardG.innerHTML = "";
        const n = won.count(t);
        for (let i = 0; i < Math.min(n, 30); i++) folder(boardG).setAttribute("transform", `translate(${628 + (i % 10) * 32},${330 + Math.floor(i / 10) * 30})`);
      }

      return {
        reset, step, render,
        clock() { const d = Math.floor(t / DAY), m = 540 + Math.floor(t % DAY), h = Math.floor(m / 60); return `${["Mon", "Tue", "Wed", "Thu", "Fri"][d % 5]} · ${h > 12 ? h - 12 : h}:${String(m % 60).padStart(2, "0")} ${h >= 12 ? "p.m." : "a.m."}`; },
        kpis: () => [Math.round(won.rate(t, WEEK)), Math.round(cold.rate(t, WEEK)), Math.round(billed.rate(t, DAY) / 60 / sc.lawyers * 10) / 10],
      };
    },
  });

  /* =====================================================================
     3. BACK OFFICE: paperwork typed by hand piles up.
     ===================================================================== */
  define("office", {
    scale: "1 second = 10 minutes",
    label: "Animated back office seen from above: invoices, receipts and forms arrive in the tray, clerks type each one into the books, and typing mistakes come back later to be fixed. With OCR, a scanner reads the paper and the clerk only checks it.",
    warm: 220,
    scenarios: [
      ["today", "Today", { clerks: 2, ocr: false, note: "Today: two clerks type every invoice, receipt and form by hand. The tray never empties, and typos come back to bite." }],
      ["temp", "Hire a temp", { clerks: 3, ocr: false, note: "A temp clears the tray, but it is another paycheck, and the typos keep coming." }],
      ["ocr", "Let OCR read it", { clerks: 2, ocr: true, note: "The scanner reads each page and fills in the books. The clerks just check it: empty tray, almost no typos, hours left over." }],
    ],
    kpis: [
      { label: "Documents entered", unit: "per day", sub: "into the books", better: "up" },
      { label: "Waiting in the tray", unit: "documents", sub: "not entered yet", better: "down", hot: true },
      { label: "Typing mistakes", unit: "per week", sub: "found later, fixed twice", better: "down", wide: true },
    ],
    build(k) {
      const SIM = 10, DAY = 540, WEEK = 2700, TRAY = [140, 200], SCAN = [320, 150], BOOKS = [775, 355];
      const DESK = [480, 640, 800];
      const { el, txt, rect, line, person, place } = k;
      rect(40, 30, 920, 410, { fill: "rgba(120,160,255,.035)" });
      const wall = { stroke: "rgba(255,255,255,.28)", "stroke-width": 4, "stroke-linecap": "round" };
      [[40, 30, 960, 30], [40, 30, 40, 440], [960, 30, 960, 440], [40, 440, 960, 440]].forEach(([a, b, c, d]) => line(a, b, c, d, wall));
      k.room(50, 40, 180, 210, "Mail & email");
      const card = k.card(67, 70);
      card.set("Inbox", "Nothing yet", "", "NEW", BLUE);
      const pileG = k.g(), pileT = txt("", { x: 140, y: 242, fill: "rgba(255,255,255,.55)", "font-size": 12.5 });
      // scanner
      const scanLive = k.room(255, 70, 130, 150, "OCR scanner");
      rect(275, 120, 90, 60, { rx: 6, fill: "#d8dbe2" }, scanLive);
      rect(281, 126, 78, 36, { rx: 3, fill: "#0e1b2a" }, scanLive);
      const scanLine = rect(281, 126, 78, 3, { fill: "#7ea0ff", filter: k.glow }, scanLive);
      const scanT = txt("Reading", { x: 320, y: 205, fill: "#b8c7ff", "font-size": 12.5 }, scanLive);
      const scanGhost = k.ghost(255, 70, 130, 150, "No OCR", "every page typed");
      // desks
      const desks = DESK.map((cx, i) => {
        const live = k.room(cx - 75, 40, 150, 200, i < 2 ? "Clerk " + (i + 1) : "Temp");
        rect(cx - 52, 78, 104, 46, { rx: 4, fill: "#3b2a20", stroke: "rgba(226,165,111,.35)" }, live);
        rect(cx - 20, 82, 40, 24, { rx: 2, fill: "#0e1b2a", stroke: "rgba(255,255,255,.3)" }, live);
        const screen = rect(cx - 17, 85, 34, 18, { rx: 1, fill: "#2251FF", opacity: .3 }, live);
        const doc = k.paper(live); doc.setAttribute("transform", `translate(${cx + 34},101)`);
        const status = txt("", { x: cx, y: 198, fill: "rgba(255,255,255,.55)", "font-size": 12.5 }, live);
        const bar = k.bar(cx, 210, 90, live);
        const ghost = k.ghost(cx - 75, 40, 150, 200, "Room for", "a temp");
        const node = person(SHIRTS[i + 1], SKIN[(i + 2) % 4], live);
        return { cx, live, ghost, screen, doc, status, bar, node };
      });
      // the books
      k.room(600, 270, 350, 160, "In the books today");
      const booksG = k.g();
      k.room(50, 270, 520, 160, "Mistakes found later");
      const errT = [0, 1, 2].map(i => txt("", { x: 70, y: 322 + i * 30, fill: "rgba(255,255,255,.7)", "font-size": 13.5, "text-anchor": "start" }));

      let t, clerks, tray, scanQ, scanning, sc, no, errorsSeen, today, todayDay, nextDoc, returns;
      const entered = k.meter(DAY), mistakes = k.meter(WEEK);
      const KINDS = [["Invoice", "Acme Supply"], ["Receipt", "Hardware store"], ["Bill", "City Water"], ["Invoice", "Lone Star Parts"], ["Purchase order", "Gulf Coast Tile"], ["Statement", "Bank"], ["W-9", "New vendor"]];
      const money = () => Math.round(k.range(120, 4800));
      const $ = n => "$" + n.toLocaleString("en-US");
      const swap = n => { const s = String(n); if (s.length < 3) return n + 9; const i = Math.floor(k.rnd() * (s.length - 1)); return Number(s.slice(0, i) + s[i + 1] + s[i] + s.slice(i + 2)) || n + 90; };

      function newDoc() {
        const [kind, from] = k.pick(KINDS);
        const d = { no: no++, kind, from, amt: money(), t0: t };
        k.fly(-20, 170, TRAY[0], TRAY[1], p => k.paper(p), () => { tray.push(d); card.set(`${kind} #${d.no}`, from, $(d.amt), "IN TRAY", BLUE); }, 0.8);
        nextDoc = t + k.exp(5.2);
      }

      function reset(cfg) {
        sc = cfg; t = 0; no = 4471; errorsSeen = []; today = 0; todayDay = 0; nextDoc = 0;
        desks.forEach((d, i) => { k.show(d.live, i < sc.clerks); k.show(d.ghost, i >= sc.clerks); });
        k.show(scanLive, sc.ocr); k.show(scanGhost, !sc.ocr);
        clerks = desks.slice(0, sc.clerks).map((d, i) => ({ i, d, doc: null, until: null }));
        tray = []; scanQ = []; scanning = null; returns = [];
        [entered, mistakes].forEach(m => m.sum(1e9));
        card.set("Inbox", "Nothing yet", "", "NEW", BLUE);
      }

      function step(dt) {
        t += dt * SIM;
        const day = Math.floor(t / DAY);
        if (day !== todayDay) { todayDay = day; today = 0; }
        if (t >= nextDoc) newDoc();
        // typos discovered later come back to the tray, first in line
        for (let i = returns.length - 1; i >= 0; i--) if (t >= returns[i].at) {
          const d = returns.splice(i, 1)[0]; d.fix = true; tray.unshift(d); mistakes.add(t);
          errorsSeen.unshift(`${d.kind} #${d.no}: typed ${$(d.bad)} instead of ${$(d.amt)}`); errorsSeen.length = Math.min(errorsSeen.length, 3);
          card.set(`${d.kind} #${d.no}`, "Typo found", $(d.bad), "FIX IT", "#d14343");
          k.log(`${d.kind} #${d.no} came back · typo in the amount`);
        }
        // OCR reads pages one at a time, then hands them to a clerk to check
        if (sc.ocr) {
          if (!scanning) { const i = tray.findIndex(d => !d.fix); if (i >= 0) { scanning = tray.splice(i, 1)[0]; scanning.until = t + 1; } }
          if (scanning && t >= scanning.until) { const d = scanning; scanning = null; d.read = true; scanQ.push(d); }
        }
        for (const c of clerks) {
          if (c.until != null && t >= c.until) {
            const d = c.doc; c.until = null; c.doc = null;
            const p = d.fix ? 0 : d.read ? 0.004 : 0.035;
            if (k.rnd() < p) { d.bad = swap(d.amt); returns.push(Object.assign(d, { at: t + k.range(500, 1100) })); }
            if (!d.fix) { entered.add(t); today++; }
            k.fly(c.d.cx + 34, 101, BOOKS[0], BOOKS[1], p2 => k.paper(p2), null, 0.8);
            card.set(`${d.kind} #${d.no}`, d.from, $(d.amt), d.fix ? "FIXED" : "ENTERED ✓", "#1f9d55");
            k.log(`${d.kind} #${d.no} ${d.fix ? "fixed" : "entered"} · ${d.from} · ${$(d.amt)}`);
          }
          if (c.until == null) {
            let d = tray.find(x => x.fix);
            if (d) tray.splice(tray.indexOf(d), 1);
            else if (sc.ocr) d = scanQ.shift();
            else d = tray.shift();
            if (d) { c.doc = d; c.t0 = t; c.until = t + (d.fix ? k.range(10, 14) : d.read ? k.range(2, 3.5) : k.range(9, 13)); }
          }
        }
      }

      function render() {
        clerks.forEach(c => {
          const busy = c.until != null, d = c.d;
          k.place(d.node, d.cx + (busy ? Math.sin(k.rt * 14) * 1.2 : 0), 150, -90);
          k.show(d.doc, busy);
          d.screen.setAttribute("opacity", busy ? (0.4 + 0.2 * Math.sin(k.rt * 6)).toFixed(2) : 0.15);
          let s = "Free for real work", color = "#34c759", p = 0;
          if (busy) { s = c.doc.fix ? "Fixing a typo" : c.doc.read ? "Checking OCR" : `Typing ${c.doc.kind.toLowerCase()}`; color = c.doc.fix ? RED : c.doc.read ? "#b8c7ff" : COPPER; p = (t - c.t0) / (c.until - c.t0); }
          d.status.textContent = s; d.status.setAttribute("fill", color); d.bar.set(p, c.doc && c.doc.fix ? "#d14343" : BLUE);
        });
        pileG.innerHTML = "";
        const n = tray.length + scanQ.length;
        for (let i = 0; i < Math.min(n, 24); i++) rect(108 + (i % 2) * 6, 208 - i * 2.4, 52, 14, { rx: 1.5, fill: i % 4 === 3 ? "#f0e9dc" : "#fff", stroke: "rgba(0,0,0,.25)" }, pileG);
        pileT.textContent = n ? `${n} waiting` : "Tray empty";
        pileT.setAttribute("fill", n > 20 ? COPPER : "rgba(255,255,255,.55)");
        scanLine.setAttribute("y", (126 + 33 * Math.abs(Math.sin(k.rt * 3))).toFixed(1));
        scanT.textContent = scanning ? "Reading" : "Waiting";
        booksG.innerHTML = "";
        for (let i = 0; i < Math.min(today, 120); i++) rect(620 + (i % 24) * 13.5, 314 + Math.floor(i / 24) * 14, 10, 10, { rx: 2, fill: BLUE, opacity: .85 }, booksG);
        txt(`${today} entered`, { x: 775, y: 418, fill: "rgba(255,255,255,.6)", "font-size": 12.5 }, booksG);
        errT.forEach((e, i) => { e.textContent = errorsSeen[i] || (i === 0 ? (sc.ocr ? "OCR reads the numbers. The clerk just checks." : "None yet.") : ""); e.setAttribute("fill", errorsSeen[i] ? RED : "rgba(255,255,255,.5)"); });
      }

      return {
        reset, step, render,
        clock() { const d = Math.floor(t / DAY), m = 480 + Math.floor(t % DAY), h = Math.floor(m / 60); return `${["Mon", "Tue", "Wed", "Thu", "Fri"][d % 5]} · ${h > 12 ? h - 12 : h}:${String(m % 60).padStart(2, "0")} ${h >= 12 ? "p.m." : "a.m."}`; },
        kpis: () => [Math.round(entered.rate(t, DAY)), tray.length + scanQ.length + (scanning ? 1 : 0), Math.round(mistakes.rate(t, WEEK))],
      };
    },
  });

  /* =====================================================================
     4. LAWN CARE: crews drive in the order jobs were booked.
     ===================================================================== */
  define("lawn", {
    scale: "1 second = 10 minutes",
    label: "Animated neighborhood map: lawn care trucks leave the yard, drive to each booked lawn, mow it and move on. In the order the jobs were booked, crews zigzag across town and some lawns are pushed to tomorrow; with planned routes, they finish them all.",
    warm: 70,
    scenarios: [
      ["today", "Today", { trucks: 2, plan: false, note: "Today: each crew takes the next job in the order it was booked, and zigzags across town. Some lawns wait for tomorrow." }],
      ["truck", "Buy a 3rd truck", { trucks: 3, plan: false, note: "A third truck and crew finish the list, but it is a truck, a trailer, mowers and two more people, and even more time on the road." }],
      ["routes", "Plan the routes", { trucks: 2, plan: true, note: "Same two crews, each one works its own side of town in the best order. Every lawn mowed, home early, a lot less gas." }],
    ],
    kpis: [
      { label: "Lawns mowed", unit: "per day", sub: "of 26 booked", better: "up" },
      { label: "Pushed to tomorrow", unit: "lawns", sub: "ran out of daylight", better: "down", hot: true },
      { label: "Time on the road", unit: "crew hours/day", sub: "driving, not mowing", better: "down", wide: true },
    ],
    build(k) {
      const SIM = 10, DAY = 600, SPEED = 26, STREETS = [100, 262, 424], AVES = [52, 500, 948], YARD = [52, 262], JOBS = 26;
      const XS = [100, 155, 210, 265, 320, 375, 430, 570, 625, 680, 735, 790, 845, 900];
      const { el, txt, rect, line, place } = k;
      // map
      rect(0, -44, 1000, 564, { fill: "#0b1a12", opacity: .55 });
      STREETS.forEach(y => { line(30, y, 970, y, { stroke: "#1d2733", "stroke-width": 22 }); line(30, y, 970, y, { stroke: "rgba(255,255,255,.15)", "stroke-width": 1.5, "stroke-dasharray": "10 12" }); });
      AVES.forEach(x => { line(x, 60, x, 466, { stroke: "#1d2733", "stroke-width": 22 }); line(x, 60, x, 466, { stroke: "rgba(255,255,255,.15)", "stroke-width": 1.5, "stroke-dasharray": "10 12" }); });
      rect(4, 226, 40, 72, { rx: 6, fill: "rgba(10,34,56,.95)", stroke: "rgba(226,165,111,.6)", "stroke-width": 1.5 });
      txt("Yard", { x: 24, y: 312, fill: COPPER, "font-size": 12.5, "font-weight": 600 });
      const houses = [];
      STREETS.forEach((sy, r) => [-1, 1].forEach(side => XS.forEach(x => {
        const y = sy + side * 42, g = k.g();
        const lawn = rect(x - 24, y - 14, 48, 28, { rx: 3, fill: "#2f6b3a" }, g);
        const stripes = k.g(g);
        for (let s = 0; s < 4; s++) rect(x - 24 + s * 12, y - 14, 6, 28, { fill: "rgba(255,255,255,.14)" }, stripes);
        const tall = k.g(g);
        for (let s = 0; s < 7; s++) line(x - 20 + s * 6.5, y + 6, x - 22 + s * 6.5, y - 2, { stroke: "#1d4a26", "stroke-width": 2 }, tall);
        const roof = rect(x - 11, side < 0 ? y - 32 : y + 18, 22, 14, { rx: 2, fill: "#5b6b85" }, g);
        const pin = el("circle", { cx: x + 18, cy: y - 10, r: 5, fill: COPPER, stroke: "#071a2a", "stroke-width": 1.5 }, g);
        houses.push({ x, y, sy, row: r, lawn, stripes, tall, pin, roof, state: "idle" });
      })));
      const trucksG = k.g();
      const tagG = k.g();

      let t, dayStart, day, trucks, jobs, sc, pushedLast, mowedLast, driveLast, mowedToday, driveToday, stats;

      // Manhattan path between two points that sit on streets (or the yard)
      function route(a, b) {
        if (a.sy === b.sy) return { pts: [[b.x, b.sy]], d: Math.abs(a.x - b.x) };
        let best = null;
        for (const ax of AVES) { const d = Math.abs(a.x - ax) + Math.abs(a.sy - b.sy) + Math.abs(ax - b.x); if (!best || d < best.d) best = { ax, d }; }
        return { pts: [[best.ax, a.sy], [best.ax, b.sy], [b.x, b.sy]], d: best.d };
      }
      const dist = (a, b) => route(a, b).d;
      const yardPt = { x: YARD[0], sy: YARD[1] };

      function planDay() {
        houses.forEach(h => { h.state = "idle"; });
        const pickRng = k.rnd;
        const pool = houses.slice();
        jobs = [];
        for (let i = 0; i < JOBS; i++) { const j = Math.floor(pickRng() * pool.length); const h = pool.splice(j, 1)[0]; h.state = "due"; jobs.push(h); }
        trucks.forEach(tr => { tr.list = null; });
        if (sc.plan) {
          // split town into one area per truck, then visit the nearest lawn next
          const byX = jobs.slice().sort((a, b) => a.x - b.x);
          const per = Math.ceil(byX.length / trucks.length);
          trucks.forEach((tr, i) => {
            const mine = byX.slice(i * per, (i + 1) * per), ordered = [];
            let at = yardPt;
            while (mine.length) { mine.sort((a, b) => dist(at, a) - dist(at, b)); at = mine.shift(); ordered.push(at); }
            tr.list = ordered;
          });
        }
        mowedToday = 0; driveToday = 0;
      }

      function nextJob(tr) {
        if (sc.plan) return tr.list.find(h => h.state === "due") || null;
        return jobs.find(h => h.state === "due") || null;
      }

      function dispatch(tr) {
        const clock = t - dayStart;
        const h = clock < DAY - 50 ? nextJob(tr) : null;
        const from = tr.at;
        if (!h) {
          if (from === yardPt) { tr.state = "home"; return; }
          const r = route(from, yardPt); tr.path = r.pts.map(p => p.slice()); tr.state = "home-bound"; tr.at = yardPt;
          return;
        }
        h.state = "assigned"; tr.job = h;
        const r = route(from, h); tr.path = r.pts.map(p => p.slice()); tr.state = "driving"; tr.at = h;
      }

      function reset(cfg) {
        sc = cfg; t = 0; dayStart = 0; day = 0;
        (trucks || []).forEach(tr => tr.node && tr.node.remove());
        trucks = [0, 1, 2].slice(0, sc.trucks).map(i => ({ i, x: YARD[0], y: YARD[1] + (i - 1) * 4, h: 0, path: [], at: yardPt, state: "idle", node: null }));
        stats = []; pushedLast = 0; mowedLast = 0; driveLast = 0;
        planDay();
        trucks.forEach(tr => { tr.x = YARD[0]; tr.y = YARD[1]; tr.state = "start"; tr.leaveAt = tr.i * 6; });
      }

      function endDay() {
        const pushed = houses.filter(h => h.state === "due").length;
        stats.push({ mowed: mowedToday, drive: driveToday / 60, pushed });
        if (!k.warming && pushed) k.log(`Day ${day + 1} over · ${pushed} lawn${pushed > 1 ? "s" : ""} pushed to tomorrow`);
        day++; dayStart = t;
        planDay();
        trucks.forEach(tr => { tr.state = "start"; tr.leaveAt = t + tr.i * 6; });
      }

      function step(dt) {
        const dm = dt * SIM; t += dm;
        let allHome = true;
        for (const tr of trucks) {
          if (tr.state === "start") { allHome = false; if (t >= tr.leaveAt) dispatch(tr); continue; }
          if (tr.path.length) {
            allHome = false; driveToday += dm;
            if (k.travel(tr, SPEED * SIM * dt)) {
              if (tr.state === "driving") { tr.state = "mowing"; tr.t0 = t; tr.until = t + k.range(28, 38); tr.job.state = "mowing"; tr.mx = tr.x; tr.my = tr.y; }
              else if (tr.state === "home-bound") tr.state = "home";
            }
            continue;
          }
          if (tr.state === "mowing") {
            allHome = false;
            if (t >= tr.until) { tr.job.state = "done"; mowedToday++; k.log(`Truck ${tr.i + 1} finished a lawn on ${["Oak", "Elm", "Pine"][tr.job.row]} St`); tr.job = null; dispatch(tr); }
            continue;
          }
          if (tr.state !== "home") allHome = false;
        }
        if (allHome && t - dayStart >= DAY) endDay();
      }

      const TRUCK = ["#e9edf5", "#7ea0ff", "#E2A56F"];
      function truckNode(i) {
        const g = k.g(trucksG), b = k.g(g);
        rect(-26, -7, 14, 14, { rx: 2, fill: "#2f6b3a", stroke: "rgba(0,0,0,.4)" }, b);
        rect(-12, -9, 30, 18, { rx: 4, fill: TRUCK[i] }, b);
        rect(8, -7, 7, 14, { rx: 2, fill: "rgba(7,20,32,.8)" }, b);
        g.b = b;
        g.mower = k.g(g);
        k.person("#E2A56F", SKIN[i + 1], g.mower);
        return g;
      }

      function render() {
        houses.forEach(h => {
          const done = h.state === "done", mowing = h.state === "mowing";
          h.lawn.setAttribute("fill", done ? "#4f9a58" : h.state === "idle" ? "#2f6b3a" : "#2a5a30");
          k.show(h.stripes, done); k.show(h.tall, h.state === "due" || h.state === "assigned" || mowing);
          k.show(h.pin, h.state === "due" || h.state === "assigned");
        });
        trucks.forEach(tr => {
          if (!tr.node) tr.node = truckNode(tr.i);
          const mowing = tr.state === "mowing";
          if (mowing) {
            const h = tr.job, p = (t - tr.t0) / (tr.until - tr.t0);
            place(tr.node, tr.mx, tr.my, 0);
            const lane = Math.min(3, Math.floor(p * 4)), along = (p * 4) % 1;
            const mx = h.x - 18 + lane * 12 - tr.mx, my = h.y + (lane % 2 ? 10 - 20 * along : -10 + 20 * along) - tr.my;
            tr.node.mower.setAttribute("transform", `translate(${mx.toFixed(1)},${my.toFixed(1)})`);
            k.show(tr.node.mower, true);
          } else { place(tr.node, tr.x, tr.y, tr.h); k.show(tr.node.mower, false); }
        });
      }

      const last = () => stats[stats.length - 1] || { mowed: mowedToday, drive: driveToday / 60, pushed: 0 };
      return {
        reset, step, render,
        clock() { const m = 420 + Math.floor(t - dayStart), h = Math.floor(m / 60); return `Day ${day + 1} · ${h > 12 ? h - 12 : h}:${String(m % 60).padStart(2, "0")} ${h >= 12 ? "p.m." : "a.m."}`; },
        kpis: () => { const s = last(); return [s.mowed, s.pushed, Math.round(s.drive * 10) / 10]; },
      };
    },
  });

  /* =====================================================================
     5. HOME BUILDER: crews wait on materials ordered too late.
     ===================================================================== */
  define("build", {
    scale: "1 second = 1 day",
    label: "Animated building site with four house lots: foundation, framing, roofing, drywall and finish crews move from lot to lot and supply trucks bring materials. When materials were ordered late, crews stand idle; with a shared schedule, materials arrive before the crew.",
    warm: 420,
    scenarios: [
      ["today", "Today", { framers: 1, late: 0.6, lead: [3, 7], note: "Today: materials get ordered by phone when the crew shows up. Six times in ten they are not there yet, and the crew stands around." }],
      ["crew", "Hire a 2nd framing crew", { framers: 2, late: 0.6, lead: [3, 7], note: "A second framing crew adds payroll, but every crew still waits on materials. Barely faster." }],
      ["plan", "One shared schedule", { framers: 1, late: 0.05, lead: [0.5, 1.5], ahead: true, note: "One schedule for crews and suppliers: materials are ordered a week ahead and are on the lot before the crew. Same crews, more houses." }],
    ],
    kpis: [
      { label: "Houses finished", unit: "per year", sub: "four lots at a time", better: "up" },
      { label: "Crew-days lost", unit: "per month", sub: "waiting on materials", better: "down", hot: true },
      { label: "Days to build a house", unit: "days", sub: "from slab to keys", better: "down", wide: true },
    ],
    build(k) {
      const YEAR = 365, MONTH = 30, ROADY = 318, DRIVE = 330;
      const LOTS = [155, 385, 615, 845], GROUND = 236;
      const PHASES = [["Foundation", 7, "#9aa3b2", "concrete"], ["Framing", 13, "#d9a066", "lumber"], ["Roofing", 5, "#5b6b85", "shingles"], ["Drywall", 10, "#e9edf5", "drywall"], ["Finish", 11, COPPER, "fixtures"]];
      const YARD = [140, 402], SUPPLY = [915, 404];
      const { el, txt, rect, line, place } = k;
      rect(0, 268, 1000, 252, { fill: "rgba(120,160,255,.03)" });
      line(20, ROADY, 980, ROADY, { stroke: "#1d2733", "stroke-width": 34 });
      line(20, ROADY, 980, ROADY, { stroke: "rgba(255,255,255,.15)", "stroke-width": 1.5, "stroke-dasharray": "14 12" });
      k.room(40, 360, 220, 92, "Crew yard");
      k.room(740, 360, 220, 92, "Supplier");
      [[770, 410], [806, 410], [842, 410], [788, 392], [824, 392]].forEach(([x, y]) => { rect(x, y, 32, 16, { rx: 2, fill: "#b98a55", stroke: "#7a5a37" }); });
      const card = k.card(300, 372);
      card.set("Schedule", "Starting up", "", "PLAN", BLUE);
      const lots = LOTS.map((cx, i) => {
        const g = k.g();
        const ring = rect(cx - 104, 24, 208, 232, { rx: 14, fill: "none", stroke: COPPER, "stroke-width": 2.5, opacity: 0, filter: k.glow }, g);
        rect(cx - 102, 26, 204, 228, { rx: 12, fill: "rgba(60,48,36,.35)", stroke: "rgba(226,165,111,.3)", "stroke-width": 1.2 }, g);
        txt("Lot " + (i + 1), { x: cx - 88, y: 48, fill: "#fff", "font-size": 14, "font-weight": 600, "text-anchor": "start" }, g);
        const house = k.g(g);
        const status = txt("", { x: cx, y: 82, fill: "rgba(255,255,255,.6)", "font-size": 12.5 }, g);
        const pallet = k.g(g);
        rect(cx + 70, GROUND - 20, 28, 18, { rx: 2, fill: "#b98a55", stroke: "#7a5a37" }, pallet);
        line(cx + 70, GROUND - 11, cx + 98, GROUND - 11, { stroke: "#7a5a37" }, pallet);
        const bar = k.bar(cx, 58, 120, g);
        return { cx, g, ring, house, status, pallet, bar, phase: 0, state: "idle", crew: null, mat: false, matAt: null, start: 0, since: 0 };
      });
      const trucksG = k.g();

      let t, crews, supplyTrucks, sc, waited, built, cycle, houseNo;
      const finished = k.meter(YEAR), lost = k.meter(MONTH * 3), days = k.meter(YEAR);

      function drawHouse(L) {
        const g = L.house; g.innerHTML = "";
        const cx = L.cx - 14, ph = L.state === "sold" ? 5 : L.phase + (L.state === "work" ? (t - L.t0) / (L.until - L.t0) : 0);
        if (ph <= 0 && L.state !== "work") { rect(cx - 70, GROUND - 6, 140, 6, { fill: "rgba(160,130,90,.4)" }, g); return; }
        rect(cx - 70, GROUND - 8, 140 * Math.min(1, ph), 8, { fill: "#9aa3b2" }, g);
        if (ph > 1) {
          const f = Math.min(1, ph - 1);
          for (let x = 0; x <= 8; x++) if (x / 8 <= f) line(cx - 64 + x * 16, GROUND - 8, cx - 64 + x * 16, GROUND - 92, { stroke: "#d9a066", "stroke-width": 3 }, g);
          if (f > 0.5) line(cx - 66, GROUND - 92, cx + 66, GROUND - 92, { stroke: "#d9a066", "stroke-width": 3 }, g);
        }
        if (ph > 2) { const f = Math.min(1, ph - 2); el("path", { d: `M${cx - 78} ${GROUND - 90} L${cx} ${GROUND - 90 - 60 * f} L${cx + 78} ${GROUND - 90} Z`, fill: "#5b6b85", stroke: "#3c4a60" }, g); }
        if (ph > 3) { const f = Math.min(1, ph - 3); rect(cx - 66, GROUND - 92 + 84 * (1 - f), 132, 84 * f, { fill: "#e9edf5", opacity: .92 }, g); }
        if (ph > 4) {
          const f = Math.min(1, ph - 4);
          rect(cx - 14, GROUND - 48, 28, 40, { fill: "#8a5a3c", opacity: f }, g);
          [-46, 30].forEach(dx => rect(cx + dx, GROUND - 74, 22, 20, { fill: "#7ea0ff", opacity: f }, g));
        }
        if (L.state === "sold") {
          rect(cx + 74, GROUND - 52, 40, 22, { rx: 3, fill: "#1f9d55" }, g);
          txt("SOLD", { x: cx + 94, y: GROUND - 37, fill: "#fff", "font-size": 10.5, "font-weight": 700 }, g);
        }
      }

      function crewNode(c) {
        const g = k.g(trucksG), b = k.g(g);
        rect(-20, -10, 40, 20, { rx: 4, fill: PHASES[c.phase][2], stroke: "rgba(0,0,0,.45)" }, b);
        rect(8, -8, 8, 16, { rx: 2, fill: "rgba(7,20,32,.75)" }, b);
        g.b = b;
        txt(PHASES[c.phase][0][0], { x: -4, y: 4, fill: "#071a2a", "font-size": 11, "font-weight": 700 }, g);
        return g;
      }

      function supplyNode() {
        const g = k.g(trucksG), b = k.g(g);
        rect(-26, -11, 38, 22, { rx: 2, fill: "#b98a55" }, b);
        rect(12, -10, 14, 20, { rx: 3, fill: "#e9edf5" }, b);
        g.b = b; return g;
      }

      function order(L, leadDays) {
        L.matAt = t + leadDays; L.ordered = true;
        const tr = { x: SUPPLY[0], y: SUPPLY[1], h: 180, path: [], node: null, lot: L, leave: L.matAt - 1.2 };
        supplyTrucks.push(tr);
      }

      function startPhase(L) {
        L.state = "work"; L.t0 = t; L.until = t + PHASES[L.phase][1] * k.range(0.9, 1.15);
        card.set(`House #${L.no} · Lot ${lots.indexOf(L) + 1}`, PHASES[L.phase][0], "", "IN PROGRESS", BLUE);
      }

      function reset(cfg) {
        sc = cfg; t = 0; houseNo = 101;
        [crews, supplyTrucks].forEach(list => list && list.forEach(o => o.node && o.node.remove()));
        crews = [];
        PHASES.forEach((p, i) => { const n = i === 1 ? sc.framers : 1; for (let j = 0; j < n; j++) crews.push({ phase: i, x: YARD[0] - 60 + crews.length * 26, y: YARD[1] + 18, h: -90, path: [], state: "yard", lot: null, node: null }); });
        crews.forEach((c, i) => { c.home = [70 + i * 30, 420]; c.x = c.home[0]; c.y = c.home[1]; });
        supplyTrucks = [];
        lots.forEach((L, i) => Object.assign(L, { phase: 0, state: "waiting", crew: null, mat: false, matAt: null, ordered: false, start: -i * 9, since: -i * 9, no: houseNo++, waitedFor: 0 }));
        [finished, lost, days].forEach(m => m.sum(1e9));
      }

      function step(dt) {
        t += dt;
        // lots that need a crew call the matching free crew (longest waiting lot first)
        crews.forEach(c => {
          if (c.state !== "yard" && c.state !== "free") return;
          const L = lots.filter(L => L.state === "waiting" && L.phase === c.phase && !L.crew && t >= L.since).sort((a, z) => a.since - z.since)[0];
          if (!L) { if (c.state === "free") { c.state = "returning"; c.path = [[c.x, ROADY], [c.home[0], ROADY], c.home.slice()]; } return; }
          L.crew = c; c.lot = L; c.state = "driving";
          c.path = [[c.x, ROADY], [L.cx - 40, ROADY], [L.cx - 40, 290]];
          // ordered by phone when the crew is called: often not there yet
          if (!L.ordered) {
            if (k.rnd() < sc.late) order(L, k.range(sc.lead[0], sc.lead[1]) + 0.6);
            else { L.mat = true; L.ordered = true; }
          }
        });
        crews.forEach(c => {
          if (c.path.length) {
            if (k.travel(c, DRIVE * dt)) {
              if (c.state === "driving") {
                c.state = "onsite"; const L = c.lot;
                if (L.mat) startPhase(L);
                else { L.state = "stalled"; L.stallFrom = t; card.set(`House #${L.no} · Lot ${lots.indexOf(L) + 1}`, `${PHASES[L.phase][0]} crew idle`, "", `NO ${PHASES[L.phase][3].toUpperCase()}`, "#d14343"); k.log(`${PHASES[L.phase][0]} crew at Lot ${lots.indexOf(L) + 1} · waiting for ${PHASES[L.phase][3]}`); }
              } else if (c.state === "returning") c.state = "yard";
            }
          }
        });
        lots.forEach((L, i) => {
          if (L.state === "stalled" && L.mat) { lost.add(t, t - L.stallFrom); startPhase(L); }
          if (L.state === "work" && t >= L.until) {
            L.mat = false; L.ordered = false;
            const c = L.crew; L.crew = null; c.lot = null; c.state = "free";
            c.path = [[c.x, ROADY]];
            L.phase++;
            if (L.phase === PHASES.length) {
              L.state = "sold"; L.soldAt = t; finished.add(t); days.add(t, t - L.start);
              card.set(`House #${L.no} · Lot ${i + 1}`, `Built in ${Math.round(t - L.start)} days`, "", "SOLD ✓", "#1f9d55");
              k.log(`House #${L.no} on Lot ${i + 1} finished · ${Math.round(t - L.start)} days`);
            } else {
              L.state = "waiting"; L.since = t;
              // the shared schedule orders the next phase's materials as soon as this one ends
              if (sc.ahead) order(L, k.range(sc.lead[0], sc.lead[1]) + (k.rnd() < sc.late ? k.range(3, 6) : 0));
            }
          }
          if (L.state === "sold" && t - L.soldAt > 6) Object.assign(L, { phase: 0, state: "waiting", start: t, since: t, no: houseNo++, mat: false, ordered: false });
        });
        // supply trucks drive out and drop the pallet
        supplyTrucks.forEach(tr => {
          if (!tr.out && t >= tr.leave) { tr.out = true; tr.path = [[SUPPLY[0], ROADY], [tr.lot.cx + 68, ROADY], [tr.lot.cx + 68, 290]]; }
          if (tr.out && tr.path.length) {
            if (k.travel(tr, DRIVE * 1.2 * dt)) {
              if (!tr.back) { tr.lot.mat = true; tr.back = true; tr.path = [[tr.x, ROADY], [SUPPLY[0], ROADY], SUPPLY.slice()]; }
              else tr.gone = true;
            }
          }
          if (!tr.out && t >= tr.lot.matAt) { tr.lot.mat = true; tr.gone = true; }
        });
        supplyTrucks = supplyTrucks.filter(tr => { if (tr.gone && tr.node) tr.node.remove(); return !tr.gone; });
      }

      function render() {
        lots.forEach(L => {
          drawHouse(L);
          let s = "", color = "rgba(255,255,255,.6)", p = 0, ring = 0;
          if (L.state === "work") { s = PHASES[L.phase][0]; color = "#b8c7ff"; p = (t - L.t0) / (L.until - L.t0); }
          else if (L.state === "stalled") { s = `Crew waiting for ${PHASES[L.phase][3]}`; color = COPPER; ring = 0.55 + 0.45 * Math.sin(k.rt * 5); }
          else if (L.state === "sold") { s = "Sold"; color = "#34c759"; p = 1; }
          else s = L.crew ? `${PHASES[L.phase][0]} crew on the way` : `Waiting for ${PHASES[L.phase][0].toLowerCase()} crew`;
          L.status.textContent = s; L.status.setAttribute("fill", color);
          L.bar.set(L.state === "sold" ? 1 : (L.phase + (L.state === "work" ? p : 0)) / PHASES.length, L.state === "stalled" ? COPPER : BLUE);
          L.ring.setAttribute("opacity", ring.toFixed(2));
          k.show(L.pallet, L.mat && L.state !== "sold");
        });
        crews.forEach(c => { if (!c.node) c.node = crewNode(c); place(c.node, c.x, c.y, c.h); });
        supplyTrucks.forEach(tr => { if (!tr.node) tr.node = supplyNode(); place(tr.node, tr.x, tr.y, tr.h); k.show(tr.node, tr.out); });
      }

      return {
        reset, step, render,
        clock() { const d = Math.floor(t); return `Week ${Math.floor(d / 7) + 1} · ${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][d % 7]}`; },
        kpis: () => [Math.round(finished.rate(t, YEAR)), Math.round(lost.rate(t, MONTH)), Math.round(days.mean(t))],
      };
    },
  });

  /* =====================================================================
     6. CRM KANBAN: leads forgotten in WhatsApp and sticky notes.
     ===================================================================== */
  define("crm", {
    scale: "1 second = 30 minutes",
    label: "Animated sales board with four columns: new lead, replied, quote sent and won. Cards move from column to column as the owner replies, sends quotes and follows up. Leads that wait too long turn red and go to a competitor; with a CRM board, reminders and automatic follow-ups, nobody is forgotten.",
    warm: 380,
    scenarios: [
      ["today", "WhatsApp & sticky notes", { sales: 1, crm: false, note: "Today: leads live in WhatsApp, voicemail and sticky notes. The owner answers whatever came in last. The old ones get buried and go to a competitor." }],
      ["hire", "Hire a salesperson", { sales: 2, crm: false, note: "A part-time salesperson answers more leads, but it is another paycheck, and without a board the old ones still slip." }],
      ["crm", "CRM board", { sales: 1, crm: true, note: "Every lead on one board, oldest first. Quotes from a template, follow-ups sent automatically. Same owner, nobody forgotten." }],
    ],
    kpis: [
      { label: "Deals won", unit: "per month", sub: "quotes that said yes", better: "up" },
      { label: "Leads forgotten", unit: "per month", sub: "went to a competitor", better: "down", hot: true },
      { label: "Quotes followed up", unit: "%", sub: "a call or message after the quote", better: "up", wide: true },
    ],
    build(k) {
      const SIM = 0.5, DAY = 9, MONTH = 180, CW = 222, COLX = [30, 266, 502, 738], TOP = 24;
      const COLS = ["New lead", "Replied", "Quote sent", "Won"];
      const NAMES = ["Maria G.", "Tom B.", "Ana R.", "Luis P.", "Kim W.", "Raj S.", "Jen T.", "Carlos M.", "Dee F.", "Sam O.", "Priya K.", "Ben L.", "Rosa V.", "Ike N."];
      const JOBS = ["Kitchen remodel", "AC install", "Roof repair", "Catering, 80 guests", "Fence quote", "Bathroom tile", "Weekly cleaning", "Patio pavers", "Water heater", "Office move"];
      const CHAN = [["WhatsApp", "#25D366"], ["Call", BLUE], ["Web form", "#9aa3b2"], ["Instagram", "#d98f7a"]];
      const { el, txt, rect, line, person, place } = k;
      const boardT = txt("", { x: 960, y: 470, fill: "rgba(255,255,255,.45)", "font-size": 13, "text-anchor": "end" });
      const heads = COLS.map((c, i) => {
        rect(COLX[i], TOP, CW, 392, { rx: 14, fill: "rgba(10,34,56,.6)", stroke: "rgba(120,160,255,.25)", "stroke-width": 1.2 });
        txt(c, { x: COLX[i] + 16, y: TOP + 26, fill: i === 3 ? "#34c759" : "#fff", "font-size": 15, "font-weight": 600, "text-anchor": "start" });
        return txt("0", { x: COLX[i] + CW - 16, y: TOP + 26, fill: "rgba(255,255,255,.5)", "font-size": 13, "text-anchor": "end" });
      });
      const more = COLS.map((c, i) => txt("", { x: COLX[i] + CW / 2, y: TOP + 384, fill: "rgba(255,255,255,.5)", "font-size": 12 }));
      const cardsG = k.g();
      // the people doing the selling
      line(30, 440, 960, 440, { stroke: "rgba(255,255,255,.1)" });
      const crew = [0, 1].map(i => {
        const x = 70 + i * 330, g = k.g();
        el("circle", { cx: x, cy: 478, r: 20, fill: i ? "#b8c7ff" : COPPER }, g);
        txt(i ? "S" : "O", { x, y: 484, fill: "#071a2a", "font-size": 16, "font-weight": 700 }, g);
        txt(i ? "Salesperson" : "Owner", { x: x + 32, y: 470, fill: "#fff", "font-size": 14, "font-weight": 600, "text-anchor": "start" }, g);
        const st = txt("", { x: x + 32, y: 490, fill: "rgba(255,255,255,.55)", "font-size": 13, "text-anchor": "start" }, g);
        const ghost = k.g();
        el("circle", { cx: x, cy: 478, r: 20, fill: "none", stroke: "rgba(255,255,255,.25)", "stroke-dasharray": "4 4" }, ghost);
        txt("No salesperson", { x: x + 32, y: 483, fill: "rgba(255,255,255,.35)", "font-size": 13, "text-anchor": "start" }, ghost);
        return { g, st, ghost };
      });
      const autoT = txt("", { x: 960, y: 492, fill: "#b8c7ff", "font-size": 13, "text-anchor": "end" });

      let t, leads, staff, sc, nextLead, ni, snap;
      const won = k.meter(MONTH), lost = k.meter(MONTH), quotes = k.meter(MONTH);
      // the owner sells in the morning and runs the business after lunch; the salesperson works afternoons
      const onDuty = s => { const h = t % DAY; return s.i === 0 ? h < 4 : h >= 4.5; };

      function cardNode(L) {
        const g = k.g(cardsG);
        g.ring = rect(-4, -4, CW - 16, 50, { rx: 10, fill: "none", stroke: BLUE, "stroke-width": 2.5, opacity: 0, filter: k.glow }, g);
        g.bg = rect(0, 0, CW - 24, 42, { rx: 8, fill: "#fbfaf7" }, g);
        rect(0, 0, 4, 42, { rx: 2, fill: L.chan[1] }, g);
        txt(L.name, { x: 12, y: 17, "text-anchor": "start", fill: "#1d1d1f", "font-size": 12, "font-weight": 700 }, g);
        txt(L.job, { x: 12, y: 33, "text-anchor": "start", fill: "#6e6e73", "font-size": 11 }, g);
        g.age = txt("", { x: CW - 32, y: 17, "text-anchor": "end", fill: "#6e6e73", "font-size": 10.5, "font-weight": 600 }, g);
        g.who = k.g(g);
        el("circle", { cx: CW - 40, cy: 29, r: 7, fill: COPPER }, g.who);
        g.whoT = txt("", { x: CW - 40, y: 32.5, fill: "#071a2a", "font-size": 9, "font-weight": 700 }, g.who);
        g.bell = txt("🔔", { x: CW - 58, y: 33, "font-size": 10 }, g);
        return g;
      }

      function newLead() {
        const L = { no: ni++, name: NAMES[ni % NAMES.length], job: k.pick(JOBS), chan: k.pick(CHAN), t0: t, touched: t, col: 0, x: COLX[0] + 12, y: TOP + 470, node: null, by: null };
        leads.push(L);
        k.log(`New lead · ${L.name} · ${L.job} · via ${L.chan[0]}`);
        nextLead = t + Math.max(0.3, k.exp(1.8));
      }

      function lose(L, why) {
        L.dead = true; L.deadAt = t;
        if (!L.fair) lost.add(t);
        k.log(`${L.name} · ${why}`);
        if (L.node) k.tag(L.x + CW / 2 - 12, L.y - 6, why);
      }

      // what can be worked on now, and how long it takes
      function tasks() {
        const out = [];
        for (const L of leads) {
          if (L.dead || L.by || L.col === 3) continue;
          if (L.col === 0) out.push({ L, kind: "reply", h: 0.3, due: L.t0 + DAY });
          else if (L.col === 1) out.push({ L, kind: "quote", h: sc.crm ? 0.4 : 1.1, due: L.touched + 2 * DAY });
          else if (L.col === 2 && !L.followed && !sc.crm && t >= L.followAt) out.push({ L, kind: "follow", h: 0.25, due: L.decideAt });
        }
        // without a board you answer whatever is on top of the phone; with one, whatever is due first
        return sc.crm ? out.sort((a, z) => a.due - z.due) : out.sort((a, z) => z.L.touched - a.L.touched);
      }

      function reset(cfg) {
        sc = cfg; t = 0; ni = 0; snap = true;
        (leads || []).forEach(L => L.node && L.node.remove());
        leads = []; nextLead = 0;
        staff = [0, 1].slice(0, sc.sales).map(i => ({ i, task: null }));
        crew.forEach((c, i) => { k.show(c.g, i < sc.sales); k.show(c.ghost, i >= sc.sales); });
        boardT.textContent = sc.crm ? "One board · oldest first · reminders on" : "Leads scattered across WhatsApp and sticky notes";
        autoT.textContent = "";
        [won, lost, quotes].forEach(m => m.sum(1e9));
      }

      function step(dt) {
        t += dt * SIM;
        if (t >= nextLead) newLead();
        for (const L of leads) {
          if (L.dead || L.col === 3 || L.by) continue;
          if (L.col === 0 && t - L.t0 > DAY) lose(L, "Hired whoever answered first");
          else if (L.col === 1 && t - L.touched > 2 * DAY) lose(L, "Never got the quote");
          else if (L.col === 2) {
            if (sc.crm && !L.followed && t >= L.followAt) { L.followed = true; autoT.textContent = `Auto follow-up sent to ${L.name}`; k.log(`Automatic follow-up sent to ${L.name}`); }
            if (t >= L.decideAt) {
              if (k.rnd() < (L.followed ? 0.6 : 0.2)) { L.col = 3; L.touched = t; won.add(t); k.log(`${L.name} said yes · ${L.job}`); }
              else { L.fair = L.followed; lose(L, L.followed ? "Picked another quote" : "Went quiet, nobody called back"); }
              quotes.add(t, L.followed ? 1 : 0);
            }
          }
        }
        for (const s of staff) {
          if (s.task && t >= s.task.end) {
            const { L, kind } = s.task; L.by = null; s.task = null; L.touched = t;
            if (kind === "reply") { L.col = 1; k.log(`Replied to ${L.name}`); }
            else if (kind === "quote") { L.col = 2; L.followAt = t + DAY; L.decideAt = t + k.range(1.3, 4) * DAY; k.log(`Quote sent to ${L.name} · ${L.job}`); }
            else { L.followed = true; k.log(`Followed up with ${L.name}`); }
          }
          if (!s.task && onDuty(s)) {
            const next = tasks()[0];
            if (next) { next.L.by = s; s.task = Object.assign(next, { start: t, end: t + next.h }); }
          }
        }
        leads = leads.filter(L => {
          const gone = (L.dead && t - L.deadAt > 1.2) || (L.col === 3 && t - L.touched > 3 * DAY);
          if (gone && L.node) L.node.remove();
          return !gone;
        });
      }

      function render() {
        const per = [0, 0, 0, 0];
        const lerp = 0.12;
        for (const L of leads) {
          const c = L.col, n = per[c]++;
          if (!L.node) L.node = cardNode(L);
          const show = n < 7;
          const tx = COLX[c] + 12, ty = TOP + 42 + Math.min(n, 6) * 48;
          L.x += (tx - L.x) * lerp; L.y += (ty - L.y) * lerp;
          if (snap) { L.x = tx; L.y = ty; }
          L.node.setAttribute("transform", `translate(${L.x.toFixed(1)},${L.y.toFixed(1)})`);
          L.node.style.display = show ? "" : "none";
          const age = (t - L.touched) / DAY, hot = c < 3 && !L.dead && age > (c === 2 ? 2 : 0.6);
          L.node.bg.setAttribute("fill", L.dead ? "#ffd9d4" : c === 3 ? "#e3f6e8" : hot ? "#fbecd9" : "#fbfaf7");
          L.node.setAttribute("opacity", L.dead ? Math.max(0, 1 - (t - L.deadAt) / 1.2).toFixed(2) : 1);
          const hrs = Math.round((t - L.touched) * 1) ;
          L.node.age.textContent = c === 3 ? "WON" : L.dead ? "LOST" : hrs < DAY ? `${hrs}h` : `${Math.floor((t - L.touched) / DAY)}d`;
          L.node.age.setAttribute("fill", c === 3 ? "#1f9d55" : L.dead ? "#d14343" : hot ? "#b56a2a" : "#6e6e73");
          L.node.ring.setAttribute("opacity", L.by ? (0.6 + 0.4 * Math.sin(k.rt * 6)).toFixed(2) : 0);
          k.show(L.node.who, !!L.by);
          if (L.by) L.node.whoT.textContent = L.by.i ? "S" : "O";
          k.show(L.node.bell, sc.crm && c === 2 && !L.followed);
        }
        snap = false;
        per.forEach((n, i) => { heads[i].textContent = i === 3 ? `${won.count(t)} this month` : String(n); more[i].textContent = n > 7 ? `+${n - 7} more` : ""; });
        staff.forEach(s => {
          const c = crew[s.i];
          let st = onDuty(s) ? "Free" : s.i === 0 ? "Running the business" : "Off until 1:30";
          if (s.task) st = { reply: "Replying to ", quote: "Writing a quote for ", follow: "Following up with " }[s.task.kind] + s.task.L.name;
          c.st.textContent = st;
        });
      }

      return {
        reset, step, render,
        clock() { const d = Math.floor(t / DAY), m = 540 + Math.floor((t % DAY) * 60), h = Math.floor(m / 60); return `${["Mon", "Tue", "Wed", "Thu", "Fri"][d % 5]} · ${h > 12 ? h - 12 : h}:${String(m % 60).padStart(2, "0")} ${h >= 12 ? "p.m." : "a.m."}`; },
        kpis: () => [Math.round(won.rate(t, MONTH)), Math.round(lost.rate(t, MONTH)), Math.round(quotes.mean(t) * 100)],
      };
    },
  });

  const start = () => document.querySelectorAll("[data-twin]").forEach(mount);
  window.CopperwoodTwins = { mount, start };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
