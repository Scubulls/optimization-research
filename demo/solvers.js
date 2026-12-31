// Exact solvers for the small examples in the demo. OR-Tools does not run in a
// browser, so these use other methods. test_demo.py checks that they agree with
// the Python versions.
const Solvers = (() => {
  // Maximum flow: Ford-Fulkerson with breadth-first search.
  // edges: [{from, to, cap}]. Returns {total, steps, cut}. Each step holds the path,
  // the amount sent and the flow on every edge after it.
  function maxFlow(edges, source, sink) {
    const flow = edges.map(() => 0);
    const steps = [];
    let total = 0;
    const search = () => {
      const previous = new Map([[source, null]]);
      const queue = [source];
      for (const node of queue) {
        edges.forEach((edge, i) => {
          if (edge.from === node && !previous.has(edge.to) && flow[i] < edge.cap) {
            previous.set(edge.to, { node, i, back: false });
            queue.push(edge.to);
          }
          if (edge.to === node && !previous.has(edge.from) && flow[i] > 0) {
            previous.set(edge.from, { node, i, back: true });
            queue.push(edge.from);
          }
        });
      }
      return previous;
    };
    for (;;) {
      const reached = search();
      if (!reached.has(sink)) {
        const cut = edges.flatMap((e, i) => (reached.has(e.from) && !reached.has(e.to) ? [i] : []));
        return { total, steps, cut };
      }
      const links = [];
      for (let link = reached.get(sink); link; link = reached.get(link.node)) links.unshift(link);
      const amount = Math.min(...links.map(({ i, back }) => (back ? flow[i] : edges[i].cap - flow[i])));
      for (const { i, back } of links) flow[i] += back ? -amount : amount;
      total += amount;
      steps.push({ path: [...links.map((l) => l.node), sink], links, amount, flow: [...flow] });
    }
  }

  // Team selection: dynamic programming. people: [{points, cost}].
  function bestTeam(people, budget, maxSize) {
    const best = Array.from({ length: maxSize + 1 }, () => Array(budget + 1).fill({ points: 0, team: [] }));
    people.forEach(({ points, cost }, i) => {
      for (let size = maxSize; size > 0; size--) {
        for (let money = budget; money >= cost; money--) {
          const smaller = best[size - 1][money - cost];
          if (smaller.points + points > best[size][money].points) {
            best[size][money] = { points: smaller.points + points, team: [...smaller.team, i] };
          }
        }
      }
    });
    return best[maxSize][budget];
  }

  function teamByValue(people, budget, maxSize) {
    const order = people.map((_, i) => i).sort((a, b) => people[b].points / people[b].cost - people[a].points / people[a].cost);
    const team = [];
    let points = 0;
    for (const i of order) {
      if (people[i].cost <= budget && team.length < maxSize) {
        team.push(i);
        budget -= people[i].cost;
        points += people[i].points;
      }
    }
    return { points, team };
  }

  // Transportation with two depots. Start with every site at its cheaper depot, then
  // move the units that are cheapest to move until both depots have enough stock.
  // costs: [[first depot per site], [second depot per site]].
  function transport(costs, stock, needs) {
    if (stock[0] + stock[1] < needs.reduce((a, b) => a + b, 0)) return null;
    const plan = [needs.map(() => 0), needs.map(() => 0)];
    needs.forEach((need, site) => { plan[costs[0][site] <= costs[1][site] ? 0 : 1][site] = need; });
    for (const depot of [0, 1]) {
      const other = 1 - depot;
      let excess = plan[depot].reduce((a, b) => a + b, 0) - stock[depot];
      const extra = (site) => costs[other][site] - costs[depot][site];
      for (const site of needs.map((_, i) => i).sort((a, b) => extra(a) - extra(b))) {
        const moved = Math.min(Math.max(excess, 0), plan[depot][site]);
        plan[depot][site] -= moved;
        plan[other][site] += moved;
        excess -= moved;
      }
    }
    const total = plan.flatMap((row, d) => row.map((units, site) => units * costs[d][site])).reduce((a, b) => a + b, 0);
    return { total, plan };
  }

  // Portfolio: a linear program has a best solution at a corner of the allowed region,
  // where at most two funds are strictly between zero and the maximum. Try every corner.
  // funds: [{gain, risk}].
  function bestMix(funds, maxRisk, maxShare) {
    const tiny = 1e-9;
    let best = null;
    const count = funds.length;
    for (let a = 0; a < count; a++) {
      for (let b = a + 1; b < count; b++) {
        const others = funds.map((_, i) => i).filter((i) => i !== a && i !== b);
        for (let bits = 0; bits < 1 << others.length; bits++) {
          const mix = Array(count).fill(0);
          others.forEach((i, k) => { mix[i] = bits >> k & 1 ? maxShare : 0; });
          const money = 1 - mix.reduce((x, y) => x + y, 0);
          const riskLeft = maxRisk - mix.reduce((sum, share, i) => sum + share * funds[i].risk, 0);
          const parts = [0, maxShare, money, money - maxShare];
          if (funds[a].risk !== funds[b].risk) {
            parts.push((riskLeft - funds[b].risk * money) / (funds[a].risk - funds[b].risk));
          }
          for (const part of parts) {
            const shares = [...mix];
            shares[a] = part;
            shares[b] = money - part;
            const risk = shares.reduce((sum, share, i) => sum + share * funds[i].risk, 0);
            const gain = shares.reduce((sum, share, i) => sum + share * funds[i].gain, 0);
            const allowed = shares.every((s) => s >= -tiny && s <= maxShare + tiny) && risk <= maxRisk + tiny;
            if (allowed && (!best || gain > best.gain + tiny)) {
              best = { gain, risk, mix: shares.map((s) => Math.max(0, s)) };
            }
          }
        }
      }
    }
    return best;
  }

  // Site coverage: try every set of sites. sites: [{cost, reach: [areas]}].
  function bestSites(sites, areas) {
    let best = null;
    for (let bits = 0; bits < 1 << sites.length; bits++) {
      const open = sites.map((_, i) => i).filter((i) => bits >> i & 1);
      const cost = open.reduce((sum, i) => sum + sites[i].cost, 0);
      if ((!best || cost < best.cost) && areas.every((area) => open.some((i) => sites[i].reach.includes(area)))) {
        best = { cost, open };
      }
    }
    return best;
  }

  function sitesByCostPerArea(sites, areas) {
    const missing = new Set(areas);
    const open = [];
    while (missing.size) {
      let pick = null;
      sites.forEach((site, i) => {
        const fresh = site.reach.filter((area) => missing.has(area)).length;
        if (fresh && (!pick || site.cost / fresh < pick.price)) pick = { i, price: site.cost / fresh };
      });
      if (!pick) return null;
      open.push(pick.i);
      sites[pick.i].reach.forEach((area) => missing.delete(area));
    }
    return { cost: open.reduce((sum, i) => sum + sites[i].cost, 0), open };
  }

  // Shift scheduling: go through the week day by day and undo choices that lead nowhere.
  // Allow the fewest refused days off that could be possible, then one more, and so on.
  // needed: [morning, evening, night]. off: [person][day] -> true if asked for.
  // Returns {refused, plan: [person][day] -> shift number or null}, null if the rules
  // cannot be followed, or undefined if the search takes too long.
  function schedule(people, days, needed, off, minShifts, maxShifts, maxNights, maxSteps = 4000000) {
    const NIGHT = 2;
    const perDay = needed.reduce((a, b) => a + b, 0);
    // The earlier shift may not be followed by the later one: evening -> morning,
    // night -> morning and night -> evening leave less than 11 hours of rest.
    const tooSoon = (last, next) => last !== null && last > next;
    const counts = Array(people).fill(0);
    const nights = Array(people).fill(0);
    const plan = Array.from({ length: people }, () => Array(days).fill(null));
    let steps = 0;
    let failed;
    let hitBudget;

    // The fewest refusals the days from `day` on must bring, counted once by day (too
    // few people without a wish) and once by person (too few days without a wish).
    const unavoidable = (day) => {
      let byDay = 0;
      let byPerson = 0;
      for (let d = day; d < days; d++) {
        byDay += Math.max(0, perDay - off.filter((row, p) => !row[d] && counts[p] < maxShifts).length);
      }
      for (let p = 0; p < people; p++) {
        const free = off[p].slice(day).filter((asked) => !asked).length;
        byPerson += Math.max(0, minShifts - counts[p] - free);
      }
      return Math.max(byDay, byPerson);
    };

    const possible = (day) => {
      const left = days - day;
      let must = 0;
      let can = 0;
      let canNight = 0;
      for (let p = 0; p < people; p++) {
        if (counts[p] + left < minShifts) return false;
        must += Math.max(0, minShifts - counts[p]);
        can += Math.min(left, maxShifts - counts[p]);
        canNight += Math.min(left, maxNights - nights[p], maxShifts - counts[p]);
      }
      return must <= perDay * left && can >= perDay * left && canNight >= needed[NIGHT] * left;
    };

    const fillDay = (day, budget) => {
      if (day === days) return counts.every((count) => count >= minShifts);
      if (!possible(day)) return false;
      if (unavoidable(day) > budget) { hitBudget = true; return false; }
      const key = day + "|" + counts.map((count, p) => `${count}${nights[p]}${day ? plan[p][day - 1] ?? "-" : "-"}`).join("");
      if ((failed.get(key) ?? -1) >= budget) return false;
      const open = [...needed];
      const place = (p, left) => {
        if (++steps > maxSteps) throw new RangeError("too many steps");
        const waiting = open[0] + open[1] + open[2];
        if (waiting > people - p) return false;
        if (p === people) return fillDay(day + 1, left);
        const last = day ? plan[p][day - 1] : null;
        const wish = off[p][day] ? 1 : 0;
        const work = () => {
          if (counts[p] >= maxShifts) return false;
          if (wish > left) { hitBudget = true; return false; }
          for (let shift = 0; shift < 3; shift++) {
            if (!open[shift] || tooSoon(last, shift) || (shift === NIGHT && nights[p] >= maxNights)) continue;
            open[shift]--;
            counts[p]++;
            if (shift === NIGHT) nights[p]++;
            plan[p][day] = shift;
            if (place(p + 1, left - wish)) return true;
            plan[p][day] = null;
            if (shift === NIGHT) nights[p]--;
            counts[p]--;
            open[shift]++;
          }
          return false;
        };
        const rest = () => place(p + 1, left);
        // Someone behind on shifts works first, unless they asked for the day off.
        const restFirst = wish || (counts[p] / minShifts || 0) > day / days;
        return restFirst ? rest() || work() : work() || rest();
      };
      if (place(0, budget)) return true;
      failed.set(key, budget);
      return false;
    };

    const requests = off.flat().filter(Boolean).length;
    let budget = unavoidable(0);
    try {
      for (; budget <= requests; budget++) {
        failed = new Map();
        hitBudget = false;
        if (fillDay(0, budget)) return { refused: budget, plan };
        // No request stood in the way, so refusing more of them cannot help.
        if (!hitBudget) return null;
      }
      return null;
    } catch (error) {
      if (error instanceof RangeError) return undefined;
      throw error;
    }
  }

  const blocks = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  const routeLength = (depot, stops, route) =>
    route.reduce((sum, i, k) => sum + blocks(k ? stops[route[k - 1]] : depot, stops[i]), 0) +
    (route.length ? blocks(stops[route.at(-1)], depot) : 0);

  // Vehicle routing: find the shortest loop for every group of customers, then the best
  // way to split all customers into groups. stops: [{x, y, parcels}].
  function bestRoutes(depot, stops, vehicles, capacity) {
    const n = stops.length;
    const all = (1 << n) - 1;
    const reach = Array.from({ length: all + 1 }, () => Array(n).fill(Infinity));
    const from = Array.from({ length: all + 1 }, () => Array(n).fill(-1));
    const loop = Array(all + 1).fill(Infinity);
    const end = Array(all + 1).fill(-1);
    for (let i = 0; i < n; i++) reach[1 << i][i] = blocks(depot, stops[i]);
    for (let group = 1; group <= all; group++) {
      let load = 0;
      for (let i = 0; i < n; i++) if (group >> i & 1) load += stops[i].parcels;
      if (load > capacity) continue;
      for (let i = 0; i < n; i++) {
        const here = reach[group][i];
        if (here === Infinity) continue;
        const back = here + blocks(stops[i], depot);
        if (back < loop[group]) { loop[group] = back; end[group] = i; }
        for (let j = 0; j < n; j++) {
          if (group >> j & 1) continue;
          const next = group | 1 << j;
          const length = here + blocks(stops[i], stops[j]);
          if (length < reach[next][j]) { reach[next][j] = length; from[next][j] = i; }
        }
      }
    }
    let total = Array(all + 1).fill(Infinity);
    total[0] = 0;
    const choice = [];
    for (let v = 0; v < vehicles; v++) {
      const next = [...total];
      const chosen = Array(all + 1).fill(0);
      for (let group = 1; group <= all; group++) {
        const first = group & -group;
        for (let part = group; part; part = (part - 1) & group) {
          if (!(part & first) || loop[part] === Infinity) continue;
          const length = loop[part] + total[group ^ part];
          if (length < next[group]) { next[group] = length; chosen[group] = part; }
        }
      }
      choice.push(chosen);
      total = next;
    }
    if (total[all] === Infinity) return null;
    const routes = [];
    let left = all;
    for (let v = vehicles - 1; v >= 0 && left; v--) {
      const part = choice[v][left];
      if (!part) continue;
      const route = [];
      for (let group = part, i = end[part]; i !== -1;) {
        route.unshift(i);
        const before = from[group][i];
        group ^= 1 << i;
        i = before;
      }
      routes.push(route);
      left ^= part;
    }
    return { total: total[all], routes };
  }

  // Always drive to the nearest customer that still fits. May need extra vehicles.
  function nearestRoutes(depot, stops, capacity) {
    if (stops.some((stop) => stop.parcels > capacity)) return null;
    const waiting = new Set(stops.keys());
    const routes = [];
    while (waiting.size) {
      const route = [];
      let place = depot;
      let space = capacity;
      for (;;) {
        let next = -1;
        for (const i of waiting) {
          if (stops[i].parcels <= space && (next < 0 || blocks(place, stops[i]) < blocks(place, stops[next]))) next = i;
        }
        if (next < 0) break;
        waiting.delete(next);
        route.push(next);
        place = stops[next];
        space -= place.parcels;
      }
      routes.push(route);
    }
    return { total: routes.reduce((sum, route) => sum + routeLength(depot, stops, route), 0), routes };
  }

  return {
    maxFlow, bestTeam, teamByValue, transport, bestMix, bestSites, sitesByCostPerArea,
    schedule, bestRoutes, nearestRoutes, routeLength,
  };
})();

if (typeof module !== "undefined") module.exports = Solvers;
