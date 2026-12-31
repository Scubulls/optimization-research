"""Plan employee shifts with the CP-SAT solver from Google OR-Tools."""

from ortools.sat.python import cp_model

# Shifts start at 07:00, 15:00 and 23:00 and last 8 hours. These pairs, on one day
# and the next, would leave less than 11 hours of rest.
TOO_LITTLE_REST = [("Evening", "Morning"), ("Night", "Morning"), ("Night", "Evening")]


def plan_shifts(employees, days, needed, days_off, min_shifts, max_shifts, max_nights):
    """
    Find a schedule that follows every rule and refuses as few days off as possible.

    :param needed: {shift: number of people needed every day}
    :param days_off: set of (employee, day) requests
    :return: ({(employee, day): shift}, list of refused requests), or None if the
             rules cannot all be followed.
    """
    model = cp_model.CpModel()

    # One yes/no decision for every employee, day and shift.
    works = {
        (employee, day, shift): model.new_bool_var(f"{employee} {day} {shift}")
        for employee in employees for day in days for shift in needed
    }

    for day in days:
        for shift, people in needed.items():
            model.add(sum(works[employee, day, shift] for employee in employees) == people)

    for employee in employees:
        for day in days:
            model.add_at_most_one(works[employee, day, shift] for shift in needed)
        for today, tomorrow in zip(days, days[1:]):
            for first, second in TOO_LITTLE_REST:
                model.add_at_most_one(works[employee, today, first], works[employee, tomorrow, second])

        total = sum(works[employee, day, shift] for day in days for shift in needed)
        model.add(total >= min_shifts)
        model.add(total <= max_shifts)
        model.add(sum(works[employee, day, "Night"] for day in days) <= max_nights)

    # Working on a requested day off is allowed, but the solver avoids it when it can.
    model.minimize(sum(works[employee, day, shift] for employee, day in days_off for shift in needed))

    solver = cp_model.CpSolver()
    solver.parameters.num_workers = 1  # gives the same schedule on every run
    status = solver.solve(model)
    if status == cp_model.INFEASIBLE:
        return None
    if status != cp_model.OPTIMAL:
        raise RuntimeError(f"No proven best schedule: {solver.status_name(status)}")

    schedule = {(employee, day): shift for (employee, day, shift), used in works.items() if solver.value(used)}
    refused = sorted(request for request in days_off if request in schedule)
    return schedule, refused
