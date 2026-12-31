# Optimization Research

Seven everyday planning questions, answered in Python with open source tools. How much can a network carry? Which sites should open? Who works on Saturday? Each folder covers one problem: the question, the result, how the method works and tests that check the answer.

**[Try the interactive demo](https://scubulls.github.io/optimization-research/)**

![A network of six nodes with the flow on each edge. The two edges that limit the total are orange.](maximum_flow/images/result.png)

*The maximum flow example: 14 units get through, and the two orange edges are the bottleneck.*

## Problems

| Problem | Question | Result for the example |
|---|---|---|
| [Maximum flow](maximum_flow) | How much can a network carry, and where is the bottleneck? | 14 units, limited by two edges |
| [Team selection](team_selection) | Which drivers score the most points within a budget? | 43 points; picking by value for money gives 26 |
| [Transportation](transportation) | What is the cheapest way to supply every site? | $13,500, and which depot is worth expanding |
| [Portfolio](portfolio) | Which mix of funds returns the most for a given risk? | 10.125% expected return at a risk limit of 5.5 |
| [Site coverage](site_coverage) | Which sites reach every neighbourhood for the least money? | $80,000; a simple rule gives $105,000 |
| [Shift scheduling](shift_scheduling) | Who works which shift, given the rules and requested days off? | 7 of 8 requested days off granted |
| [Vehicle routing](vehicle_routing) | Which van visits which customers, and in what order? | 52 blocks; nearest customer first gives 56 |

The figures in the examples are made up.

## Try it in the browser

The [interactive demo](https://scubulls.github.io/optimization-research/) covers all seven problems. Drag customers around, pick your own team or ask for days off, then compare your answer with a simple rule and the best possible one. It also works offline: download the repository and open `demo/index.html`.

OR-Tools does not run in a browser, so the page uses small exact solvers written in JavaScript. With Node.js installed, `python -m unittest` in the `demo` folder checks that they agree with the Python versions on random cases.

## What the examples show

- **The obvious choice can be wrong.** In team selection, site coverage and vehicle routing, a sensible rule of thumb gives a worse answer than the solver.
- **Only the bottleneck matters.** In the transportation example, one more unit of stock saves $5 at the South depot and nothing at the North depot, which still has units left.
- **Some wishes cannot all be granted.** In shift scheduling, three people ask for Saturday off, but four of the six have to work. The solver proves that one refusal is the minimum.

## Methods and tools

| Method | When it fits | Used for | Solved with |
|---|---|---|---|
| Ford-Fulkerson | Sending as much as possible through a network | Maximum flow | Own code |
| Dynamic programming | Choices that build on the best answers to smaller problems | Team selection | Own code |
| Linear programming | Amounts that can be split freely | Transportation, portfolio | OR-Tools, GLOP |
| Integer programming | Yes/no decisions with costs | Site coverage | OR-Tools, SCIP |
| Constraint programming | Many yes/no decisions with strict rules | Shift scheduling, vehicle routing | OR-Tools, CP-SAT |

[Google OR-Tools](https://developers.google.com/optimization) provides the three solvers. [NetworkX](https://networkx.org) checks the maximum flow results and, with [Matplotlib](https://matplotlib.org), draws the network.

## How the results are checked

A solver can give the best answer to a wrongly written model, so the tests compare the results with a second method on small random cases:

- **Maximum flow:** NetworkX.
- **Portfolio:** an exact check of every corner of the allowed region.
- **The other five:** trying every possible answer.

Team selection, transportation, portfolio and a smaller version of site coverage also match the models I first built in Excel Solver.

## Run it

Needs Python 3.12 or newer. From the main folder:

```bash
pip install -r requirements.txt
cd transportation
python main.py
python -m unittest
```

The last two commands work in every problem folder. To try your own numbers, change the values at the top of its `main.py`.

## Credits

The interactive demo was designed and written by [Claude](https://claude.com), Anthropic's AI model, at my request. Claude also helped write the Python versions, their tests and these pages.

## Background

I studied Management Information Systems. The maximum flow problem started as a project for the MIS 077 course, and several others as Excel Solver exercises. I moved them to Python to compare different optimization methods and test the answers properly.

## License

[MIT](LICENSE)
