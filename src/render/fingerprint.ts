import type { DependencyGraph, PackageNode } from '../graph/types.js';

export interface FingerprintNode {
  id: string;
  name: string;
  version: string;
  x: number;
  y: number;
  descendantCount: number;
  kind: 'direct' | 'dev' | 'transitive';
}

export interface FingerprintEdge {
  fromId: string;
  toId: string;
}

export interface FingerprintData {
  nodes: FingerprintNode[];
  edges: FingerprintEdge[];
  rootName: string;
  rootVersion: string;
}

/**
 * Select the most structurally important packages for the fingerprint.
 * Uses deterministic selection: rank direct deps by descendant count,
 * take top N, stable-sort by name as tie-breaker.
 */
export function selectFingerprintNodes(
  graph: DependencyGraph,
  topDeps: PackageNode[],
  limit: number = 8
): FingerprintData {
  const nodes: FingerprintNode[] = [];
  const edges: FingerprintEdge[] = [];
  const addedIds = new Set<string>();
  
  nodes.push({
    id: graph.rootId,
    name: graph.rootName || 'root',
    version: graph.rootVersion || '',
    x: 0, y: 0,
    descendantCount: graph.nodes.size - 1,
    kind: 'direct'
  });
  addedIds.add(graph.rootId);
  
  const selectedDirect = topDeps.slice(0, limit);
  selectedDirect.sort((a, b) => a.name.localeCompare(b.name));
  
  for (const dep of selectedDirect) {
    if (!addedIds.has(dep.id)) {
      nodes.push({
        id: dep.id,
        name: dep.name,
        version: dep.version,
        x: 0, y: 0,
        descendantCount: 0,
        kind: dep.kind as any
      });
      addedIds.add(dep.id);
      edges.push({ fromId: graph.rootId, toId: dep.id });
    }
    
    const outgoing = graph.outgoing.get(dep.id);
    if (outgoing && outgoing.size > 0) {
      const subDeps = Array.from(outgoing)
        .map(id => graph.nodes.get(id)!)
        .filter(n => n)
        .sort((a, b) => {
          const aCount = graph.outgoing.get(a.id)?.size || 0;
          const bCount = graph.outgoing.get(b.id)?.size || 0;
          if (aCount !== bCount) return bCount - aCount;
          return a.name.localeCompare(b.name);
        })
        .slice(0, 2);
        
      for (const sub of subDeps) {
        if (!addedIds.has(sub.id)) {
          nodes.push({
            id: sub.id,
            name: sub.name,
            version: sub.version,
            x: 0, y: 0,
            descendantCount: 0,
            kind: sub.kind as any
          });
          addedIds.add(sub.id);
        }
        edges.push({ fromId: dep.id, toId: sub.id });
      }
    }
  }
  
  return {
    nodes,
    edges,
    rootName: graph.rootName || 'root',
    rootVersion: graph.rootVersion || ''
  };
}
