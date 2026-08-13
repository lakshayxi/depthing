import type { DependencyGraph, GraphStats, PackageNode, DuplicatePackage } from '../graph/types.js';
import { selectFingerprintNodes } from './fingerprint.js';
import { computeLayout } from './layout.js';

function escapeXml(unsafe: string): string {
  return unsafe.replace(/[<>&'"]/g, c => {
    switch (c) {
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '&': return '&amp;';
      case '\'': return '&apos;';
      case '"': return '&quot;';
      default: return c;
    }
  });
}

/**
 * Generate a self-contained, deterministic SVG visualization.
 * Compatible with GitHub README rendering in both light and dark themes.
 */
export function generateSvg(
  graph: DependencyGraph,
  stats: GraphStats,
  topDeps: PackageNode[],
  _duplicates: DuplicatePackage[]
): string {
  const rawData = selectFingerprintNodes(graph, topDeps);
  const data = computeLayout(rawData, 720, 400);
  
  const rootName = escapeXml(data.rootName || 'unknown');
  
  const edgeElements = data.edges.map(edge => {
    const from = data.nodes.find(n => n.id === edge.fromId);
    const to = data.nodes.find(n => n.id === edge.toId);
    if (!from || !to) return '';
    
    const path = `M ${from.x} ${from.y} C ${from.x} ${from.y + 40}, ${to.x} ${to.y - 40}, ${to.x} ${to.y}`;
    return `<path d="${path}" class="edge-line" />`;
  }).join('\n    ');
  
  const nodeElements = data.nodes.map(node => {
    const isRoot = node.id === graph.rootId;
    const isDirect = data.edges.some(e => e.fromId === graph.rootId && e.toId === node.id);
    const r = isRoot ? 14 : (isDirect ? 10 : 7);
    const circleClass = isRoot ? 'root-circle' : 'node-circle';
    
    let label = '';
    if (isRoot) {
      label = `<text x="${node.x}" y="${node.y - 20}" text-anchor="middle" class="node-label">${escapeXml(node.name)}</text>`;
    } else {
      label = `<text x="${node.x}" y="${node.y + r + 14}" text-anchor="middle" class="node-label">${escapeXml(node.name)}</text>`;
    }
    
    return `<circle cx="${node.x}" cy="${node.y}" r="${r}" class="${circleClass}" />\n    ${label}`;
  }).join('\n    ');
  
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 400" width="720" height="400">
  <style>
    .bg { fill: #ffffff; }
    .border { stroke: #d1d9e0; fill: none; }
    .title { fill: #1f2328; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; font-size: 16px; font-weight: 600; }
    .subtitle { fill: #656d76; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; font-size: 14px; }
    .stat { fill: #1f2328; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; font-size: 12px; }
    .stat-label { fill: #656d76; }
    .node-circle { fill: #ddf4ff; stroke: #54aeff; stroke-width: 1.5; }
    .node-label { fill: #1f2328; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; font-size: 11px; }
    .edge-line { stroke: #d1d9e0; stroke-width: 1.5; fill: none; }
    .footer { fill: #656d76; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; font-size: 12px; }
    .badge { fill: #656d76; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; font-size: 12px; }
    .root-circle { fill: #dafbe1; stroke: #4ac26b; stroke-width: 1.5; }

    @media (prefers-color-scheme: dark) {
      .bg { fill: #0d1117; }
      .border { stroke: #30363d; }
      .title { fill: #e6edf3; }
      .subtitle { fill: #8b949e; }
      .stat { fill: #e6edf3; }
      .stat-label { fill: #8b949e; }
      .node-circle { fill: #121d2f; stroke: #388bfd; }
      .node-label { fill: #e6edf3; }
      .edge-line { stroke: #30363d; }
      .footer { fill: #8b949e; }
      .badge { fill: #8b949e; }
      .root-circle { fill: #0f2d16; stroke: #3fb950; }
    }
  </style>
  
  <rect class="bg" width="720" height="400" rx="12" />
  
  <text x="20" y="30" class="title">dependency fingerprint</text>
  <text x="20" y="50" class="subtitle">${rootName}</text>
  
  <text x="20" y="380" class="stat">${stats.directCount} <tspan class="stat-label">direct</tspan></text>
  <text x="100" y="380" class="stat">${stats.transitiveCount} <tspan class="stat-label">transitive</tspan></text>
  <text x="200" y="380" class="stat">depth ${stats.maxDepth}</text>
  
  <text x="600" y="380" class="footer" text-anchor="end">${stats.duplicateCount} duplicate versions</text>
  <text x="700" y="380" class="badge" text-anchor="end">npm</text>

  <g>
    ${edgeElements}
    ${nodeElements}
  </g>
</svg>`;
}
