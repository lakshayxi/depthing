import type { FingerprintData } from './fingerprint.js';

/**
 * Assign x,y positions to fingerprint nodes using a layered layout.
 * Layer 0: root node (top center)
 * Layer 1: direct dependencies (evenly spaced below root)
 * Layer 2: selected sub-dependencies (below their parents)
 *
 * All positions are deterministic: derived from node order and count.
 */
export function computeLayout(data: FingerprintData, width: number, _height: number): FingerprintData {
  if (data.nodes.length === 0) return data;
  
  const rootId = data.nodes[0].id;
  const rootNode = data.nodes[0];
  
  // Layer 0: root node (top center)
  rootNode.x = Math.round(width / 2);
  rootNode.y = 50;
  
  // Find direct deps (children of root)
  const rootEdges = data.edges.filter(e => e.fromId === rootId);
  const directDepIds = rootEdges.map(e => e.toId);
  
  // Layer 1: direct dependencies
  const N = directDepIds.length;
  directDepIds.forEach((id, i) => {
    const node = data.nodes.find(n => n.id === id);
    if (node) {
      node.x = Math.round((i + 1) * width / (N + 1));
      node.y = 150;
    }
  });
  
  // Layer 2: sub-dependencies
  for (const directId of directDepIds) {
    const directNode = data.nodes.find(n => n.id === directId);
    if (!directNode) continue;
    
    const subEdges = data.edges.filter(e => e.fromId === directId);
    const subIds = subEdges.map(e => e.toId);
    
    subIds.forEach((subId, j) => {
      const node = data.nodes.find(n => n.id === subId);
      if (node && node.y === 0) {
        const offset = subIds.length === 1 ? 0 : (j === 0 ? -30 : 30);
        node.x = directNode.x + offset;
        node.y = 250;
      }
    });
  }
  
  return data;
}
