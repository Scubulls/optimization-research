from transport import plan_deliveries

# Made-up example data: cost per unit in lira, and units available or needed.
COSTS = {
    ("North depot", "Site 1"): 15, ("North depot", "Site 2"): 20, ("North depot", "Site 3"): 25,
    ("South depot", "Site 1"): 10, ("South depot", "Site 2"): 30, ("South depot", "Site 3"): 15,
}
CAPACITY = {"North depot": 500, "South depot": 400}
DEMAND = {"Site 1": 300, "Site 2": 200, "Site 3": 350}


def main():
    total, plan, savings = plan_deliveries(COSTS, CAPACITY, DEMAND)
    for (depot, site), units in plan.items():
        if units:
            print(f"{depot} -> {site}: {units:g} units")
    print(f"Total cost: {total:g} lira")
    for depot, saving in savings.items():
        print(f"One more unit of capacity at {depot} saves {saving:g} lira")


if __name__ == "__main__":
    main()
