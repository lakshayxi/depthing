import { describe, it, expect } from 'vitest';
import type { DependencyGraph } from '../src/graph/types.js';
import { generateSvg } from '../src/render/svg.js';
import { selectFingerprintNodes } from '../src/render/fingerprint.js';

function createTestGraph(): DependencyGraph {
  return {
    rootId: 'root',
    rootName: 'test-project',
    rootVersion: '1.0.0',
    nodes: new Map([
      ['root', { id: 'root', name: 'test-project', version: '1.0.0', kind: 'direct' as const, packagePath: '' }],
      ['node_modules/alpha', { id: 'node_modules/alpha', name: 'alpha', version: '1.0.0', kind: 'direct' as const, packagePath: 'node_modules/alpha' }],
      ['node_modules/beta', { id: 'node_modules/beta', name: 'beta', version: '2.0.0', kind: 'direct' as const, packagePath: 'node_modules/beta' }],
      ['node_modules/gamma', { id: 'node_modules/gamma', name: 'gamma', version: '3.0.0', kind: 'transitive' as const, packagePath: 'node_modules/gamma' }],
    ]),
    outgoing: new Map([
      ['root', new Set(['node_modules/alpha', 'node_modules/beta'])],
      ['node_modules/alpha', new Set(['node_modules/gamma'])],
      ['node_modules/beta', new Set()],
      ['node_modules/gamma', new Set()],
    ]),
    incoming: new Map([
      ['root', new Set()],
      ['node_modules/alpha', new Set(['root'])],
      ['node_modules/beta', new Set(['root'])],
      ['node_modules/gamma', new Set(['node_modules/alpha'])],
    ]),
  };
}

describe('SVG Renderer', () => {
  it('selectFingerprintNodes returns deterministic selection', () => {
    const graph = createTestGraph();
    const topDeps = [
      graph.nodes.get('node_modules/beta')!,
      graph.nodes.get('node_modules/alpha')!
    ];
    
    const data = selectFingerprintNodes(graph, topDeps);
    expect(data.nodes.length).toBeGreaterThan(0);
    expect(data.nodes[0].id).toBe('root');
    expect(data.rootName).toBe('test-project');
    expect(data.edges.some(e => e.fromId === 'root' && e.toId === 'node_modules/alpha')).toBe(true);
  });

  it('generates valid SVG output with expected elements', () => {
    const graph = createTestGraph();
    const stats = {
      totalPackages: 3,
      directCount: 2,
      devCount: 0,
      transitiveCount: 1,
      edgeCount: 3,
      maxDepth: 2,
      duplicateCount: 0
    };
    const topDeps = [
      graph.nodes.get('node_modules/beta')!,
      graph.nodes.get('node_modules/alpha')!
    ];
    
    const svgString = generateSvg(graph, stats, topDeps, []);
    
    // Check valid XML start
    expect(svgString.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
    // Check elements
    expect(svgString).toContain('<rect class="bg"');
    expect(svgString).toContain('<circle');
    expect(svgString).toContain('dependency fingerprint');
    expect(svgString).toContain('test-project');
    expect(svgString).toContain('<path');
    
    // Check determinism (calling twice should yield same result)
    const svgString2 = generateSvg(graph, stats, topDeps, []);
    expect(svgString).toEqual(svgString2);

    // No script tags
    expect(svgString).not.toContain('<script');
  });
});
