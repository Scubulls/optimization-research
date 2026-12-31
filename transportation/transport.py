"""Plan the cheapest deliveries with linear programming in Google OR-Tools."""

from ortools.linear_solver import pywraplp


def plan_deliveries(costs, capacity, demand):
    """
    Find the cheapest way to supply every site.

    :param costs: {(depot, site): cost per unit}
    :param capacity: {depot: units available}
    :param demand: {site: units needed}
    :return: (total cost, {(depot, site): units}, {depot: saving per extra unit of
             capacity}), or None if the depots cannot supply every site.
    """
    solver = pywraplp.Solver.CreateSolver("GLOP")
    units = {route: solver.NumVar(0, solver.infinity(), str(route)) for route in costs}

    limits = {
        depot: solver.Add(sum(units[route] for route in costs if route[0] == depot) <= available)
        for depot, available in capacity.items()
    }
    for site, needed in demand.items():
        solver.Add(sum(units[route] for route in costs if route[1] == site) >= needed)

    solver.Minimize(sum(costs[route] * units[route] for route in costs))
    status = solver.Solve()
    if status == pywraplp.Solver.INFEASIBLE:
        return None
    if status != pywraplp.Solver.OPTIMAL:
        raise RuntimeError(f"The solver stopped without a best plan (status {status})")

    plan = {route: round(amount.solution_value(), 6) for route, amount in units.items()}
    savings = {depot: abs(round(limit.dual_value(), 6)) for depot, limit in limits.items()}
    return round(solver.Objective().Value(), 6), plan, savings
