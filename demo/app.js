{
const $ = (id) => document.getElementById(id);
const sum = (list) => list.reduce((a, b) => a + b, 0);
const number = (value) => value.toLocaleString("en-US");
const listed = (names) => new Intl.ListFormat("en", { type: "conjunction" }).format(names);
const count = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const COLORS = ["var(--a)", "var(--b)", "var(--c)", "var(--d)", "var(--e)"];

// ---------- Example data and the state people can change ----------

const DEPOT = { x: 5, y: 5 };
const STOPS = [[1, 8, 3], [2, 2, 4], [4, 9, 2], [6, 1, 3], [9, 3, 4], [8, 8, 3], [3, 6, 2], [7, 4, 2], [9, 6, 3], [1, 4, 3]]
  .map(([x, y, parcels]) => ({ x, y, parcels }));
const letter = (i) => "ABCDEFGHIJ"[i];

const NETWORKS = {
  example: {
    nodes: { s: [50, 210], 1: [220, 60], 2: [220, 360], 3: [460, 60], 4: [460, 360], t: [630, 210] },
    edges: [["s", "1", 10], ["s", "2", 10], ["1", "2", 2], ["1", "3", 4], ["1", "4", 8], ["2", "4", 9], ["3", "2", 6], ["3", "t", 10], ["4", "t", 10]],
  },
  undo: {
    nodes: { s: [50, 210], a: [220, 60], b: [460, 360], c: [130, 360], d: [295, 360], e: [385, 60], f: [545, 60], t: [630, 210] },
    edges: [["s", "a", 1], ["a", "b", 1], ["b", "t", 1], ["s", "c", 1], ["c", "d", 1], ["d", "b", 1], ["a", "e", 1], ["e", "f", 1], ["f", "t", 1]],
  },
};

const DRIVERS = [[25, 30], [18, 15], [12, 10], [8, 5]].map(([points, cost]) => ({ points, cost }));

const DEPOTS = ["North", "South"];
const RATES = [[15, 20, 25], [10, 30, 15]];
const NEEDS = [300, 200, 350];

const FUNDS = [
  { name: "S&amp;P 500 ETF", gain: 10, risk: 6 },
  { name: "Emerging markets", gain: 14, risk: 8 },
  { name: "Bonds", gain: 5, risk: 2 },
];

const SITES = [["North", [1, 2, 3]], ["Centre", [2, 3, 4, 5, 6]], ["South", [4, 5, 6]], ["East", [3, 6, 7]], ["West", [1, 4, 7]]];
const AREAS = [1, 2, 3, 4, 5, 6, 7];

const PEOPLE = ["Ada", "Can", "Deniz", "Ece", "Mert", "Zeynep"];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const SHIFTS = ["Morning", "Evening", "Night"];
const WISHES = [[5, 6], [2], [5], [0, 1], [5], [4]];
const wishTable = () => WISHES.map((days) => DAYS.map((_, day) => days.includes(day)));

const fresh = {
  routes: () => ({ capacity: 12, vans: 3, stops: STOPS.map((stop) => ({ ...stop })), mine: [[]], show: "nearest" }),
  flow: () => ({ network: "example", caps: NETWORKS.example.edges.map((edge) => edge[2]), step: 1, edge: 8 }),
  team: () => ({ budget: 45, size: 2, mine: [3, 1] }),
  transport: () => ({ stock: [500, 400], north: [300, 200, 0], show: "mine" }),
  portfolio: () => ({ limit: 5.5, share: 50, mine: [40, 20] }),
  coverage: () => ({ costs: [45, 45, 40, 25, 35], open: [3] }),
  shifts: () => ({ off: wishTable(), need: [2, 1, 1], nights: 2 }),
};
let state = Object.fromEntries(Object.entries(fresh).map(([id, make]) => [id, make()]));

// ---------- Small pieces of interface ----------

const slider = (id, label, min, max, step = 1) =>
  `<label class="slide" for="${id}"><span>${label}</span><output id="${id}-out" for="${id}"></output>
   <input type="range" id="${id}" min="${min}" max="${max}" step="${step}"></label>`;
const setSlider = (id, value, text = value) => {
  $(id).value = value;
  $(id + "-out").textContent = text;
};
const onSlide = (id, change) => $(id).addEventListener("input", (event) => { change(Number(event.target.value)); draw(); });
const onClick = (id, change) => $(id).addEventListener("click", () => { change(); draw(); });
const toggle = (id, options) => `<div class="row" id="${id}">${options.map(([value, text]) =>
  `<button type="button" data-value="${value}">${text}</button>`).join("")}</div>`;
const onToggle = (id, change) => $(id).addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (button) { change(button.dataset.value); draw(); }
});
const setToggle = (id, value) => {
  for (const button of $(id).children) button.setAttribute("aria-pressed", button.dataset.value === value);
};
// rows: [label, value, text, is it the best answer?]
const bars = (id, rows) => {
  const top = Math.max(1, ...rows.map((row) => row[1]));
  $(id).innerHTML = rows.map(([label, value, text, best]) =>
    `<div class="bar${best ? " best" : ""}"><span>${label}</span><span>${text}</span><i style="width:${100 * value / top}%"></i></div>`).join("");
};
const redraw = (box, html) => {
  const focus = box.contains(document.activeElement) ? document.activeElement.dataset.key : null;
  box.innerHTML = html;
  if (focus) box.querySelector(`[data-key="${focus}"]`)?.focus();
};
// Pictures shrink on small screens, so draw their labels and buttons larger there.
const zoom = (id) => {
  const svg = $(id);
  const size = svg.viewBox.baseVal;
  const scale = Math.min(svg.clientWidth / size.width, svg.clientHeight / size.height) || 1;
  const z = Math.min(1.65, Math.max(1, 0.85 / scale));
  svg.style.setProperty("--z", z);
  return { z, scale };
};
const pressed = (event) => event.key === "Enter" || event.key === " ";

// ---------- The seven problems ----------

