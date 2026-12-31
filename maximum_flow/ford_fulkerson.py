"""Ford-Fulkerson maximum flow, written without a graph library."""

from collections import deque


def find_augmenting_path(residual, source, sink):
    """Return the shortest path with spare capacity from source to sink, or None."""
    previous = {source: None}
    queue = deque([source])
    while queue:
        node = queue.popleft()
        for neighbour, spare in residual[node].items():
            if spare > 0 and neighbour not in previous:
                previous[neighbour] = node
                if neighbour == sink:
                    path = [sink]
                    while previous[path[-1]] is not None:
                        path.append(previous[path[-1]])
                    return path[::-1]
                queue.append(neighbour)
    return None


def reachable_nodes(residual, source):
    """Return every node that can still be reached from source."""
    seen = {source}
    stack = [source]
    while stack:
        for neighbour, spare in residual[stack.pop()].items():
            if spare > 0 and neighbour not in seen:
                seen.add(neighbour)
                stack.append(neighbour)
    return seen


def ford_fulkerson(capacities, source, sink):
    """
    Find the maximum flow from source to sink.

    :param capacities: {(from, to): capacity} with whole, non-negative capacities.
    :return: (maximum flow, {(from, to): flow}, steps, minimum cut), where steps is a
             list of (path, amount) and the minimum cut is a list of edges.
    """
    if source == sink:
        raise ValueError("source and sink must be different")
    if any(capacity < 0 for capacity in capacities.values()):
        raise ValueError("capacities cannot be negative")

    # residual[u][v] is how much more can be sent from u to v. Each edge also gets a
    # backward entry, which lets a later path undo flow that an earlier path sent.
    residual = {source: {}, sink: {}}
    for (u, v), capacity in capacities.items():
        residual.setdefault(u, {}).setdefault(v, 0)
        residual.setdefault(v, {}).setdefault(u, 0)
        residual[u][v] += capacity

    steps = []
    while path := find_augmenting_path(residual, source, sink):
        edges = list(zip(path, path[1:]))
        amount = min(residual[u][v] for u, v in edges)
        for u, v in edges:
            residual[u][v] -= amount
            residual[v][u] += amount
        steps.append((path, amount))

    flow = {(u, v): max(0, capacity - residual[u][v]) for (u, v), capacity in capacities.items()}
    source_side = reachable_nodes(residual, source)
    minimum_cut = [(u, v) for u, v in capacities if u in source_side and v not in source_side]
    return sum(amount for _, amount in steps), flow, steps, minimum_cut
