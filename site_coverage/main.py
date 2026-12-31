from coverage import choose_by_cost_per_area, choose_sites

# Made-up example data: cost in lira, and the neighbourhoods each site reaches.
COSTS = {"North": 45000, "Centre": 45000, "South": 40000, "East": 25000, "West": 35000}
COVERS = {
    "North": {1, 2, 3},
    "Centre": {2, 3, 4, 5, 6},
    "South": {4, 5, 6},
    "East": {3, 6, 7},
    "West": {1, 4, 7},
}


def print_sites(title, cost, sites):
    print(f"{title}: {', '.join(sites)} ({cost:,} lira)")


if __name__ == "__main__":
    print_sites("Lowest cost per new neighbourhood first", *choose_by_cost_per_area(COSTS, COVERS))
    print_sites("Integer programming", *choose_sites(COSTS, COVERS))
