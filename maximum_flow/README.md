# Maximum Flow

A Python implementation of the Ford-Fulkerson algorithm. It finds how much can be sent from a source to a sink through a network whose connections have limited capacity, such as pipes, roads or data links.

![Example network with the flow and capacity of each edge and the minimum cut in orange](images/result.png)

## Result

At most **14** units can go from `s` to `t` in the example network:

| Step | Path | Units sent |
|---|---|---|
| 1 | s → 1 → 3 → t | 4 |
| 2 | s → 1 → 4 → t | 6 |
| 3 | s → 2 → 4 → t | 4 |

The bottleneck is the **minimum cut**: edges 1 → 3 (capacity 4) and 4 → t (capacity 10). Everything has to pass through one of them, so no more than 4 + 10 = 14 units can get through.

## How it works

1. Find a path from the source to the sink that still has spare capacity.
2. Send as much as the tightest edge on that path allows.
3. Record the same amount as backward capacity, so that a later path can undo a poor early choice.
4. Repeat until no path is left.

Paths are found with breadth-first search, a variant known as Edmonds-Karp. The algorithm is in [`ford_fulkerson.py`](ford_fulkerson.py) and uses only the Python standard library. NetworkX and Matplotlib are used for the picture and the tests.

## Run it

```bash
pip install -r ../requirements.txt
python main.py
```

To try another network, change `CAPACITIES` and `POSITIONS` in `main.py`.

## Tests

```bash
python -m unittest
```

The tests compare the result with NetworkX on 500 random networks. They also check that no edge exceeds its capacity, that flow is conserved at every node and that the maximum flow equals the minimum cut.
