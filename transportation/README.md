# Transportation

Two depots supply three project sites. Every delivery has a cost per unit, and each depot has a limited stock. What is the cheapest way to give every site what it needs? The figures are made up.

| Cost per unit (lira) | Site 1 | Site 2 | Site 3 | Available |
|---|---|---|---|---|
| North depot | 15 | 20 | 25 | 500 |
| South depot | 10 | 30 | 15 | 400 |
| **Needed** | 300 | 200 | 350 | |

## Result

The cheapest plan costs **13,500 lira**:

| Units | Site 1 | Site 2 | Site 3 |
|---|---|---|---|
| North depot | 250 | 200 | 0 |
| South depot | 50 | 0 | 350 |

South is cheaper for Site 1, but it runs out of stock. Its units are worth more at Site 3, so North supplies most of Site 1.

The model also shows where more capacity would help. One more unit at South saves 5 lira, while one more at North saves nothing, because North still has 50 units left.

I first solved this with Excel Solver, which gives the same plan.

## How it works

This is a linear program. The decisions are how many units to send on each of the six routes. The constraints are the stock of each depot and the need of each site, and the goal is the lowest total cost. The GLOP solver from [Google OR-Tools](https://developers.google.com/optimization) finds the best plan.

The saving per extra unit is called the shadow price. It holds for small changes in capacity.

The code is in [`transport.py`](transport.py).

## Run it

```bash
pip install -r ../requirements.txt
python main.py
python -m unittest
```

The tests compare the cost with trying every possible plan in 200 small random cases. They also add one unit of capacity and check that the saving is right.
