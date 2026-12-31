import random
import unittest
from itertools import combinations

from main import BUDGET, DRIVERS, MAX_DRIVERS
from team import choose_by_value_for_money, choose_team


def try_every_team(candidates, budget, max_size):
    return max(
        sum(candidates[name][0] for name in team)
        for size in range(min(max_size, len(candidates)) + 1)
        for team in combinations(candidates, size)
        if sum(candidates[name][1] for name in team) <= budget
    )


class TeamTest(unittest.TestCase):
    def test_example_matches_excel_solver(self):
        self.assertEqual(choose_team(DRIVERS, BUDGET, MAX_DRIVERS), (43, ("Driver 1", "Driver 2")))

    def test_matches_trying_every_team(self):
        generator = random.Random(1)
        for _ in range(500):
            candidates = {
                name: (generator.randint(1, 30), generator.randint(1, 15))
                for name in range(generator.randint(0, 9))
            }
            budget, max_size = generator.randint(0, 50), generator.randint(0, 5)

            points, team = choose_team(candidates, budget, max_size)

            self.assertEqual(points, try_every_team(candidates, budget, max_size))
            self.assertEqual(points, sum(candidates[name][0] for name in team))
            self.assertLessEqual(sum(candidates[name][1] for name in team), budget)
            self.assertLessEqual(len(team), max_size)
            self.assertEqual(len(team), len(set(team)))
            self.assertLessEqual(choose_by_value_for_money(candidates, budget, max_size)[0], points)


if __name__ == "__main__":
    unittest.main()
