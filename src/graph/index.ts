import type { DependencyGraph, PackageNode } from './types.js';

export function createGraph(rootId: string, rootName: string, rootVersion: string): DependencyGraph {
  const graph: DependencyGraph = {
    rootId,
    rootName,
    rootVersion,
    nodes: new Map(),
    outgoing: new Map(),
    incoming: new Map()
  };

  addNode(graph, {
    id: rootId,
    name: rootName,
    version: rootVersion,
    kind: 'direct',
    packagePath: ''
  });

  return graph;
}

export function addNode(graph: DependencyGraph, node: PackageNode): void {
  if (!graph.nodes.has(node.id)) {
    graph.nodes.set(node.id, node);
    graph.outgoing.set(node.id, new Set());
    graph.incoming.set(node.id, new Set());
  }
}

export function addEdge(graph: DependencyGraph, fromId: string, toId: string): void {
  if (!graph.outgoing.has(fromId)) graph.outgoing.set(fromId, new Set());
  if (!graph.incoming.has(fromId)) graph.incoming.set(fromId, new Set());
  if (!graph.outgoing.has(toId)) graph.outgoing.set(toId, new Set());
  if (!graph.incoming.has(toId)) graph.incoming.set(toId, new Set());

  graph.outgoing.get(fromId)!.add(toId);
  graph.incoming.get(toId)!.add(fromId);
}
