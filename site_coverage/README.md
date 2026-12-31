# Site Coverage

A company wants to open distribution sites so that each of seven neighbourhoods is reached by at least one of them. Which sites do the job for the least money? This is a set cover problem. The figures are made up.

| Site | Cost (lira) | Neighbourhoods reached |
|---|---|---|
| North | 45,000 | 1, 2, 3 |
| Centre | 45,000 | 2, 3, 4, 5, 6 |
| South | 40,000 | 4, 5, 6 |
| East | 25,000 | 3, 6, 7 |
| West | 35,000 | 1, 4, 7 |

## Result

| Method | Sites | Cost (lira) |
|---|---|---|
| Lowest cost per new neighbourhood first | East, Centre, West | 105,000 |
| Integer programming | Centre, West | **80,000** |

East looks like the best deal at first, because it is the cheapest per neighbourhood. But Centre and West are needed anyway, and together they already reach everything East does.

The simple method is not always this far off. With random costs for the same five sites, it missed the best answer in 68 of 300 cases.

I first solved a smaller version, with three sites and two neighbourhoods, in Excel Solver. The program gives the same answer for it.

## How it works

There is one yes/no decision per site: open it or not. For every neighbourhood, at least one of the sites that reach it must be open. The goal is the lowest total cost. The SCIP solver, included in [Google OR-Tools](https://developers.google.com/optimization), finds the best choice.

The decisions must be whole numbers, because half a site cannot be opened. That is the difference from the [transportation](../transportation) problem.

The code is in [`coverage.py`](coverage.py).

## Run it

```bash
pip install -r ../requirements.txt
python main.py
python -m unittest
```

The tests compare the cost with trying every possible set of sites in 200 random cases.
