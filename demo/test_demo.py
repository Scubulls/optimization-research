"""Check that the JavaScript solvers in the demo agree with the Python versions."""

import json
import random
import shutil
import subprocess
import sys
import unittest
from pathlib import Path

DEMO = Path(__file__).resolve().parent
for folder in ("maximum_flow", "team_selection", "transportation", "portfolio",
               "site_coverage", "shift_scheduling", "vehicle_routing"):
    sys.path.insert(0, str(DEMO.parent / folder))

from coverage import choose_by_cost_per_area, choose_sites
from ford_fulkerson import ford_fulkerson
from portfolio import best_mix
from routing import plan_by_nearest, plan_routes, route_length
from scheduler import plan_shifts
from team import choose_by_value_for_money, choose_team
from transport import plan_deliveries

SHIFTS = ["Morning", "Evening", "Night"]
RUN = """
const solvers = require("./solvers.js");
const calls = JSON.parse(require("fs").readFileSync(0, "utf8"));
const results = calls.map(([name, args]) => {
  const result = solvers[name](...args);
  return result === undefined ? "too slow" : result;
});
console.log(JSON.stringify(results));
"""


def run_javascript(name, cases):
    calls = json.dumps([[name, arguments] for arguments in cases])
    done = subprocess.run(["node", "-e", RUN], input=calls, capture_output=True, text=True, cwd=DEMO, check=True)
    return json.loads(done.stdout)


