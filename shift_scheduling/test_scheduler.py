import random
import unittest
from itertools import product

from main import DAYS, DAYS_OFF, EMPLOYEES, NEEDED
from scheduler import TOO_LITTLE_REST, plan_shifts


def follows_rules(schedule, employees, days, needed, min_shifts, max_shifts, max_nights):
    for day in days:
        for shift, people in needed.items():
            if sum(schedule.get((employee, day)) == shift for employee in employees) != people:
                return False
    for employee in employees:
        week = [schedule.get((employee, day)) for day in days]
        if not min_shifts <= len(days) - week.count(None) <= max_shifts:
            return False
        if week.count("Night") > max_nights:
            return False
        if any(pair in TOO_LITTLE_REST for pair in zip(week, week[1:])):
            return False
    return True


def fewest_refusals(employees, days, needed, days_off, *limits):
    """Try every possible schedule. Only practical for very small teams."""
    places = list(product(employees, days))
    best = None
    for shifts in product([None, *needed], repeat=len(places)):
        schedule = dict(zip(places, shifts))
        if follows_rules(schedule, employees, days, needed, *limits):
            refusals = sum(schedule[request] is not None for request in days_off)
            best = refusals if best is None else min(best, refusals)
    return best


class SchedulerTest(unittest.TestCase):
    def test_example_follows_the_rules(self):
        schedule, refused = plan_shifts(EMPLOYEES, DAYS, NEEDED, DAYS_OFF, 4, 5, 2)
        self.assertTrue(follows_rules(schedule, EMPLOYEES, DAYS, NEEDED, 4, 5, 2))
        self.assertEqual(len(refused), 1)

    def test_impossible_rules(self):
        self.assertIsNone(plan_shifts(EMPLOYEES[:3], DAYS, NEEDED, set(), 0, 7, 7))

    def test_small_teams_match_trying_every_schedule(self):
        generator = random.Random(1)
        employees, days = ["a", "b", "c"], [1, 2, 3]
        solvable = 0
        for _ in range(15):
            needed = {"Morning": generator.randint(0, 1), "Evening": generator.randint(0, 1), "Night": 1}
            days_off = {place for place in product(employees, days) if generator.random() < 0.4}
            limits = generator.randint(0, 1), generator.randint(2, 3), generator.randint(1, 2)

            expected = fewest_refusals(employees, days, needed, days_off, *limits)
            result = plan_shifts(employees, days, needed, days_off, *limits)

            if expected is None:
                self.assertIsNone(result)
            else:
                solvable += 1
                self.assertTrue(follows_rules(result[0], employees, days, needed, *limits))
                self.assertEqual(len(result[1]), expected)
        self.assertGreater(solvable, 0)


if __name__ == "__main__":
    unittest.main()
