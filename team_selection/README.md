# Team Selection

A racing team can sign at most two drivers and has a budget of $45 million. Which drivers are expected to score the most points? This is a knapsack problem with a limit on the number of picks. The figures are made up.

| Driver | Expected points | Cost ($ million) |
|---|---|---|
| Driver 1 | 25 | 30 |
| Driver 2 | 18 | 15 |
| Driver 3 | 12 | 10 |
| Driver 4 | 8 | 5 |

## Result

| Method | Team | Cost | Points |
|---|---|---|---|
| Best value for money first | Drivers 4 and 2 | 20 | 26 |
| Dynamic programming | Drivers 1 and 2 | 45 | **43** |

Driver 1 gives the fewest points per dollar, yet belongs in the best team. With only two places, choosing by value for money leaves more than half of the budget unused.

The two-driver limit matters too. Without it, drivers 1, 3 and 4 would score 45 points for the same money.

I first solved this with Excel Solver, which gives the same team.

## How it works

The program keeps a table with the best team for every team size and every amount of money. It goes through the drivers one by one. For each table entry it checks whether adding the driver to the best smaller, cheaper team beats the current one.

The code is in [`team.py`](team.py).

## Run it

```bash
python main.py
python -m unittest
```

The tests compare the result with trying every possible team in 500 random cases.