@unittest.skipUnless(shutil.which("node"), "needs Node.js")
class DemoTest(unittest.TestCase):
    def setUp(self):
        self.random = random.Random(1)

    def test_maximum_flow(self):
        networks = [
            {(u, v): self.random.randint(0, 12) for u in range(6) for v in range(6)
             if u != v and self.random.random() < 0.45}
            for _ in range(200)
        ]
        cases = [[[{"from": u, "to": v, "cap": c} for (u, v), c in network.items()], 0, 5] for network in networks]
        for network, (edges, *_), result in zip(networks, cases, run_javascript("maxFlow", cases)):
            self.assertEqual(result["total"], ford_fulkerson(network, 0, 5)[0] if network else 0)
            self.assertEqual(result["total"], sum(edges[i]["cap"] for i in result["cut"]))

    def test_team_selection(self):
        cases = [
            [[{"points": self.random.randint(1, 30), "cost": self.random.randint(1, 30)} for _ in range(6)],
             self.random.randint(0, 80), self.random.randint(0, 6)]
            for _ in range(200)
        ]
        for name, python in (("bestTeam", choose_team), ("teamByValue", choose_by_value_for_money)):
            for (people, budget, size), result in zip(cases, run_javascript(name, cases)):
                candidates = {i: (person["points"], person["cost"]) for i, person in enumerate(people)}
                self.assertEqual(result["points"], python(candidates, budget, size)[0])

    def test_transportation(self):
        cases = [
            [[[self.random.randint(1, 30) for _ in range(3)] for _ in range(2)],
             [self.random.randint(0, 40) for _ in range(2)], [self.random.randint(0, 20) for _ in range(3)]]
            for _ in range(200)
        ]
        for (costs, stock, needs), result in zip(cases, run_javascript("transport", cases)):
            routes = {(depot, site): costs[depot][site] for depot in range(2) for site in range(3)}
            expected = plan_deliveries(routes, dict(enumerate(stock)), dict(enumerate(needs)))
            if expected is None:
                self.assertIsNone(result)
                continue
            self.assertAlmostEqual(result["total"], expected[0], places=4)
            self.assertEqual([sum(column) for column in zip(*result["plan"])], needs)
            self.assertTrue(all(sum(row) <= available for row, available in zip(result["plan"], stock)))

    def test_portfolio(self):
        cases = [
            [[{"gain": self.random.randint(0, 20), "risk": self.random.randint(1, 10)} for _ in range(3)],
             self.random.randint(2, 20) / 2, self.random.randint(7, 20) / 20]
            for _ in range(200)
        ]
        for (funds, max_risk, max_share), result in zip(cases, run_javascript("bestMix", cases)):
            expected = best_mix({i: (f["gain"], f["risk"]) for i, f in enumerate(funds)}, max_risk, max_share)
            if expected is None:
                self.assertIsNone(result)
            else:
                self.assertAlmostEqual(result["gain"], expected[0], places=4)

    def test_site_coverage(self):
        cases = []
        for _ in range(200):
            sites = [{"cost": self.random.randint(1, 30), "reach": self.random.sample(range(7), self.random.randint(1, 4))}
                     for _ in range(5)]
            cases.append([sites, sorted({area for site in sites for area in site["reach"]})])
        for name, python in (("bestSites", choose_sites), ("sitesByCostPerArea", choose_by_cost_per_area)):
            for (sites, _), result in zip(cases, run_javascript(name, cases)):
                costs = {i: site["cost"] for i, site in enumerate(sites)}
                covers = {i: set(site["reach"]) for i, site in enumerate(sites)}
                self.assertEqual(result["cost"], python(costs, covers)[0])

    def test_shift_scheduling(self):
        cases = []
        for _ in range(60):
            wishes = self.random.choice([0.1, 0.2, 0.35, 0.5])
            cases.append([
                6, 7, [self.random.randint(1, 3), self.random.randint(1, 2), self.random.randint(1, 2)],
                [[self.random.random() < wishes for _ in range(7)] for _ in range(6)], 4, 5, self.random.randint(1, 4),
            ])
        slow = 0
        for case, result in zip(cases, run_javascript("schedule", cases)):
            people, days, needed, off, *limits = case
            if result == "too slow":
                slow += 1
                continue
            days_off = {(p, d) for p in range(people) for d in range(days) if off[p][d]}
            expected = plan_shifts(range(people), range(days), dict(zip(SHIFTS, needed)), days_off, *limits)
            if expected is None:
                self.assertIsNone(result, case)
                continue
            self.assertEqual(result["refused"], len(expected[1]), case)
            self.check_schedule(result, *case)
        self.assertEqual(slow, 0)

    def check_schedule(self, result, people, days, needed, off, min_shifts, max_shifts, max_nights):
        plan = result["plan"]
        for day in range(days):
            self.assertEqual([sum(row[day] == shift for row in plan) for shift in range(3)], needed)
        for row in plan:
            self.assertTrue(min_shifts <= sum(shift is not None for shift in row) <= max_shifts)
            self.assertLessEqual(row.count(2), max_nights)
            for today, tomorrow in zip(row, row[1:]):
                self.assertFalse(today is not None and tomorrow is not None and today > tomorrow)
        refused = sum(off[p][d] and plan[p][d] is not None for p in range(people) for d in range(days))
        self.assertEqual(result["refused"], refused)

    def test_vehicle_routing(self):
        depot = {"x": 5, "y": 5}
        stops = [
            [{"x": self.random.randint(0, 10), "y": self.random.randint(0, 10), "parcels": self.random.randint(1, 4)}
             for _ in range(size)]
            for size in [1, 2, 4, 6, 8, 10] * 4
        ]
        cases = [[depot, group, self.random.randint(1, 4), self.random.randint(6, 15)] for group in stops]
        nearest = run_javascript("nearestRoutes", [[depot, group, capacity] for _, group, _, capacity in cases])
        for (_, group, vehicles, capacity), result, simple in zip(cases, run_javascript("bestRoutes", cases), nearest):
            customers = {i: ((stop["x"], stop["y"]), stop["parcels"]) for i, stop in enumerate(group)}
            self.assertEqual(simple["total"], plan_by_nearest((5, 5), customers, capacity)[0])
            expected = plan_routes((5, 5), customers, vehicles, capacity)
            if expected is None:
                self.assertIsNone(result)
                continue
            self.assertEqual(result["total"], expected[0])
            self.assertLessEqual(len(result["routes"]), vehicles)
            self.assertEqual(sorted(i for route in result["routes"] for i in route), list(range(len(group))))
            self.assertEqual(result["total"], sum(route_length((5, 5), customers, r) for r in result["routes"]))
            for route in result["routes"]:
                self.assertLessEqual(sum(customers[i][1] for i in route), capacity)


if __name__ == "__main__":
    unittest.main()
