"""Plan delivery routes with the CP-SAT solver from Google OR-Tools."""

from ortools.sat.python import cp_model


def distance(a, b):
    """Distance in blocks on a street grid."""
    return abs(a[0] - b[0]) + abs(a[1] - b[1])


def route_length(depot, customers, route):
    stops = [depot, *(customers[name][0] for name in route), depot]
    return sum(distance(a, b) for a, b in zip(stops, stops[1:]))


def plan_routes(depot, customers, vehicles, capacity):
    """
    Find the shortest routes that visit every customer once and return to the depot.

    :param depot: (x, y)
    :param customers: {name: ((x, y), parcels)}, with at least one customer
    :param vehicles: number of vehicles available
    :param capacity: parcels one vehicle can carry
    :return: (total distance, list of routes), or None if the parcels do not fit.
    """
    names = list(customers)
    places = [depot] + [customers[name][0] for name in names]
    parcels = [0] + [customers[name][1] for name in names]
    if max(parcels) > capacity or sum(parcels) > vehicles * capacity:
        return None

    model = cp_model.CpModel()

    # One yes/no decision for every ordered pair of places: does a vehicle drive from
    # the first straight to the second? Place 0 is the depot.
    drives = {
        (i, j): model.new_bool_var(f"{i} to {j}")
        for i in range(len(places)) for j in range(len(places)) if i != j
    }

    # The chosen drives must form loops that all pass through the depot.
    model.add_multiple_circuit([(i, j, used) for (i, j), used in drives.items()])
    model.add(sum(used for (i, _), used in drives.items() if i == 0) <= vehicles)

    # Parcels delivered so far, counted along each route.
    delivered = [model.new_int_var(amount, capacity, f"delivered {i}") for i, amount in enumerate(parcels)]
    for (i, j), used in drives.items():
        if i and j:
            model.add(delivered[j] >= delivered[i] + parcels[j]).only_enforce_if(used)

    model.minimize(sum(distance(places[i], places[j]) * used for (i, j), used in drives.items()))

    solver = cp_model.CpSolver()
    solver.parameters.num_workers = 1  # gives the same routes on every run
    status = solver.solve(model)
    if status == cp_model.INFEASIBLE:
        return None
    if status != cp_model.OPTIMAL:
        raise RuntimeError(f"No proven best routes: {solver.status_name(status)}")

    following = {i: j for (i, j), used in drives.items() if i and solver.value(used)}
    routes = []
    for (i, place), used in drives.items():
        if i == 0 and solver.value(used):
            route = []
            while place:
                route.append(names[place - 1])
                place = following[place]
            routes.append(route)
    return round(solver.objective_value), routes


def plan_by_nearest(depot, customers, capacity):
    """Always drive to the nearest customer whose parcels still fit. Ignores the vehicle limit."""
    waiting = list(customers)
    routes = []
    while waiting:
        route, place, space = [], depot, capacity
        while fitting := [name for name in waiting if customers[name][1] <= space]:
            name = min(fitting, key=lambda option: distance(place, customers[option][0]))
            waiting.remove(name)
            route.append(name)
            place = customers[name][0]
            space -= customers[name][1]
        if not route:
            raise ValueError("A customer has more parcels than one vehicle can carry")
        routes.append(route)
    return sum(route_length(depot, customers, route) for route in routes), routes
