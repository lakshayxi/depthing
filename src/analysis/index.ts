import type { DependencyGraph, PackageNode, GraphStats, DuplicatePackage, PackageDetails, DependencyKind } from '../graph/types.js';

function sortNodes(nodes: PackageNode[]): PackageNode[] {
  return nodes.sort((a, b) => {
    if (a.name !== b.name) return a.name.localeCompare(b.name);
    return a.version.localeCompare(b.version);
  });
}

export function getAllPackagesSorted(graph: DependencyGraph): PackageNode[] {
  return sortNodes(Array.from(graph.nodes.values()).filter(n => n.id !== graph.rootId));
}

export function computeMaxDepth(graph: DependencyGraph): number {
  let max = 0;
  const queue: { id: string, depth: number }[] = [{ id: graph.rootId, depth: 0 }];
  const visited = new Set<string>();
  
  while (queue.length > 0) {
    const { id, depth } = queue.shift()!;
    if (depth > max) max = depth;
    visited.add(id);
    
    const outgoing = graph.outgoing.get(id);
    if (outgoing) {
      for (const to of outgoing) {
        if (!visited.has(to)) {
          queue.push({ id: to, depth: depth + 1 });
        }
      }
    }
  }
  return max;
}

export function findDuplicates(graph: DependencyGraph): DuplicatePackage[] {
  const byName = new Map<string, PackageNode[]>();
  for (const node of graph.nodes.values()) {
    if (node.id === graph.rootId) continue;
    if (!byName.has(node.name)) byName.set(node.name, []);
    byName.get(node.name)!.push(node);
  }
  
  const duplicates: DuplicatePackage[] = [];
  for (const [name, nodes] of byName.entries()) {
    const versions = Array.from(new Set(nodes.map(n => n.version))).sort();
    if (versions.length > 1) {
      duplicates.push({
        name,
        versions,
        nodeIds: nodes.map(n => n.id).sort()
      });
    }
  }
  return duplicates.sort((a, b) => a.name.localeCompare(b.name));
}

export function computeStats(graph: DependencyGraph): GraphStats {
  let directCount = 0;
  let devCount = 0;
  let transitiveCount = 0;
  
  for (const node of graph.nodes.values()) {
    if (node.id === graph.rootId) continue;
    if (node.kind === 'direct') directCount++;
    else if (node.kind === 'dev') devCount++;
    else if (node.kind === 'transitive') transitiveCount++;
  }
  
  let edgeCount = 0;
  for (const edges of graph.outgoing.values()) {
    edgeCount += edges.size;
  }
  
  return {
    totalPackages: graph.nodes.size - 1, // exclude root
    directCount,
    devCount,
    transitiveCount,
    edgeCount,
    maxDepth: computeMaxDepth(graph),
    duplicateCount: findDuplicates(graph).length
  };
}

export function getDirectDependencies(graph: DependencyGraph, nodeId: string): PackageNode[] {
  const outgoing = graph.outgoing.get(nodeId);
  if (!outgoing) return [];
  const deps = Array.from(outgoing).map(id => graph.nodes.get(id)!).filter(Boolean);
  return sortNodes(deps);
}

export function getReverseDependencies(graph: DependencyGraph, nodeId: string): PackageNode[] {
  const incoming = graph.incoming.get(nodeId);
  if (!incoming) return [];
  const deps = Array.from(incoming).map(id => graph.nodes.get(id)!).filter(Boolean);
  return sortNodes(deps);
}

export function findShortestPath(graph: DependencyGraph, targetId: string): string[] {
  if (targetId === graph.rootId) return [graph.rootId];
  
  const queue: string[] = [graph.rootId];
  const parent = new Map<string, string | null>();
  parent.set(graph.rootId, null);
  
  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current === targetId) {
      const path: string[] = [];
      let curr: string | null = current;
      while (curr) {
        path.unshift(curr);
        curr = parent.get(curr)!;
      }
      return path;
    }
    
    const outgoing = graph.outgoing.get(current);
    if (outgoing) {
      for (const to of outgoing) {
        if (!parent.has(to)) {
          parent.set(to, current);
          queue.push(to);
        }
      }
    }
  }
  return [];
}

export function getPackageDetails(graph: DependencyGraph, nodeId: string): PackageDetails {
  const node = graph.nodes.get(nodeId)!;
  const dependsOn = getDirectDependencies(graph, nodeId);
  const requiredBy = getReverseDependencies(graph, nodeId);
  const pathFromRoot = findShortestPath(graph, nodeId);
  
  const duplicates = findDuplicates(graph);
  const duplicateVersions = duplicates.find(d => d.name === node.name) || null;
  
  return {
    node,
    dependsOn,
    requiredBy,
    pathFromRoot,
    duplicateVersions,
    dependentCount: requiredBy.length
  };
}

export function searchPackages(graph: DependencyGraph, query: string): PackageNode[] {
  const lowerQuery = query.toLowerCase();
  const matched = Array.from(graph.nodes.values()).filter(n => 
    n.id !== graph.rootId && n.name.toLowerCase().includes(lowerQuery)
  );
  return sortNodes(matched);
}

export function filterPackages(graph: DependencyGraph, filter: DependencyKind | 'all' | 'duplicate'): PackageNode[] {
  if (filter === 'all') return getAllPackagesSorted(graph);
  
  if (filter === 'duplicate') {
    const duplicates = findDuplicates(graph);
    const dupNames = new Set(duplicates.map(d => d.name));
    const matched = Array.from(graph.nodes.values()).filter(n => n.id !== graph.rootId && dupNames.has(n.name));
    return sortNodes(matched);
  }
  
  const matched = Array.from(graph.nodes.values()).filter(n => n.id !== graph.rootId && n.kind === filter);
  return sortNodes(matched);
}

export function getTopDependenciesByReach(graph: DependencyGraph, limit: number): PackageNode[] {
  const rootOutgoing = graph.outgoing.get(graph.rootId) || new Set<string>();
  
  const scores = new Map<string, number>();
  
  for (const depId of rootOutgoing) {
    const visited = new Set<string>();
    const queue = [depId];
    visited.add(depId);
    
    while (queue.length > 0) {
      const curr = queue.shift()!;
      const outgoing = graph.outgoing.get(curr);
      if (outgoing) {
        for (const to of outgoing) {
          if (!visited.has(to)) {
            visited.add(to);
            queue.push(to);
          }
        }
      }
    }
    scores.set(depId, visited.size);
  }
  
  const directDeps = Array.from(rootOutgoing).map(id => graph.nodes.get(id)!);
  directDeps.sort((a, b) => {
    const scoreA = scores.get(a.id) || 0;
    const scoreB = scores.get(b.id) || 0;
    if (scoreA !== scoreB) return scoreB - scoreA;
    return a.name.localeCompare(b.name);
  });
  
  return directDeps.slice(0, limit);
}
