# Optimization Research

Optimization problems solved in Python with open source tools. Each folder covers one problem: the question, how the method works, the result and tests.

| Problem | Question | Method | Tool |
|---|---|---|---|
| [Maximum flow](maximum_flow) | How much can a network carry, and where is the bottleneck? | Ford-Fulkerson | Own code |
| [Team selection](team_selection) | Which drivers score the most points within a budget? | Dynamic programming | Own code |
| [Transportation](transportation) | What is the cheapest way to supply every site? | Linear programming | OR-Tools (GLOP) |
| [Portfolio](portfolio) | Which mix of funds returns the most for a given risk? | Linear programming | OR-Tools (GLOP) |
| [Site coverage](site_coverage) | Which sites reach every neighbourhood for the least money? | Integer programming | OR-Tools (SCIP) |
| [Shift scheduling](shift_scheduling) | Who works which shift, given the rules and requested days off? | Constraint programming | OR-Tools (CP-SAT) |
| [Vehicle routing](vehicle_routing) | Which van visits which customers, and in what order? | Constraint programming | OR-Tools (CP-SAT) |

## Tools

- [Google OR-Tools](https://developers.google.com/optimization) provides the solvers GLOP, SCIP and CP-SAT.
- [NetworkX](https://networkx.org) checks the maximum flow results and, with [Matplotlib](https://matplotlib.org), draws the network.

## Run it

Needs Python 3.12 or newer.

```bash
pip install -r requirements.txt
cd transportation
python main.py
python -m unittest
```

The same two Python commands work in every folder.

## Background

I studied Management Information Systems. The maximum flow problem comes from a project for the MIS 077 course. I first solved team selection, transportation, portfolio and a smaller version of site coverage with Excel Solver, and the Python versions give the same results.
