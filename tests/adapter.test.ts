import { describe, it, expect } from 'vitest';
import * as path from 'node:path';
import { parseNpmProject } from '../src/adapters/npm/index.js';

describe('npm adapter', () => {
  it('parses simple fixture correctly', async () => {
    const fixturePath = path.resolve('tests/fixtures/simple');
    const graph = await parseNpmProject(fixturePath);

    expect(graph.nodes.size).toBe(4); // root, alpha, beta, gamma
    expect(graph.rootName).toBe('simple');

    const alpha = graph.nodes.get('node_modules/alpha')!;
    expect(alpha.kind).toBe('direct');
    expect(alpha.version).toBe('1.2.0');

    const beta = graph.nodes.get('node_modules/beta')!;
    expect(beta.kind).toBe('direct');
    expect(beta.version).toBe('2.1.0');

    const gamma = graph.nodes.get('node_modules/gamma')!;
    expect(gamma.kind).toBe('transitive');
    expect(gamma.version).toBe('3.0.5');

    // edge: root -> alpha
    expect(graph.outgoing.get('root')!.has('node_modules/alpha')).toBe(true);
    // edge: root -> beta
    expect(graph.outgoing.get('root')!.has('node_modules/beta')).toBe(true);
    // edge: alpha -> gamma
    expect(graph.outgoing.get('node_modules/alpha')!.has('node_modules/gamma')).toBe(true);
    // reverse: gamma <- alpha
    expect(graph.incoming.get('node_modules/gamma')!.has('node_modules/alpha')).toBe(true);
  });

  it('parses dev-deps fixture correctly', async () => {
    const fixturePath = path.resolve('tests/fixtures/dev-deps');
    const graph = await parseNpmProject(fixturePath);

    const alpha = graph.nodes.get('node_modules/alpha')!;
    expect(alpha.kind).toBe('direct');

    const beta = graph.nodes.get('node_modules/beta')!;
    expect(beta.kind).toBe('dev');

    const gamma = graph.nodes.get('node_modules/gamma')!;
    expect(gamma.kind).toBe('dev');
  });

  it('parses deep fixture correctly', async () => {
    const fixturePath = path.resolve('tests/fixtures/deep');
    const graph = await parseNpmProject(fixturePath);

    // root + a + b + c + d + e = 6 nodes
    expect(graph.nodes.size).toBe(6);

    const a = graph.nodes.get('node_modules/a')!;
    expect(a.kind).toBe('direct');

    const e = graph.nodes.get('node_modules/e')!;
    expect(e.kind).toBe('transitive');
  });

  it('parses duplicates fixture correctly', async () => {
    const fixturePath = path.resolve('tests/fixtures/duplicates');
    const graph = await parseNpmProject(fixturePath);

    // root + foo + bar + shared@1.0.0 + shared@2.0.0 = 5 nodes
    expect(graph.nodes.size).toBe(5);

    const sharedHoisted = graph.nodes.get('node_modules/shared');
    const sharedNested = graph.nodes.get('node_modules/bar/node_modules/shared');

    expect(sharedHoisted).toBeDefined();
    expect(sharedNested).toBeDefined();
    expect(sharedHoisted!.version).not.toBe(sharedNested!.version);
  });

  it('parses shared-transitive fixture correctly', async () => {
    const fixturePath = path.resolve('tests/fixtures/shared-transitive');
    const graph = await parseNpmProject(fixturePath);

    const shared = graph.nodes.get('node_modules/shared')!;
    // shared is required by both alpha and beta
    const incoming = graph.incoming.get('node_modules/shared')!;
    expect(incoming.size).toBe(2);
  });

  it('parses scoped packages correctly', async () => {
    const fixturePath = path.resolve('tests/fixtures/scoped');
    const graph = await parseNpmProject(fixturePath);

    const utils = graph.nodes.get('node_modules/@myorg/utils')!;
    expect(utils.name).toBe('@myorg/utils');
    expect(utils.kind).toBe('direct');

    const core = graph.nodes.get('node_modules/@myorg/core')!;
    expect(core.name).toBe('@myorg/core');
    expect(core.kind).toBe('transitive');
  });

  it('throws on missing package.json', async () => {
    await expect(parseNpmProject('/tmp/nonexistent-depthing-dir')).rejects.toThrow(
      /No package\.json/
    );
  });
});
