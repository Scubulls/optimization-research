import random
import unittest
from itertools import combinations

from coverage import choose_by_cost_per_area, choose_sites
from main import COSTS, COVERS


def cheapest_by_trying(costs, covers):
    areas = set().union(*covers.values())
    return min(
        sum(costs[site] for site in sites)
        for size in range(len(costs) + 1)
        for sites in combinations(costs, size)
        if set().union(*(covers[site] for site in sites)) == areas
    )


class CoverageTest(unittest.TestCase):
    def test_small_example_matches_excel_solver(self):
        costs = {"North": 45000, "Centre": 60000, "South": 40000}
        covers = {"North": {1, 2}, "Centre": {1, 2}, "South": {2}}
        self.assertEqual(choose_sites(costs, covers), (45000, ["North"]))

    def test_example(self):
        self.assertEqual(choose_sites(COSTS, COVERS), (80000, ["Centre", "West"]))
        self.assertGreater(choose_by_cost_per_area(COSTS, COVERS)[0], 80000)

    def test_matches_trying_every_set_of_sites(self):
        generator = random.Random(1)
        for _ in range(200):
            sites = range(generator.randint(1, 7))
            costs = {site: generator.randint(1, 30) for site in sites}
            covers = {site: set(generator.sample(range(8), generator.randint(1, 4))) for site in sites}

            total, chosen = choose_sites(costs, covers)

            self.assertEqual(total, cheapest_by_trying(costs, covers))
            self.assertEqual(set().union(*(covers[site] for site in chosen)), set().union(*covers.values()))
            self.assertGreaterEqual(choose_by_cost_per_area(costs, covers)[0], total)


if __name__ == "__main__":
    unittest.main()
