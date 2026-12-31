# Vehicle Routing

Three vans deliver parcels to ten customers and return to the depot. Each van carries at most 12 parcels. Which van visits whom, and in what order, so that the total distance is as short as possible? The customers are made up, and distances are counted in blocks on a street grid.

## Result

| Method | Total distance |
|---|---|
| Nearest customer first | 56 blocks |
| CP-SAT | **52 blocks** |

| Route | Distance | Parcels |
|---|---|---|
| depot, G, A, C, depot | 16 | 7 |
| depot, H, E, I, F, depot | 18 | 12 |
| depot, J, B, D, depot | 18 | 10 |

Always driving to the nearest customer looks sensible, but it leaves awkward customers for the end. In 40 random cases of the same size it gave longer routes 37 times, by 22% on average over all cases.

A route can be driven in either direction, and other plans may be equally short, so another version of OR-Tools may print different routes.

## How it works

There is one yes/no decision for every ordered pair of places: does a van drive from the first straight to the second? With the depot and ten customers that makes 11 × 10 = 110 decisions.

- The chosen drives must form loops through the depot that visit every customer once. CP-SAT has a ready-made constraint for this.
- At most three loops leave the depot.
- The model counts the parcels delivered along each route, and the count may not go above 12.

The CP-SAT solver from [Google OR-Tools](https://developers.google.com/optimization) then finds the shortest plan and proves that no other plan is shorter.

The code is in [`routing.py`](routing.py).

## Run it

```bash
pip install -r ../requirements.txt
python main.py
python -m unittest
```

The tests compare the distance with trying every possible plan in 60 random cases with up to five customers.

## Limits

Proving the best plan gets much harder as customers are added. For large problems, OR-Tools has a separate routing library that looks for good plans without proving they are the best.
