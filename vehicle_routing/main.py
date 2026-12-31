from routing import plan_by_nearest, plan_routes, route_length

DEPOT = (5, 5)
VEHICLES = 3
CAPACITY = 12

# Made-up example data: (position on the street grid, parcels).
CUSTOMERS = {
    "A": ((1, 8), 3), "B": ((2, 2), 4), "C": ((4, 9), 2), "D": ((6, 1), 3), "E": ((9, 3), 4),
    "F": ((8, 8), 3), "G": ((3, 6), 2), "H": ((7, 4), 2), "I": ((9, 6), 3), "J": ((1, 4), 3),
}


def print_routes(title, total, routes):
    print(f"{title}: {total} blocks")
    for number, route in enumerate(routes, start=1):
        parcels = sum(CUSTOMERS[name][1] for name in route)
        length = route_length(DEPOT, CUSTOMERS, route)
        print(f"  Vehicle {number}: depot -> {' -> '.join(route)} -> depot ({length} blocks, {parcels} parcels)")


if __name__ == "__main__":
    print_routes("Nearest customer first", *plan_by_nearest(DEPOT, CUSTOMERS, CAPACITY))
    print_routes("CP-SAT", *plan_routes(DEPOT, CUSTOMERS, VEHICLES, CAPACITY))
