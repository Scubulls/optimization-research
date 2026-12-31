"""Split money between funds with linear programming in Google OR-Tools."""

from ortools.linear_solver import pywraplp


def best_mix(funds, max_risk, max_share):
    """
    Find the mix with the highest expected return.

    :param funds: {name: (expected yearly return, risk score)}
    :param max_risk: highest allowed average risk score
    :param max_share: largest part of the money one fund may get, from 0 to 1
    :return: (expected return, {name: share}), or None if no mix follows the rules.
    """
    solver = pywraplp.Solver.CreateSolver("GLOP")
    share = {name: solver.NumVar(0, max_share, str(name)) for name in funds}

    solver.Add(sum(share.values()) == 1)
    solver.Add(sum(risk * share[name] for name, (_, risk) in funds.items()) <= max_risk)

    solver.Maximize(sum(gain * share[name] for name, (gain, _) in funds.items()))
    status = solver.Solve()
    if status == pywraplp.Solver.INFEASIBLE:
        return None
    if status != pywraplp.Solver.OPTIMAL:
        raise RuntimeError(f"The solver stopped without a best mix (status {status})")

    mix = {name: abs(round(part.solution_value(), 6)) for name, part in share.items()}
    return round(solver.Objective().Value(), 6), mix
