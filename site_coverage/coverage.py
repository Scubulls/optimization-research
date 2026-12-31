"""Choose the cheapest sites that cover every area (a set cover problem)."""

from ortools.linear_solver import pywraplp


def choose_sites(costs, covers):
    """
    Find the cheapest set of sites with integer programming.

    :param costs: {site: cost of opening it}
    :param covers: {site: set of areas it reaches}
    :return: (total cost, list of chosen sites). Areas that no site reaches are not
             part of the problem, because `covers` is the only list of areas.
    """
    solver = pywraplp.Solver.CreateSolver("SCIP")
    opened = {site: solver.BoolVar(str(site)) for site in costs}

    for area in set().union(*covers.values()):
        solver.Add(sum(opened[site] for site in costs if area in covers[site]) >= 1)

    solver.Minimize(sum(costs[site] * opened[site] for site in costs))
    status = solver.Solve()
    if status != pywraplp.Solver.OPTIMAL:
        raise RuntimeError(f"The solver stopped without a best plan (status {status})")

    chosen = [site for site in costs if opened[site].solution_value() > 0.5]
    return sum(costs[site] for site in chosen), chosen


def choose_by_cost_per_area(costs, covers):
    """Keep opening the site with the lowest cost per newly covered area."""
    missing = set().union(*covers.values())
    chosen = []
    while missing:
        useful = [site for site in costs if covers[site] & missing]
        site = min(useful, key=lambda name: costs[name] / len(covers[name] & missing))
        chosen.append(site)
        missing -= covers[site]
    return sum(costs[site] for site in chosen), chosen
