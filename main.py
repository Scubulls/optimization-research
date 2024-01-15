import networkx as nx
import matplotlib.pyplot as plt

def create_and_initialise_graph():
    graph = nx.DiGraph()
    graph.add_edge("s", 1, capacity=10)
    graph.add_edge("s", 2, capacity=10)
    graph.add_edge(1, 2, capacity=2)
    graph.add_edge(1, 3, capacity=4)
    graph.add_edge(1, 4, capacity=8)
    graph.add_edge(2, 4, capacity=9)
    graph.add_edge(3, 2, capacity=6)
    graph.add_edge(3, "t", capacity=10)
    graph.add_edge(4, "t", capacity=10)
    return graph

def consume_flow_on_edge(graph, src, dst, flow):
    graph[src][dst]['capacity'] -= flow


def compute_and_annotate_maximum_flow(graph, src="s", dst="t"):
    flow_value, flow_dict = nx.maximum_flow(graph, src, dst)
    edge_labels_inflow = nx.get_edge_attributes(graph, 'capacity')
    for key, value in flow_dict.items():
        for inner_key, flow in value.items():
            edge_labels_inflow[(key, inner_key)] = 'C: ' + str(edge_labels_inflow[(key, inner_key)]) + ', F: ' + str(flow)
    print("Edge Labels Inflow:")
    print(edge_labels_inflow)
    return edge_labels_inflow


def plot_graph_and_flow(graph, edge_labels_inflow):
    pos = nx.spring_layout(graph)
    nx.draw_networkx(graph, pos, with_labels=True)
    nx.draw_networkx_edge_labels(graph, pos, edge_labels=edge_labels_inflow, label_pos=0.7)
    plt.show()


def main():
    graph = create_and_initialise_graph()
    consume_flow_on_edge(graph, 1, 2, 2)
    edge_labels_inflow = compute_and_annotate_maximum_flow(graph)
    plot_graph_and_flow(graph, edge_labels_inflow)


if __name__ == "__main__":
    main()