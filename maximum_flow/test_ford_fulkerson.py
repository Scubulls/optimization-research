import random
import unittest

import networkx as nx

from ford_fulkerson import ford_fulkerson


class FordFulkersonTest(unittest.TestCase):
    def test_later_path_can_undo_earlier_flow(self):
        # The first path takes s-a-b-t. Reaching 2 means undoing the flow on a-b.
        capacities = {
            ("s", "a"): 1, ("a", "b"): 1, ("b", "t"): 1,
            ("s", "c"): 1, ("c", "d"): 1, ("d", "b"): 1,
            ("a", "e"): 1, ("e", "f"): 1, ("f", "t"): 1,
        }
        maximum_flow, flow, _, _ = ford_fulkerson(capacities, "s", "t")
        self.assertEqual(maximum_flow, 2)
        self.assertEqual(flow["a", "b"], 0)

    def test_no_route(self):
        self.assertEqual(ford_fulkerson({("s", 1): 5, (2, "t"): 5}, "s", "t")[0], 0)

    def test_invalid_input(self):
        with self.assertRaises(ValueError):
            ford_fulkerson({("s", "t"): -1}, "s", "t")
        with self.assertRaises(ValueError):
            ford_fulkerson({("s", "t"): 1}, "s", "s")

    def test_random_networks_match_networkx(self):
        generator = random.Random(1)
        for _ in range(500):
            size = generator.randint(2, 9)
            capacities = {
                (u, v): generator.randint(0, 12)
                for u in range(size) for v in range(size)
                if u != v and generator.random() < 0.45
            }
            graph = nx.DiGraph()
            graph.add_nodes_from(range(size))
            graph.add_edges_from((u, v, {"capacity": c}) for (u, v), c in capacities.items())

            maximum_flow, flow, _, cut = ford_fulkerson(capacities, 0, size - 1)

            self.assertEqual(maximum_flow, nx.maximum_flow_value(graph, 0, size - 1))
            self.assertEqual(maximum_flow, sum(capacities[edge] for edge in cut))
            for edge, amount in flow.items():
                self.assertTrue(0 <= amount <= capacities[edge])
            for node in range(size):
                out = sum(a for (u, _), a in flow.items() if u == node)
                into = sum(a for (_, v), a in flow.items() if v == node)
                expected = {0: maximum_flow, size - 1: -maximum_flow}.get(node, 0)
                self.assertEqual(out - into, expected)


if __name__ == "__main__":
    unittest.main()
