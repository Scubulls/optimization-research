from team import choose_by_value_for_money, choose_team

BUDGET = 45
MAX_DRIVERS = 2

# Made-up example data: (expected points, cost in millions of dollars).
DRIVERS = {
    "Driver 1": (25, 30),
    "Driver 2": (18, 15),
    "Driver 3": (12, 10),
    "Driver 4": (8, 5),
}


def print_team(title, points, team):
    cost = sum(DRIVERS[name][1] for name in team)
    print(f"{title}: {', '.join(team)} ({points} points, cost {cost} of {BUDGET})")


if __name__ == "__main__":
    print_team("Best value for money first", *choose_by_value_for_money(DRIVERS, BUDGET, MAX_DRIVERS))
    print_team("Dynamic programming", *choose_team(DRIVERS, BUDGET, MAX_DRIVERS))
    print_team("Without the two-driver limit", *choose_team(DRIVERS, BUDGET, len(DRIVERS)))
