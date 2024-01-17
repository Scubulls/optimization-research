import networkx as nx
import matplotlib.pyplot as plt


def create_and_initialise_graph():
    """
    Creates and initializes a directed graph with nodes and edges.

    :return: A directed graph initialized with nodes and edges.
    """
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
    """
        Consume the given flow on the specified edge in the graph.

        :param graph: The graph object containing the edge.
        :param src: The source vertex of the edge.
        :param dst: The destination vertex of the edge.
        :param flow: The amount of flow to consume.
        :return: None
    """
    graph[src][dst]['capacity'] -= flow


def compute_and_annotate_maximum_flow(graph, src="s", dst="t"):
    """
    Compute the maximum flow and annotate the edges of the graph with the flow value.

    :param graph: A NetworkX graph representing the flow network.
    :param src: The source node from which the flow starts. Defaults to "s".
    :param dst: The sink node where the flow ends. Defaults to "t".
    :return: A dictionary mapping each edge in the graph to a string representing its capacity and flow value.
    """
    flow_value, flow_dict = nx.maximum_flow(graph, src, dst)

    full_mapping = {}
    for edge in graph.edges():
        flow = flow_dict[edge[0]][edge[1]] if edge[1] in flow_dict[edge[0]] else 0
        flow_value, capacity_value = flow, graph[edge[0]][edge[1]]['capacity']
        full_mapping[edge] = 'C: ' + str(capacity_value) + ', F: ' + str(flow_value)

    print("Full Mapping:")
    print(full_mapping)
    return full_mapping


def plot_graph_and_flow(graph, edge_labels_inflow):
    """
    :param graph: The graph object representing the network structure.
    :param edge_labels_inflow: The dictionary containing the edge labels representing the inflow values.

    :return: None

    """
    pos = nx.spring_layout(graph)
    nx.draw_networkx(graph, pos, with_labels=True)
    nx.draw_networkx_edge_labels(graph, pos, edge_labels=edge_labels_inflow, label_pos=0.7)
    plt.show()


def main():
    """
    Main method that performs the following steps:
    1. Create and initialize a graph.
    2. Consume flow on an edge.
    3. Compute and annotate the maximum flow on the graph.
    4. Plot the graph and its flow.

    :return: None
    """
    graph = create_and_initialise_graph()
    consume_flow_on_edge(graph, 1, 2, 2)
    full_mapping = compute_and_annotate_maximum_flow(graph)
    plot_graph_and_flow(graph, full_mapping)


if __name__ == "__main__":
    main()
