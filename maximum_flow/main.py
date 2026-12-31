import argparse

import matplotlib.pyplot as plt
import networkx as nx

from ford_fulkerson import ford_fulkerson

CAPACITIES = {
    ("s", 1): 10,
    ("s", 2): 10,
    (1, 2): 2,
    (1, 3): 4,
    (1, 4): 8,
    (2, 4): 9,
    (3, 2): 6,
    (3, "t"): 10,
    (4, "t"): 10,
}

POSITIONS = {"s": (0, 1), 1: (1, 2), 2: (1, 0), 3: (2.4, 2), 4: (2.4, 0), "t": (3.4, 1)}


def print_result(maximum_flow, flow, steps, minimum_cut):
    for number, (path, amount) in enumerate(steps, start=1):
        print(f"Step {number}: {' -> '.join(map(str, path))}, send {amount}")
    print(f"\nMaximum flow: {maximum_flow}\n")
    for (u, v), capacity in CAPACITIES.items():
        note = "  minimum cut" if (u, v) in minimum_cut else ""
        print(f"{u} -> {v}: {flow[u, v]}/{capacity}{note}")


def draw(maximum_flow, flow, minimum_cut):
    graph = nx.DiGraph(list(CAPACITIES))
    colors = ["#c2410c" if edge in minimum_cut else "#64748b" for edge in graph.edges]
    labels = {edge: f"{flow[edge]}/{capacity}" for edge, capacity in CAPACITIES.items()}

    figure, axes = plt.subplots(figsize=(9, 5))
    nx.draw_networkx(graph, POSITIONS, ax=axes, node_size=1100, node_color="#1e3a8a",
                     font_color="white", edge_color=colors, width=2.5, arrowsize=22)
    nx.draw_networkx_edge_labels(graph, POSITIONS, labels, ax=axes, label_pos=0.65, rotate=False)
    axes.set_title(f"Maximum flow: {maximum_flow}   (flow/capacity, minimum cut in orange)")
    axes.axis("off")
    figure.tight_layout()
    return figure


def main():
    parser = argparse.ArgumentParser(description="Solve and draw the example network.")
    parser.add_argument("--save", metavar="FILE", help="save the picture instead of showing it")
    arguments = parser.parse_args()

    maximum_flow, flow, steps, minimum_cut = ford_fulkerson(CAPACITIES, "s", "t")
    print_result(maximum_flow, flow, steps, minimum_cut)
    figure = draw(maximum_flow, flow, minimum_cut)
    if arguments.save:
        figure.savefig(arguments.save, dpi=150)
    else:
        plt.show()


if __name__ == "__main__":
    main()