const views = {
  routes: {
    tab: "Delivery routes",
    title: "Which van visits whom?",
    lead: "Every customer needs their parcels, and every van starts and ends at the depot. Keep the total distance as short as you can. Tap customers in order to build routes, and drag them to move them.",
    board: `<svg id="map" viewBox="0 0 620 620" role="group" aria-label="Map with the depot and ten customers"></svg>`,
    side: `${toggle("routes-show", [["mine", "My routes"], ["nearest", "Nearest first"], ["best", "Best routes"]])}
      <p class="say" id="routes-say" aria-live="polite"></p>
      <div id="routes-bars"></div>
      <ul class="key" id="routes-key"></ul>
      <div class="sliders">${slider("routes-capacity", "Parcels per van", 6, 20)}${slider("routes-vans", "Vans", 1, 4)}</div>
      <div class="row"><button type="button" id="routes-undo">Undo stop</button><button type="button" id="routes-clear">Clear my routes</button></div>`,
    how: [
      ["The simple rule", "Nearest customer first always drives to the closest customer who still fits in the van. It is quick, but leaves awkward customers for the end."],
      ["The best answer", "The page finds the shortest loop for every group of customers one van can serve, then the best way to split all ten into such groups."],
      ["In Python", "The vehicle_routing folder solves it as constraint programming: one yes/no decision for every possible drive between two places, solved with OR-Tools CP-SAT."],
    ],
    start() {
      const map = $("map");
      const spot = (event) => {
        // The drawing can be narrower than its box, so let the browser convert.
        const at = new DOMPoint(event.clientX, event.clientY).matrixTransform(map.getScreenCTM().inverse());
        const limit = (value) => Math.min(10, Math.max(0, Math.round(value)));
        return {
          x: limit((at.x - 30) / 56),
          y: limit((590 - at.y) / 56),
        };
      };
      const move = (i, to) => {
        const { stops } = state.routes;
        const taken = [DEPOT, ...stops.filter((_, k) => k !== i)].some((place) => place.x === to.x && place.y === to.y);
        const inside = to.x >= 0 && to.x <= 10 && to.y >= 0 && to.y <= 10;
        if (taken || !inside || (stops[i].x === to.x && stops[i].y === to.y)) return false;
        Object.assign(stops[i], to);
        draw();
        return true;
      };
      const tap = (i) => {
        const s = state.routes;
        s.show = "mine";
        const current = s.mine.at(-1);
        if (i === "depot") {
          if (current.length && s.mine.length < s.vans) s.mine.push([]);
        } else if (current.at(-1) === i) {
          current.pop();
        } else if (!s.mine.flat().includes(i)) {
          const load = sum(current.map((k) => s.stops[k].parcels)) + s.stops[i].parcels;
          if (load <= s.capacity) current.push(i);
          else {
            this.note = `<b>${letter(i)} does not fit.</b> ${s.mine.length < s.vans ? "Tap the depot to send the next van." : "That was the last van."}`;
          }
        }
        draw();
      };
      let drag = null;
      map.addEventListener("pointerdown", (event) => {
        if (!event.target.closest("[data-key]")) return;
        // Touch areas overlap on small screens, so take the place nearest to the finger.
        const at = new DOMPoint(event.clientX, event.clientY).matrixTransform(map.getScreenCTM().inverse());
        const away = (place) => Math.hypot(30 + place.x * 56 - at.x, 590 - place.y * 56 - at.y);
        const { stops } = state.routes;
        const near = stops.reduce((best, stop, i) => (away(stop) < away(stops[best]) ? i : best), 0);
        drag = { key: away(DEPOT) < away(stops[near]) ? "depot" : String(near), moved: false };
        map.setPointerCapture(event.pointerId);
      });
      map.addEventListener("pointermove", (event) => {
        if (drag && drag.key !== "depot" && move(Number(drag.key), spot(event))) drag.moved = true;
      });
      map.addEventListener("pointerup", () => {
        if (drag && !drag.moved) tap(drag.key === "depot" ? "depot" : Number(drag.key));
        drag = null;
      });
      map.addEventListener("pointercancel", () => { drag = null; });
      map.addEventListener("keydown", (event) => {
        const key = event.target.dataset.key;
        if (key === undefined) return;
        const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key];
        if (pressed(event)) tap(key === "depot" ? "depot" : Number(key));
        else if (way && key !== "depot") move(Number(key), { x: state.routes.stops[key].x + way[0], y: state.routes.stops[key].y + way[1] });
        else return;
        event.preventDefault();
      });
      onToggle("routes-show", (value) => { state.routes.show = value; });
      onSlide("routes-capacity", (value) => { state.routes.capacity = value; });
      onSlide("routes-vans", (value) => {
        state.routes.vans = value;
        state.routes.mine = state.routes.mine.slice(0, value);
      });
      onClick("routes-undo", () => {
        const { mine } = state.routes;
        if (!mine.at(-1).length && mine.length > 1) mine.pop();
        mine.at(-1).pop();
      });
      onClick("routes-clear", () => { state.routes.mine = [[]]; state.routes.show = "mine"; });
    },
    draw() {
      const s = state.routes;
      const best = Solvers.bestRoutes(DEPOT, s.stops, s.vans, s.capacity);
      const nearest = Solvers.nearestRoutes(DEPOT, s.stops, s.capacity);
      const mine = { routes: s.mine, total: sum(s.mine.map((route) => Solvers.routeLength(DEPOT, s.stops, route))) };
      const load = (route) => sum(route.map((i) => s.stops[i].parcels));
      const overloaded = s.mine.findIndex((route) => load(route) > s.capacity);
      const visited = s.mine.flat().length;
      const done = visited === s.stops.length && overloaded < 0;
      const shown = (s.show === "mine" ? mine : s.show === "best" ? best : nearest)?.routes ?? [];

      const { z, scale } = zoom("map");
      const reach = Math.max(28, 22 / scale);
      const px = (place) => [30 + place.x * 56, 590 - place.y * 56];
      const streets = Array.from({ length: 11 }, (_, i) =>
        `<path d="M${30 + i * 56} 30V590M30 ${30 + i * 56}H590" stroke="var(--line)" stroke-width="2"/>`).join("");
      const lines = shown.map((route, v) => {
        if (!route.length) return "";
        const open = s.show === "mine" && v === s.mine.length - 1 && !done;
        const places = [DEPOT, ...route.map((i) => s.stops[i]), ...(open ? [] : [DEPOT])].map(px);
        const shift = (v - 1) * 7;
        const path = places.map(([x, y], k) => (k ? `H${x + shift}V${y + shift}` : `M${x + shift} ${y + shift}`)).join("");
        return `<path d="${path}" fill="none" stroke="${COLORS[v % 5]}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>`;
      }).join("");
      const vanOf = (i) => shown.findIndex((route) => route.includes(i));
      const stops = s.stops.map((stop, i) => {
        const [x, y] = px(stop);
        const van = vanOf(i);
        return `<g class="stop" data-key="${i}" tabindex="0" role="button" aria-label="Customer ${letter(i)}, ${count(stop.parcels, "parcel")}">
          <circle cx="${x}" cy="${y}" r="${reach}" fill="transparent"/>
          <circle cx="${x}" cy="${y}" r="${15 + z * 2 + (z - 1) * 10}" fill="var(--bg)" stroke="${van < 0 ? "var(--ink)" : COLORS[van % 5]}" stroke-width="4"/>
          <text x="${x}" y="${y + 6 * z}" text-anchor="middle">${letter(i)}</text>
          <circle cx="${x + 17 * z}" cy="${y - 16 * z}" r="${10 * z}" fill="var(--ink)"/>
          <text x="${x + 17 * z}" y="${y - 16 * z + 5 * z}" text-anchor="middle" style="fill:var(--bg);font-size:calc(14px * var(--z))">${stop.parcels}</text></g>`;
      }).join("");
      const [dx, dy] = px(DEPOT);
      redraw($("map"), `${streets}${lines}
        <g class="depot" data-key="depot" tabindex="0" role="button" aria-label="Depot, send the next van">
          <rect x="${dx - 32 * z}" y="${dy - 18 * z}" width="${64 * z}" height="${36 * z}" rx="6" fill="var(--sign)" stroke="#141414" stroke-width="3"/>
          <text x="${dx}" y="${dy + 6 * z}" text-anchor="middle" style="fill:#141414">Depot</text></g>${stops}`);

      setToggle("routes-show", s.show);
      setSlider("routes-capacity", s.capacity);
      setSlider("routes-vans", s.vans);
      $("routes-undo").disabled = s.show !== "mine" || !visited;
      $("routes-key").innerHTML = shown.map((route, v) => (route.length
        ? `<li style="--k:${COLORS[v % 5]}">${route.map(letter).join(", ")}: ${count(load(route), "parcel")}</li>` : "")).join("");

      const extra = nearest && nearest.routes.length > s.vans;
      bars("routes-bars", [
        ["My routes", mine.total, done ? `${mine.total} blocks` : `${mine.total} so far`],
        ...(nearest ? [["Nearest first", nearest.total, `${nearest.total} blocks${extra ? `, ${nearest.routes.length} vans` : ""}`]] : []),
        ...(best ? [["Best possible", best.total, `${best.total} blocks`, true]] : []),
      ]);

      let say;
      if (this.note) say = this.note;
      else if (!best) say = `<b>No plan works.</b> There are ${sum(s.stops.map((stop) => stop.parcels))} parcels, and they cannot be split over ${count(s.vans, "van")} of ${s.capacity}.`;
      else if (s.show === "nearest") {
        const gap = nearest.total - best.total;
        say = extra ? `<b>This rule needs ${nearest.routes.length} vans,</b> but you have ${s.vans}.`
          : gap > 0 ? `Always driving to the nearest customer is <b>${count(gap, "block")} longer</b> than the best plan. Can you beat it?`
            : "This time the simple rule finds a best plan. Drag a customer to break it.";
      } else if (s.show === "best") say = `<b>No plan is shorter than ${best.total} blocks.</b> Drag a customer and the routes update.`;
      else if (overloaded >= 0) say = `<b>Van ${overloaded + 1} is overloaded.</b> Remove a stop or raise the limit.`;
      else if (done) {
        const gap = mine.total - best.total;
        say = gap ? `Everyone is served. <b>${count(gap, "block")} longer</b> than the best plan.` : "<b>You found a best plan.</b>";
      } else if (!visited) say = "Tap the first customer for van 1. The small numbers are parcels.";
      else say = `Van ${s.mine.length} carries ${load(s.mine.at(-1))} of ${s.capacity}. Tap the next customer${s.mine.length < s.vans ? ", or the depot to send the next van" : ""}.`;
      this.note = null;
      $("routes-say").innerHTML = say;
    },
  },

  flow: {
    tab: "Maximum flow",
    title: "How much gets through?",
    lead: "Each connection carries a limited amount from s to t. Step through the Ford-Fulkerson algorithm, then change a connection and see whether it helps.",
    board: `<svg id="net" viewBox="0 0 680 420" role="group" aria-label="Network from s to t"></svg>`,
    side: `${toggle("flow-network", [["example", "Example network"], ["undo", "Undoing a choice"]])}
      <div class="row"><button type="button" class="main" id="flow-next">Next step</button><button type="button" id="flow-back">Back</button><button type="button" id="flow-end">Skip to the end</button></div>
      <p class="say" id="flow-say" aria-live="polite"></p>
      <div id="flow-bars"></div>
      <label class="slide" for="flow-edge"><span>Connection to change</span><select id="flow-edge" style="grid-column:1/-1;margin-top:6px"></select></label>
      <div class="sliders">${slider("flow-cap", "Its capacity", 0, 20)}</div>`,
    how: [
      ["Find a path, fill it", "Find a path from s to t with spare capacity, send as much as its tightest connection allows, and repeat until no path is left."],
      ["Undoing", "A later path may send flow back along a connection that an earlier path used. The second network shows why: without undoing, it would stop at 1 instead of 2."],
      ["In Python", "The maximum_flow folder has the same algorithm, written without a graph library. NetworkX checks its results on 500 random networks."],
    ],
    start() {
      const steps = () => this.solve().steps.length;
      onToggle("flow-network", (network) => {
        state.flow = { network, caps: NETWORKS[network].edges.map((edge) => edge[2]), step: 0, edge: network === "undo" ? 1 : 8 };
      });
      onClick("flow-next", () => { state.flow.step = state.flow.step > steps() ? 0 : state.flow.step + 1; });
      onClick("flow-back", () => { state.flow.step = Math.max(0, state.flow.step - 1); });
      onClick("flow-end", () => { state.flow.step = steps() + 1; });
      $("flow-edge").addEventListener("change", (event) => { state.flow.edge = Number(event.target.value); draw(); });
      onSlide("flow-cap", (value) => { state.flow.caps[state.flow.edge] = value; state.flow.step = steps() + 1; });
      const choose = (event) => {
        const edge = event.target.closest(".edge");
        if (edge) { state.flow.edge = Number(edge.dataset.key); draw(); }
      };
      $("net").addEventListener("click", choose);
      $("net").addEventListener("keydown", (event) => { if (pressed(event)) { event.preventDefault(); choose(event); } });
    },
    solve() {
      const { network, caps } = state.flow;
      return Solvers.maxFlow(NETWORKS[network].edges.map(([from, to], i) => ({ from, to, cap: caps[i] })), "s", "t");
    },
    draw() {
      const s = state.flow;
      const { nodes, edges } = NETWORKS[s.network];
      const result = this.solve();
      const last = result.steps.length + 1;
      s.step = Math.min(s.step, last);
      const finished = s.step === last;
      const step = finished ? null : result.steps[s.step - 1];
      const flow = s.step ? result.steps[Math.min(s.step, result.steps.length) - 1]?.flow ?? edges.map(() => 0) : edges.map(() => 0);
      const total = sum(result.steps.slice(0, s.step).map((each) => each.amount));

      const { z } = zoom("net");
      const drawn = edges.map(([from, to], i) => {
        const [x1, y1] = nodes[from];
        const [x2, y2] = nodes[to];
        const length = Math.hypot(x2 - x1, y2 - y1);
        const [ux, uy] = [(x2 - x1) / length, (y2 - y1) / length];
        const link = step?.links.find((each) => each.i === i);
        const cut = finished && result.cut.includes(i);
        const color = cut ? "var(--a)" : link ? "var(--b)" : flow[i] ? "var(--ink)" : "var(--soft)";
        const width = link || cut ? 7 : flow[i] ? 4 : 2;
        const [ex, ey] = [x2 - ux * 25, y2 - uy * 25];
        const at = x1 === x2 ? 0.55 : length > 240 ? 0.3 : 0.5;
        const [lx, ly] = [x1 + (x2 - x1) * at, y1 + (y2 - y1) * at];
        return `<g class="edge" data-key="${i}" tabindex="0" role="button" aria-label="Connection ${from} to ${to}, ${flow[i]} of ${s.caps[i]}">
          <path d="M${x1} ${y1}L${x2} ${y2}" stroke="transparent" stroke-width="30"/>
          <path d="M${x1 + ux * 22} ${y1 + uy * 22}L${ex - ux * 14} ${ey - uy * 14}" stroke="${color}" stroke-width="${width}" ${link?.back ? 'stroke-dasharray="10 8"' : ""}/>
          <path d="M${ex} ${ey}L${ex - ux * 18 - uy * 9} ${ey - uy * 18 + ux * 9}L${ex - ux * 18 + uy * 9} ${ey - uy * 18 - ux * 9}Z" fill="${color}"/>
          <rect x="${lx - 27 * z}" y="${ly - 14 * z}" width="${54 * z}" height="${28 * z}" rx="6" fill="var(--bg)" stroke="${i === s.edge ? "var(--ink)" : "var(--line)"}" stroke-width="${i === s.edge ? 3 : 1}"/>
          <text x="${lx}" y="${ly + 6 * z}" text-anchor="middle">${flow[i]}/${s.caps[i]}</text></g>`;
      }).join("");
      const circles = Object.entries(nodes).map(([name, [x, y]]) => {
        const end = name === "s" || name === "t";
        return `<circle cx="${x}" cy="${y}" r="22" fill="${end ? "var(--sign)" : "var(--ink)"}" stroke="#141414" stroke-width="${end ? 3 : 0}"/>
          <text x="${x}" y="${y + 6 * z}" text-anchor="middle" style="fill:${end ? "#141414" : "var(--bg)"}">${name}</text>`;
      }).join("");
      redraw($("net"), drawn + circles);

      setToggle("flow-network", s.network);
      $("flow-next").textContent = finished ? "Start over" : "Next step";
      $("flow-back").disabled = !s.step;
      $("flow-end").disabled = finished;
      $("flow-edge").innerHTML = edges.map(([from, to], i) => `<option value="${i}">${from} → ${to}</option>`).join("");
      $("flow-edge").value = s.edge;
      setSlider("flow-cap", s.caps[s.edge]);
      bars("flow-bars", [["Sent so far", total, `${total}`], ["Best possible", result.total, `${result.total}`, true]]);

      let say = "Nothing is sent yet. Press Next step to find the first path.";
      if (finished) {
        const names = result.cut.map((i) => `${edges[i][0]} → ${edges[i][1]}`);
        say = result.total
          ? `<b>No path is left, so ${result.total} is the maximum.</b> The red connections (${listed(names)}) are a bottleneck: everything must cross one of them, and all are full.`
          : "<b>Nothing can get through.</b> Raise the capacity of a red connection.";
      } else if (step) {
        const back = step.links.filter((link) => link.back).map((link) => `${edges[link.i][0]} → ${edges[link.i][1]}`);
        say = `<b>Step ${s.step}: ${step.path.join(" → ")}</b> sends ${step.amount}, all its tightest connection can take.` +
          (back.length ? ` It undoes ${step.amount} on ${listed(back)} (dashed), which an earlier path used.` : "");
      }
      $("flow-say").innerHTML = say;
    },
  },

  team: {
    tab: "Team selection",
    title: "Who makes the team?",
    lead: "Sign the drivers with the most expected points without going over the budget or the team size. Tap drivers to sign or release them.",
    board: `<div class="pick" id="team-pick"></div><div class="money"><b id="team-money"></b><div id="team-spent"></div></div>`,
    side: `<p class="say" id="team-say" aria-live="polite"></p><div id="team-bars"></div>
      <div class="sliders">${slider("team-budget", "Budget", 5, 60, 5)}${slider("team-size", "Most drivers allowed", 1, 4)}</div>
      <button type="button" id="team-best">Show the best team</button>`,
    how: [
      ["The simple rule", "Value for money signs the driver with the most points per dollar first. With few places, it can leave much of the budget unused."],
      ["The best answer", "Dynamic programming keeps a table with the best team for every size and every amount of money, and adds the drivers to it one by one."],
      ["In Python", "The team_selection folder has the same algorithm and compares it with trying every possible team in 500 random cases."],
    ],
    start() {
      $("team-pick").innerHTML = DRIVERS.map((driver, i) => `<button type="button" data-i="${i}"><span>Driver ${i + 1}</span>
        <i style="width:${driver.points * 4}%"></i><span>${driver.points} points, $${driver.cost}M</span></button>`).join("");
      $("team-pick").addEventListener("click", (event) => {
        const button = event.target.closest("button");
        if (!button) return;
        const i = Number(button.dataset.i);
        const { mine } = state.team;
        state.team.mine = mine.includes(i) ? mine.filter((k) => k !== i) : [...mine, i];
        draw();
      });
      onSlide("team-budget", (value) => { state.team.budget = value; });
      onSlide("team-size", (value) => { state.team.size = value; });
      onClick("team-best", () => { state.team.mine = Solvers.bestTeam(DRIVERS, state.team.budget, state.team.size).team; });
    },
    draw() {
      const s = state.team;
      const best = Solvers.bestTeam(DRIVERS, s.budget, s.size);
      const simple = Solvers.teamByValue(DRIVERS, s.budget, s.size);
      const cost = sum(s.mine.map((i) => DRIVERS[i].cost));
      const points = sum(s.mine.map((i) => DRIVERS[i].points));
      const allowed = cost <= s.budget && s.mine.length <= s.size;
      for (const button of $("team-pick").children) button.setAttribute("aria-pressed", s.mine.includes(Number(button.dataset.i)));
      $("team-money").textContent = `$${cost}M of $${s.budget}M spent`;
      $("team-spent").innerHTML = s.mine.map((i) => `<i style="width:${100 * DRIVERS[i].cost / Math.max(cost, s.budget)}%">${i + 1}</i>`).join("");
      setSlider("team-budget", s.budget, `$${s.budget}M`);
      setSlider("team-size", s.size);
      bars("team-bars", [
        ["My team", points, allowed ? `${points} points` : `${points}, not allowed`],
        ["Value for money", simple.points, `${simple.points} points`],
        ["Best possible", best.points, `${best.points} points`, true],
      ]);
      $("team-say").innerHTML = cost > s.budget ? `<b>$${cost - s.budget}M over budget.</b> Release a driver.`
        : s.mine.length > s.size ? `<b>Too many drivers.</b> You may sign ${s.size}.`
          : points === best.points ? "<b>No allowed team scores more.</b> Change the budget and try again."
            : `You are <b>${count(best.points - points, "point")}</b> short of the best team.`;
    },
  },

  transport: {
    tab: "Transportation",
    title: "Which depot supplies which site?",
    lead: "Two depots supply three building sites, and every route has its own price per unit. Move the sliders to share the work, and find the cheapest plan.",
    board: `<svg id="lanes" viewBox="0 0 680 430" role="img" aria-label="Units sent from each depot to each site"></svg>`,
    side: `${toggle("transport-show", [["mine", "My plan"], ["best", "Cheapest plan"]])}
      <p class="say" id="transport-say" aria-live="polite"></p><div id="transport-bars"></div>
      <div class="sliders"><h3>Units sent from North</h3>${NEEDS.map((need, i) => slider(`transport-${i}`, `Site ${i + 1}`, 0, need, 10)).join("")}</div>
      <div class="sliders"><h3>Stock</h3>${DEPOTS.map((name, i) => slider(`stock-${i}`, name, 0, 800, 10)).join("")}</div>`,
    how: [
      ["Not just the cheapest route", "South is cheaper for Site 1 but has limited stock. Its units save more at Site 3, so North has to help out."],
      ["What is more stock worth?", "The saving from one extra unit is called the shadow price. It is zero for a depot that still has units left."],
      ["In Python", "The transportation folder solves it as a linear program with OR-Tools GLOP, which also gives the shadow prices."],
    ],
    start() {
      onToggle("transport-show", (value) => { state.transport.show = value; });
      NEEDS.forEach((_, i) => onSlide(`transport-${i}`, (value) => { state.transport.north[i] = value; state.transport.show = "mine"; }));
      DEPOTS.forEach((_, i) => onSlide(`stock-${i}`, (value) => { state.transport.stock[i] = value; }));
    },
    draw() {
      const s = state.transport;
      const best = Solvers.transport(RATES, s.stock, NEEDS);
      const mine = [s.north, NEEDS.map((need, i) => need - s.north[i])];
      const cost = sum(mine.flatMap((row, d) => row.map((units, i) => units * RATES[d][i])));
      const over = [0, 1].find((d) => sum(mine[d]) > s.stock[d]);
      const plan = s.show === "best" && best ? best.plan : mine;

      const { z } = zoom("lanes");
      const depotAt = [115, 315];
      const siteAt = [70, 215, 360];
      let lanes = "";
      let labels = "";
      plan.forEach((row, d) => row.forEach((units, i) => {
        const [y1, y2] = [depotAt[d] + (i - 1) * 24, siteAt[i] + (d - 0.5) * 28];
        const width = units ? Math.max(3, units / 9) : 2;
        lanes += `<path d="M130 ${y1}C300 ${y1} 370 ${y2} 540 ${y2}" fill="none" stroke="${units ? COLORS[d] : "var(--line)"}" stroke-width="${width}" ${units ? 'stroke-opacity=".8"' : 'stroke-dasharray="5 6"'}/>`;
        const x = d ? 410 : 270;
        const t = d ? 0.62 : 0.37;
        const y = y1 + (y2 - y1) * (3 * t * t - 2 * t ** 3);
        if (units) labels += `<rect x="${x - 42 * z}" y="${y - 13 * z}" width="${84 * z}" height="${26 * z}" rx="6" fill="var(--bg)"/><text x="${x}" y="${y + 5 * z}" text-anchor="middle" style="font-size:calc(15px * var(--z))">${units} × $${RATES[d][i]}</text>`;
      }));
      const boxes = DEPOTS.map((name, d) => `<rect x="2" y="${depotAt[d] - 50}" width="138" height="100" rx="8" fill="${COLORS[d]}"/>
        <text x="71" y="${depotAt[d] - 4}" text-anchor="middle" style="fill:var(--bg);font-size:calc(19px * var(--z))">${name}</text>
        <text x="71" y="${depotAt[d] + 20 * z}" text-anchor="middle" style="fill:var(--bg);font-size:calc(15px * var(--z))">${sum(plan[d])} of ${s.stock[d]}</text>`).join("") +
        NEEDS.map((need, i) => `<rect x="540" y="${siteAt[i] - 36}" width="130" height="72" rx="8" fill="var(--sign)" stroke="#141414" stroke-width="2"/>
        <text x="605" y="${siteAt[i] - 3}" text-anchor="middle" style="fill:#141414;font-size:calc(19px * var(--z))">Site ${i + 1}</text>
        <text x="605" y="${siteAt[i] + 18 * z}" text-anchor="middle" style="fill:#141414;font-size:calc(15px * var(--z))">needs ${need}</text>`).join("");
      $("lanes").innerHTML = lanes + boxes + labels;

      setToggle("transport-show", s.show);
      NEEDS.forEach((_, i) => setSlider(`transport-${i}`, s.north[i]));
      DEPOTS.forEach((_, i) => setSlider(`stock-${i}`, s.stock[i]));
      bars("transport-bars", [
        ["My plan", cost, over === undefined ? `$${number(cost)}` : "not enough stock"],
        ...(best ? [["Cheapest possible", best.total, `$${number(best.total)}`, true]] : []),
      ]);
      let say;
      if (!best) say = `<b>There is not enough stock.</b> The sites need ${sum(NEEDS)} units and the depots have ${sum(s.stock)}.`;
      else if (s.show === "best") {
        const saving = [0, 1].map((d) => best.total - Solvers.transport(RATES, s.stock.map((units, k) => units + (k === d)), NEEDS).total);
        say = `One more unit of stock would save <b>$${saving[0]} at North</b> and <b>$${saving[1]} at South</b>.`;
      } else if (over !== undefined) say = `<b>${DEPOTS[over]} is ${sum(mine[over]) - s.stock[over]} units short.</b> Move work to the other depot.`;
      else say = cost === best.total ? "<b>No plan is cheaper.</b> Change the stock and try again." : `Your plan works, but costs <b>$${number(cost - best.total)} more</b> than the cheapest one.`;
      $("transport-say").innerHTML = say;
    },
  },

  portfolio: {
    tab: "Portfolio",
    title: "How much return for how much risk?",
    lead: "Split money between three funds. The line shows the highest expected return for every risk limit. Get your mix as close to it as you can.",
    board: `<svg id="curve" viewBox="0 0 680 420" role="img" aria-label="Highest expected return for each risk limit"></svg><div id="mixes"></div>`,
    side: `<p class="say" id="portfolio-say" aria-live="polite"></p><div id="portfolio-bars"></div>
      <div class="sliders"><h3>My mix</h3>${slider("mix-0", FUNDS[0].name, 0, 100, 0.5)}${slider("mix-1", FUNDS[1].name, 0, 100, 0.5)}
      <label class="slide"><span>Bonds (the rest)</span><output id="mix-2-out"></output></label></div>
      <div class="sliders"><h3>Rules</h3>${slider("mix-limit", "Highest average risk score", 2, 8, 0.1)}${slider("mix-share", "Most in one fund", 35, 100, 5)}</div>
      <button type="button" id="mix-best">Show the best mix</button>`,
    how: [
      ["A trade-off", "Emerging markets return the most but carry the most risk. Bonds lower the average risk, so they make room for more of it."],
      ["Why the line bends", "At each bend a fund reaches its maximum or drops out. After that, extra risk brings less extra return."],
      ["In Python", "The portfolio folder solves it as a linear program with OR-Tools GLOP. Averaging risk scores ignores that funds can fall together."],
    ],
    start() {
      [0, 1].forEach((i) => onSlide(`mix-${i}`, (value) => {
        state.portfolio.mine[i] = value;
        state.portfolio.mine[1 - i] = Math.min(state.portfolio.mine[1 - i], 100 - value);
      }));
      onSlide("mix-limit", (value) => { state.portfolio.limit = value; });
      onSlide("mix-share", (value) => { state.portfolio.share = value; });
      onClick("mix-best", () => {
        const best = Solvers.bestMix(FUNDS, state.portfolio.limit, state.portfolio.share / 100);
        if (best) state.portfolio.mine = [best.mix[0] * 100, best.mix[1] * 100];
      });
    },
    draw() {
      const s = state.portfolio;
      const share = s.share / 100;
      const best = Solvers.bestMix(FUNDS, s.limit, share);
      const mix = [s.mine[0], s.mine[1], 100 - s.mine[0] - s.mine[1]].map((part) => Math.max(0, part) / 100);
      const gain = sum(mix.map((part, i) => part * FUNDS[i].gain));
      const risk = sum(mix.map((part, i) => part * FUNDS[i].risk));
      const percent = (value, digits = 1) => `${Number(value.toFixed(digits))}%`;

      const { z } = zoom("curve");
      const X = (value) => 60 + (value - 2) * 98;
      const Y = (value) => 345 - (value - 4) * 30;
      const line = [];
      for (let limit = 200; limit <= 800; limit += 5) {
        const point = Solvers.bestMix(FUNDS, limit / 100, share);
        if (point) line.push(`${X(limit / 100).toFixed(1)} ${Y(point.gain).toFixed(1)}`);
      }
      const grid = [4, 6, 8, 10, 12, 14].map((v) => `<path d="M60 ${Y(v)}H648" stroke="var(--line)"/><text x="50" y="${Y(v) + 5}" text-anchor="end" style="font-size:calc(15px * var(--z))">${v}%</text>`).join("") +
        [2, 3, 4, 5, 6, 7, 8].map((v) => `<text x="${X(v)}" y="${360 + 8 * z}" text-anchor="middle" style="font-size:calc(15px * var(--z))">${v}</text>`).join("");
      const left = X(risk) > 540;
      $("curve").innerHTML = `<rect x="60" y="30" width="${X(s.limit) - 60}" height="315" fill="var(--sign)" opacity=".22"/>${grid}
        <path d="M${X(s.limit)} 30V345" stroke="var(--ink)" stroke-width="2" stroke-dasharray="6 5"/>
        <polyline points="${line.join(" ")}" fill="none" stroke="var(--b)" stroke-width="6" stroke-linejoin="round"/>
        ${best ? `<circle cx="${X(s.limit)}" cy="${Y(best.gain)}" r="11" fill="var(--sign)" stroke="#141414" stroke-width="3"/>` : ""}
        <circle cx="${X(risk)}" cy="${Y(gain)}" r="9" fill="var(--a)"/>
        <text x="${X(risk) + (left ? -15 : 15)}" y="${Y(gain) + 20}" text-anchor="${left ? "end" : "start"}">My mix</text>
        <text x="60" y="18" style="font-size:calc(15px * var(--z))">Expected yearly return</text>
        <text x="648" y="${360 + 32 * z}" text-anchor="end" style="font-size:calc(15px * var(--z))">Average risk score</text>`;
      const stack = (name, parts) => `<div class="money full"><b>${name}</b><div>${parts.map((part, i) => (part > 0.001
        ? `<i style="width:${part * 100}%;background:${["var(--b)", "var(--a)", "var(--bg)"][i]};color:${i === 2 ? "var(--ink)" : "var(--bg)"}">${percent(part * 100)}</i>` : "")).join("")}</div></div>`;
      $("mixes").innerHTML = stack("My mix", mix) + (best ? stack("Best mix", best.mix) : "") +
        `<ul class="key" style="display:flex;flex-wrap:wrap;gap:4px 20px;margin-top:12px">${FUNDS.map((fund, i) => `<li style="--k:${["var(--b)", "var(--a)", "var(--soft)"][i]}">${fund.name}: ${fund.gain}%, risk ${fund.risk}</li>`).join("")}</ul>`;

      [0, 1].forEach((i) => setSlider(`mix-${i}`, s.mine[i], percent(s.mine[i])));
      $("mix-2-out").textContent = percent(mix[2] * 100);
      setSlider("mix-limit", s.limit);
      setSlider("mix-share", s.share, `${s.share}%`);
      const crowded = mix.findIndex((part) => part > share + 1e-6);
      const allowed = crowded < 0 && risk <= s.limit + 1e-6;
      bars("portfolio-bars", [
        ["My mix", gain, percent(gain, 3) + (allowed ? "" : ", not allowed")],
        ...(best ? [["Best possible", best.gain, percent(best.gain, 3), true]] : []),
      ]);
      $("portfolio-say").innerHTML = !best ? "<b>No mix follows these rules.</b> Raise the risk limit or allow more in one fund."
        : crowded >= 0 ? `<b>Too much in ${FUNDS[crowded].name}.</b> No fund may get more than ${s.share}%.`
          : !allowed ? `<b>Too risky.</b> Your average is ${risk.toFixed(2)}, and the limit is ${s.limit}.`
            : best.gain - gain < 0.0005 ? "<b>No allowed mix is expected to return more.</b>"
              : `Average risk ${risk.toFixed(2)} of ${s.limit}. The best mix returns <b>${(best.gain - gain).toFixed(2)} percentage points</b> more.`;
    },
  },

  coverage: {
    tab: "Site coverage",
    title: "Which sites should open?",
    lead: "Each site reaches the neighbourhoods on its line. Reach all seven for the least money. Tap a site to open or close it.",
    board: `<div class="strip" id="strip"></div>`,
    side: `<p class="say" id="coverage-say" aria-live="polite"></p><div id="coverage-bars"></div>
      <div class="sliders"><h3>Cost of each site</h3>${SITES.map(([name], i) => slider(`cost-${i}`, name, 5, 80, 5)).join("")}</div>
      <button type="button" id="coverage-best">Show the cheapest sites</button>`,
    how: [
      ["The simple rule", "Best deal first opens the site with the lowest cost per new neighbourhood. An early bargain can turn out to be unnecessary."],
      ["The best answer", "A site is either open or closed, so five sites give only 32 combinations. The page tries them all, but every extra site doubles the number."],
      ["In Python", "The site_coverage folder solves it as an integer program with OR-Tools SCIP, which does not need to try every combination."],
    ],
    start() {
      $("strip").innerHTML = SITES.map(([name, reach], i) => {
        const edge = (area) => `${(area - 0.5) / 7 * 100}%`;
        return `<div style="--k:${COLORS[i]}"><button type="button" data-i="${i}">${name}<small></small></button>
          <span class="track" style="--from:${edge(reach[0])};--to:${edge(8 - reach.at(-1))}">${AREAS.map((area) => `<i class="${reach.includes(area) ? "" : "no"}"></i>`).join("")}</span></div>`;
      }).join("") + `<div><b>Reached</b><span class="track areas" style="--o:0;--k:transparent">${AREAS.map((area) => `<b>${area}</b>`).join("")}</span></div>`;
      $("strip").addEventListener("click", (event) => {
        const button = event.target.closest("button");
        if (!button) return;
        const i = Number(button.dataset.i);
        const { open } = state.coverage;
        state.coverage.open = open.includes(i) ? open.filter((k) => k !== i) : [...open, i];
        draw();
      });
      SITES.forEach((_, i) => onSlide(`cost-${i}`, (value) => { state.coverage.costs[i] = value; }));
      onClick("coverage-best", () => { state.coverage.open = Solvers.bestSites(this.sites(), AREAS).open; });
    },
    sites: () => SITES.map(([, reach], i) => ({ cost: state.coverage.costs[i], reach })),
    draw() {
      const s = state.coverage;
      const sites = this.sites();
      const best = Solvers.bestSites(sites, AREAS);
      const simple = Solvers.sitesByCostPerArea(sites, AREAS);
      const cost = sum(s.open.map((i) => s.costs[i]));
      const missing = AREAS.filter((area) => !s.open.some((i) => SITES[i][1].includes(area)));
      const dollars = (value) => `$${number(value * 1000)}`;
      [...$("strip").querySelectorAll("button")].forEach((button, i) => {
        const open = s.open.includes(i);
        button.setAttribute("aria-pressed", open);
        button.querySelector("small").textContent = dollars(s.costs[i]);
        button.nextElementSibling.style.setProperty("--o", open ? 1 : 0.35);
      });
      [...$("strip").querySelectorAll(".areas b")].forEach((b, i) => b.classList.toggle("ok", !missing.includes(i + 1)));
      SITES.forEach((_, i) => setSlider(`cost-${i}`, s.costs[i], dollars(s.costs[i])));
      bars("coverage-bars", [
        ["My sites", cost, missing.length ? `${dollars(cost)} so far` : dollars(cost)],
        [`Best deal first (${simple.open.map((i) => SITES[i][0]).join(", ")})`, simple.cost, dollars(simple.cost)],
        ["Cheapest possible", best.cost, dollars(best.cost), true],
      ]);
      $("coverage-say").innerHTML = missing.length ? `<b>Not reached yet: ${listed(missing.map(String))}.</b> Open a site whose line stops there.`
        : cost === best.cost ? "<b>Everyone is reached, and no choice is cheaper.</b> Change a cost and see if it still holds."
          : `Everyone is reached, but for <b>${dollars(cost - best.cost)} more</b> than needed.`;
    },
  },

  shifts: {
    tab: "Shift scheduling",
    title: "Who works on Saturday?",
    lead: "Tap a day to ask for it off, or to take the request back. The schedule is rebuilt each time, follows every rule and refuses as few requests as possible.",
    board: `<table class="week"><thead><tr><th scope="col">Name</th>${DAYS.map((day) => `<th scope="col">${day}</th>`).join("")}</tr></thead><tbody id="week"></tbody></table>
      <ul class="key" style="display:flex;flex-wrap:wrap;gap:4px 20px;margin-top:12px"><li style="--k:var(--c)">Day off granted</li><li style="--k:var(--a)">Request refused</li></ul>`,
    side: `<p class="say" id="shifts-say" aria-live="polite"></p>
      <div class="sliders"><h3>People needed every day</h3>${SHIFTS.map((name, i) => slider(`need-${i}`, name, i ? 1 : 0, 3)).join("")}</div>
      <div class="sliders">${slider("need-nights", "Most nights per person", 1, 5)}</div>
      <div class="row"><button type="button" id="shifts-clear">Clear requests</button><button type="button" id="shifts-reset">Reset example</button></div>`,
    how: [
      ["The rules", "Everyone works four or five shifts, one a day at most, with at least 11 hours of rest. So after a night shift there is no morning or evening shift the next day."],
      ["The best answer", "The page fills the week day by day and goes back when a choice leads nowhere. It starts with the fewest refusals that could be possible and allows one more only when that fails."],
      ["In Python", "The shift_scheduling folder solves it as constraint programming with OR-Tools CP-SAT: 126 yes/no decisions and a proof that fewer refusals are impossible."],
    ],
    start() {
      $("week").addEventListener("click", (event) => {
        const button = event.target.closest("button");
        if (!button) return;
        const [p, d] = button.dataset.key.split("-").map(Number);
        state.shifts.off[p][d] = !state.shifts.off[p][d];
        draw();
      });
      SHIFTS.forEach((_, i) => onSlide(`need-${i}`, (value) => { state.shifts.need[i] = value; }));
      onSlide("need-nights", (value) => { state.shifts.nights = value; });
      onClick("shifts-clear", () => { state.shifts.off = PEOPLE.map(() => DAYS.map(() => false)); });
      onClick("shifts-reset", () => { state.shifts = fresh.shifts(); });
    },
    draw() {
      const s = state.shifts;
      const result = Solvers.schedule(6, 7, s.need, s.off, 4, 5, s.nights);
      redraw($("week"), PEOPLE.map((name, p) => `<tr><th scope="row">${name}</th>${DAYS.map((day, d) => {
        const shift = result ? result.plan[p][d] : null;
        const works = shift !== null;
        const wish = s.off[p][d];
        const text = works ? SHIFTS[shift] : wish ? "Off" : "";
        const label = `${name}, ${day}: ${works ? SHIFTS[shift] : result ? "free" : "no schedule"}${wish ? ", asked for the day off" : ""}`;
        return `<td><button type="button" data-key="${p}-${d}" aria-pressed="false" aria-label="${label}" class="${works ? `s${shift}` : ""} ${wish ? "wish" : ""} ${wish && works ? "no" : ""}">
          <span class="long">${text}</span><span class="short">${works ? text[0] : text}</span></button></td>`.replace('aria-pressed="false"', `aria-pressed="${wish}"`);
      }).join("")}</tr>`).join(""));
      SHIFTS.forEach((_, i) => setSlider(`need-${i}`, s.need[i]));
      setSlider("need-nights", s.nights);
      const asked = s.off.flat().filter(Boolean).length;
      const shifts = sum(s.need) * 7;
      const nights = s.need[2] * 7;
      let say;
      if (result === undefined) say = "<b>This one takes too long for the browser.</b> Change a request or a rule. The Python version can handle it.";
      else if (!result) {
        say = "<b>No schedule can follow these rules.</b> " + (
          shifts > 30 ? `The week has ${shifts} shifts, but six people can work at most 30.`
            : shifts < 24 ? `The week has only ${shifts} shifts, but six people must work at least 24.`
              : nights > 6 * s.nights ? `The week has ${nights} night shifts, but six people can take at most ${6 * s.nights}.`
                : "The rest after night shifts does not leave enough people.");
      } else if (!asked) say = "<b>A schedule that follows every rule.</b> Tap a day to ask for it off.";
      else {
        const refused = PEOPLE.flatMap((name, p) => DAYS.flatMap((day, d) => (s.off[p][d] && result.plan[p][d] !== null ? [`${name} on ${day}`] : [])));
        say = `<b>${asked - result.refused} of ${asked} requests granted.</b> ${refused.length ? `Refused: ${listed(refused)}. No schedule refuses fewer.` : ""}`;
      }
      $("shifts-say").innerHTML = say;
    },
  },
};

