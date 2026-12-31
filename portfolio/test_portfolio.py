import random
import unittest
from fractions import Fraction
from itertools import combinations, product

from main import FUNDS, MAX_SHARE
from portfolio import best_mix


def best_corner(funds, max_risk, max_share):
    """
    Check every corner of the allowed region with exact fractions.

    A linear program always has a best solution at a corner. Here that means at most
    two funds have a share strictly between zero and the maximum.
    """
    best = None
    for first, second in combinations(range(len(funds)), 2):
        others = [i for i in range(len(funds)) if i not in (first, second)]
        for fixed in product((Fraction(0), max_share), repeat=len(others)):
            shares = dict(zip(others, fixed))
            money = 1 - sum(fixed)
            risk_left = max_risk - sum(funds[i][1] * shares[i] for i in others)
            options = [Fraction(0), max_share, money, money - max_share]
            difference = funds[first][1] - funds[second][1]
            if difference:
                options.append((risk_left - funds[second][1] * money) / difference)
            for part in options:
                mix = shares | {first: part, second: money - part}
                if all(0 <= share <= max_share for share in mix.values()) and (
                    sum(funds[i][1] * share for i, share in mix.items()) <= max_risk
                ):
                    gain = sum(funds[i][0] * share for i, share in mix.items())
                    best = gain if best is None else max(best, gain)
    return best


class PortfolioTest(unittest.TestCase):
    def test_example_matches_excel_solver(self):
        gain, mix = best_mix(FUNDS, 5.5, MAX_SHARE)
        self.assertAlmostEqual(gain, 0.10125)
        self.assertEqual(list(mix.values()), [0.125, 0.5, 0.375])

    def test_no_mix_is_safe_enough(self):
        self.assertIsNone(best_mix(FUNDS, 3.5, MAX_SHARE))

    def test_matches_checking_every_corner(self):
        generator = random.Random(1)
        for _ in range(300):
            funds = [(generator.randint(0, 20), generator.randint(1, 10)) for _ in range(4)]
            max_risk = generator.randint(1, 10)
            max_share = Fraction(generator.randint(3, 10), 10)

            result = best_mix(dict(enumerate(funds)), max_risk, float(max_share))
            expected = best_corner(funds, max_risk, max_share)

            if expected is None:
                self.assertIsNone(result)
            else:
                gain, mix = result
                self.assertAlmostEqual(gain, float(expected), places=4)
                self.assertAlmostEqual(sum(mix.values()), 1, places=4)
                self.assertLessEqual(max(mix.values()), max_share + Fraction(1, 10000))


if __name__ == "__main__":
    unittest.main()
