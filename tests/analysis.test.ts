import { describe, it, expect } from 'vitest';
import * as path from 'node:path';
import { parseNpmProject } from '../src/adapters/npm/index.js';
import {
  computeStats,
  getAllPackagesSorted,
  getDirectDependencies,
  getReverseDependencies,
  findShortestPath,
  computeMaxDepth,
  findDuplicates,
  getPackageDetails,
  searchPackages,
  filterPackages,
  getTopDependenciesByReach,
} from '../src/analysis/index.js';

async function loadGraph(fixture: string) {
  return parseNpmProject(path.resolve(`tests/fixtures/${fixture}`));
}

describe('analysis', () => {
  describe('computeStats', () => {
    it('returns correct stats for simple fixture', async () => {
      const graph = await loadGraph('simple');
      const stats = computeStats(graph);

      expect(stats.totalPackages).toBe(3); // alpha, beta, gamma (excludes root)
      expect(stats.directCount).toBe(2);
      expect(stats.devCount).toBe(0);
      expect(stats.transitiveCount).toBe(1);
      expect(stats.maxDepth).toBe(2);
      expect(stats.duplicateCount).toBe(0);
    });

    it('returns correct stats for dev-deps fixture', async () => {
      const graph = await loadGraph('dev-deps');
      const stats = computeStats(graph);

      expect(stats.directCount).toBe(1);
      expect(stats.devCount).toBe(2);
      expect(stats.transitiveCount).toBe(0);
    });

    it('returns correct stats for deep fixture', async () => {
      const graph = await loadGraph('deep');
      const stats = computeStats(graph);

      expect(stats.maxDepth).toBe(5);
      expect(stats.directCount).toBe(1);
      expect(stats.transitiveCount).toBe(4);
    });

    it('returns correct stats for duplicates fixture', async () => {
      const graph = await loadGraph('duplicates');
      const stats = computeStats(graph);

      expect(stats.duplicateCount).toBe(1);
    });
  });

  describe('getDirectDependencies', () => {
    it('returns outgoing deps of a node', async () => {
      const graph = await loadGraph('simple');
      const deps = getDirectDependencies(graph, 'node_modules/alpha');

      expect(deps.length).toBe(1);
      expect(deps[0].name).toBe('gamma');
    });
  });

  describe('getReverseDependencies', () => {
    it('returns packages that depend on the given node', async () => {
      const graph = await loadGraph('shared-transitive');
      const revDeps = getReverseDependencies(graph, 'node_modules/shared');

      expect(revDeps.length).toBe(2);
      const names = revDeps.map((n) => n.name).sort();
      expect(names).toEqual(['alpha', 'beta']);
    });
  });

  describe('findShortestPath', () => {
    it('finds direct path for direct dep', async () => {
      const graph = await loadGraph('simple');
      const p = findShortestPath(graph, 'node_modules/alpha');

      expect(p).toEqual(['root', 'node_modules/alpha']);
    });

    it('finds transitive path', async () => {
      const graph = await loadGraph('simple');
      const p = findShortestPath(graph, 'node_modules/gamma');

      expect(p).toEqual(['root', 'node_modules/alpha', 'node_modules/gamma']);
    });

    it('finds shortest path in shared-transitive', async () => {
      const graph = await loadGraph('shared-transitive');
      const p = findShortestPath(graph, 'node_modules/shared');

      // Should be length 3: root -> alpha/beta -> shared
      expect(p.length).toBe(3);
      expect(p[0]).toBe('root');
      expect(p[p.length - 1]).toBe('node_modules/shared');
    });

    it('finds path in deep fixture', async () => {
      const graph = await loadGraph('deep');
      const p = findShortestPath(graph, 'node_modules/e');

      expect(p).toEqual([
        'root',
        'node_modules/a',
        'node_modules/b',
        'node_modules/c',
        'node_modules/d',
        'node_modules/e',
      ]);
    });
  });

  describe('computeMaxDepth', () => {
    it('returns 2 for simple fixture', async () => {
      const graph = await loadGraph('simple');
      expect(computeMaxDepth(graph)).toBe(2);
    });

    it('returns 5 for deep fixture', async () => {
      const graph = await loadGraph('deep');
      expect(computeMaxDepth(graph)).toBe(5);
    });

    it('returns 1 for dev-deps (all direct/dev)', async () => {
      const graph = await loadGraph('dev-deps');
      expect(computeMaxDepth(graph)).toBe(1);
    });
  });

  describe('findDuplicates', () => {
    it('finds duplicated package in duplicates fixture', async () => {
      const graph = await loadGraph('duplicates');
      const dups = findDuplicates(graph);

      expect(dups.length).toBe(1);
      expect(dups[0].name).toBe('shared');
      expect(dups[0].versions.sort()).toEqual(['1.0.0', '2.0.0']);
      expect(dups[0].nodeIds.length).toBe(2);
    });

    it('finds no duplicates in simple fixture', async () => {
      const graph = await loadGraph('simple');
      const dups = findDuplicates(graph);

      expect(dups.length).toBe(0);
    });
  });

  describe('getPackageDetails', () => {
    it('returns complete details for a package', async () => {
      const graph = await loadGraph('simple');
      const details = getPackageDetails(graph, 'node_modules/alpha');

      expect(details.node.name).toBe('alpha');
      expect(details.node.kind).toBe('direct');
      expect(details.dependsOn.length).toBe(1);
      expect(details.dependsOn[0].name).toBe('gamma');
      expect(details.requiredBy.length).toBeGreaterThanOrEqual(1);
      expect(details.pathFromRoot).toEqual(['root', 'node_modules/alpha']);
      expect(details.duplicateVersions).toBeNull();
    });
  });

  describe('searchPackages', () => {
    it('matches case-insensitively', async () => {
      const graph = await loadGraph('simple');
      const results = searchPackages(graph, 'ALPHA');

      expect(results.length).toBe(1);
      expect(results[0].name).toBe('alpha');
    });

    it('returns empty for no matches', async () => {
      const graph = await loadGraph('simple');
      const results = searchPackages(graph, 'zzzzz');

      expect(results.length).toBe(0);
    });

    it('matches substring', async () => {
      const graph = await loadGraph('simple');
      const results = searchPackages(graph, 'pha');

      expect(results.length).toBe(1);
      expect(results[0].name).toBe('alpha');
    });
  });

  describe('filterPackages', () => {
    it('filters by kind', async () => {
      const graph = await loadGraph('simple');

      const direct = filterPackages(graph, 'direct');
      expect(direct.length).toBe(2);
      expect(direct.every((n) => n.kind === 'direct')).toBe(true);

      const transitive = filterPackages(graph, 'transitive');
      expect(transitive.length).toBe(1);

      const all = filterPackages(graph, 'all');
      expect(all.length).toBe(3);
    });

    it('filters duplicates', async () => {
      const graph = await loadGraph('duplicates');
      const dups = filterPackages(graph, 'duplicate');

      expect(dups.length).toBe(2); // both shared nodes
      expect(dups.every((n) => n.name === 'shared')).toBe(true);
    });
  });

  describe('getTopDependenciesByReach', () => {
    it('ranks by descendant count', async () => {
      const graph = await loadGraph('deep');
      const top = getTopDependenciesByReach(graph, 1);

      expect(top.length).toBe(1);
      expect(top[0].name).toBe('a'); // a has the most descendants
    });

    it('respects limit', async () => {
      const graph = await loadGraph('simple');
      const top = getTopDependenciesByReach(graph, 10);

      // Only 2 direct deps exist
      expect(top.length).toBe(2);
    });
  });

  describe('getAllPackagesSorted', () => {
    it('returns sorted package list excluding root', async () => {
      const graph = await loadGraph('simple');
      const all = getAllPackagesSorted(graph);

      expect(all.length).toBe(3);
      // Should be alphabetically sorted
      expect(all[0].name).toBe('alpha');
      expect(all[1].name).toBe('beta');
      expect(all[2].name).toBe('gamma');
    });
  });
});
