# Optimization Research

Optimization problems solved in Python. Each folder covers one problem: the question, how the method works, the result and tests.

| Problem | Question | Method |
|---|---|---|
| [Maximum flow](maximum_flow) | How much can a network carry, and where is the bottleneck? | Ford-Fulkerson |
| [Team selection](team_selection) | Which drivers score the most points within a budget? | Dynamic programming |
| [Transportation](transportation) | What is the cheapest way to supply every site? | Linear programming with Google OR-Tools |
| [Shift scheduling](shift_scheduling) | Who works which shift, given the rules and requested days off? | Constraint programming with Google OR-Tools |

The first two algorithms are written without an optimization library.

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

I studied Management Information Systems. The maximum flow problem comes from a project for the MIS 077 course. I first solved team selection and transportation with Excel Solver, and the Python versions give the same results.
