import random
import unittest
from itertools import combinations, permutations

from main import CAPACITY, CUSTOMERS, DEPOT, VEHICLES
from routing import plan_by_nearest, plan_routes, route_length


def shortest_by_trying(depot, customers, vehicles, capacity):
    """Try every order of customers and every way to cut it into routes."""
    lengths = []
    for order in permutations(customers):
        for cuts in range(min(vehicles, len(order))):
            for places in combinations(range(1, len(order)), cuts):
                edges = [0, *places, len(order)]
                routes = [order[a:b] for a, b in zip(edges, edges[1:])]
                if all(sum(customers[name][1] for name in route) <= capacity for route in routes):
                    lengths.append(sum(route_length(depot, customers, route) for route in routes))
    return min(lengths, default=None)


class RoutingTest(unittest.TestCase):
    def check(self, depot, customers, vehicles, capacity, total, routes):
        self.assertEqual(sorted(name for route in routes for name in route), sorted(customers))
        self.assertLessEqual(len(routes), vehicles)
        for route in routes:
            self.assertLessEqual(sum(customers[name][1] for name in route), capacity)
        self.assertEqual(total, sum(route_length(depot, customers, route) for route in routes))

    def test_example(self):
        total, routes = plan_routes(DEPOT, CUSTOMERS, VEHICLES, CAPACITY)
        self.check(DEPOT, CUSTOMERS, VEHICLES, CAPACITY, total, routes)
        self.assertLess(total, plan_by_nearest(DEPOT, CUSTOMERS, CAPACITY)[0])

    def test_parcels_do_not_fit(self):
        self.assertIsNone(plan_routes(DEPOT, CUSTOMERS, 2, CAPACITY))
        self.assertIsNone(plan_routes(DEPOT, {"A": ((1, 1), 13)}, 1, CAPACITY))

    def test_matches_trying_every_plan(self):
        generator = random.Random(1)
        for _ in range(60):
            customers = {
                name: ((generator.randint(0, 9), generator.randint(0, 9)), generator.randint(1, 5))
                for name in "ABCDE"[:generator.randint(1, 5)]
            }
            vehicles, capacity = generator.randint(1, 3), generator.randint(4, 10)

            result = plan_routes(DEPOT, customers, vehicles, capacity)
            expected = shortest_by_trying(DEPOT, customers, vehicles, capacity)

            if expected is None:
                self.assertIsNone(result)
            else:
                self.assertEqual(result[0], expected)
                self.check(DEPOT, customers, vehicles, capacity, *result)


if __name__ == "__main__":
    unittest.main()
