import random
import unittest
from itertools import product

from main import CAPACITY, COSTS, DEMAND
from transport import plan_deliveries


def cheapest_by_trying(costs, capacity, demand):
    """Try every whole-number plan for two depots. Only practical for small amounts."""
    (first, first_limit), (second, second_limit) = capacity.items()
    totals = [
        sum(costs[first, site] * units + costs[second, site] * (demand[site] - units)
            for site, units in zip(demand, split))
        for split in product(*(range(needed + 1) for needed in demand.values()))
        if sum(split) <= first_limit and sum(demand.values()) - sum(split) <= second_limit
    ]
    return min(totals, default=None)


class TransportTest(unittest.TestCase):
    def test_example_matches_excel_solver(self):
        total, plan, _ = plan_deliveries(COSTS, CAPACITY, DEMAND)
        self.assertEqual(total, 13500)
        self.assertEqual(list(plan.values()), [250, 200, 0, 50, 0, 350])

    def test_extra_capacity_saves_what_the_model_says(self):
        total, _, savings = plan_deliveries(COSTS, CAPACITY, DEMAND)
        for depot, saving in savings.items():
            larger = CAPACITY | {depot: CAPACITY[depot] + 1}
            self.assertAlmostEqual(total - plan_deliveries(COSTS, larger, DEMAND)[0], saving)

    def test_not_enough_supply(self):
        self.assertIsNone(plan_deliveries(COSTS, {"North depot": 1, "South depot": 1}, DEMAND))

    def test_matches_trying_every_plan(self):
        generator = random.Random(1)
        for _ in range(200):
            capacity = {depot: generator.randint(0, 15) for depot in "AB"}
            demand = {site: generator.randint(0, 6) for site in (1, 2, 3)}
            costs = {route: generator.randint(1, 20) for route in product(capacity, demand)}

            result = plan_deliveries(costs, capacity, demand)
            expected = cheapest_by_trying(costs, capacity, demand)

            if expected is None:
                self.assertIsNone(result)
            else:
                self.assertAlmostEqual(result[0], expected, places=4)


if __name__ == "__main__":
    unittest.main()