// ---------- Page ----------

$("tabs").innerHTML = Object.entries(views).map(([id, view]) => `<a href="#${id}">${view.tab}</a>`).join("");
$("views").innerHTML = Object.entries(views).map(([id, view], i, all) => `<section id="view-${id}" hidden>
  <h2>${view.title}</h2><p class="lead">${view.lead}</p>
  <div class="work"><div class="board">${view.board}</div><div class="side">${view.side}</div></div>
  <div class="how">${view.how.map(([title, text]) => `<div><h3>${title}</h3><p>${text}</p></div>`).join("")}</div>
  <p class="next"><a href="#${all[(i + 1) % all.length][0]}">Next: ${all[(i + 1) % all.length][1].tab}</a></p></section>`).join("");

let current = "routes";
function draw() { views[current].draw(); }
function show() {
  const id = location.hash.slice(1);
  current = Object.hasOwn(views, id) ? id : "routes";
  for (const key of Object.keys(views)) $(`view-${key}`).hidden = key !== current;
  for (const tab of $("tabs").children) {
    const on = tab.hash === `#${current}`;
    if (on) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
    if (on) $("tabs").scrollLeft = tab.offsetLeft - 16;
  }
  draw();
}
for (const view of Object.values(views)) view.start();
addEventListener("hashchange", () => { show(); scrollTo(0, 0); });
addEventListener("resize", draw);

// On claude.ai, a new version reloads the page. Keep what people have changed.
const hot = window.claude?.hot;
const boot = (saved) => {
  if (saved?.routes) state = { ...state, ...saved };
  show();
};
hot?.snapshot?.(() => state);
if (hot?.ready) hot.ready(boot);
else boot(hot?.data);
}
