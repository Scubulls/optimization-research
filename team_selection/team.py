"""Pick the best team within a budget (a knapsack problem with a size limit)."""


def choose_team(candidates, budget, max_size):
    """
    Find the best team with dynamic programming.

    :param candidates: {name: (points, cost)} with whole, positive costs.
    :return: (total points, tuple of chosen names)
    """
    # best[size][money] is the best team of at most that size for that much money.
    best = [[(0, ())] * (budget + 1) for _ in range(max_size + 1)]
    for name, (points, cost) in candidates.items():
        # Going from large to small keeps a candidate from being picked twice.
        for size in range(max_size, 0, -1):
            for money in range(budget, cost - 1, -1):
                total, team = best[size - 1][money - cost]
                if total + points > best[size][money][0]:
                    best[size][money] = (total + points, team + (name,))
    return best[max_size][budget]


def choose_by_value_for_money(candidates, budget, max_size):
    """Take the most points per unit of cost first. Simple, but not always the best."""
    team = []
    total = 0
    by_value = sorted(candidates, key=lambda name: candidates[name][0] / candidates[name][1], reverse=True)
    for name in by_value:
        points, cost = candidates[name]
        if cost <= budget and len(team) < max_size:
            team.append(name)
            budget -= cost
            total += points
    return total, tuple(team)
