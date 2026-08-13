import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { createGraph, addNode, addEdge } from '../../graph/index.js';
import type { DependencyGraph } from '../../graph/types.js';

function extractPackageName(pkgPath: string): string {
  const lastNM = pkgPath.lastIndexOf('node_modules/');
  return pkgPath.substring(lastNM + 'node_modules/'.length);
}

function resolveDepPath(fromPath: string, depName: string, allPaths: Set<string>): string | null {
  if (fromPath === '') {
    const candidate = `node_modules/${depName}`;
    return allPaths.has(candidate) ? candidate : null;
  }
  
  let current = fromPath;
  while (true) {
    const candidate = `${current}/node_modules/${depName}`;
    if (allPaths.has(candidate)) return candidate;
    
    // Walk up: strip the last node_modules/<pkg> segment
    const match = current.match(/^(.+)\/node_modules\/(?:@[^/]+\/[^/]+|[^/]+)$/);
    if (match) {
      current = match[1];
    } else if (current.match(/^node_modules\/(?:@[^/]+\/[^/]+|[^/]+)$/)) {
      // At top level, try hoisted
      const hoisted = `node_modules/${depName}`;
      return allPaths.has(hoisted) ? hoisted : null;
    } else {
      return null;
    }
  }
}

export async function parseNpmProject(projectDir: string): Promise<DependencyGraph> {
  let pkgJsonStr: string;
  try {
    pkgJsonStr = await fs.readFile(path.join(projectDir, 'package.json'), 'utf-8');
  } catch (err) {
    throw new Error("No package.json found in the current directory.");
  }
  
  let pkgLockStr: string;
  try {
    pkgLockStr = await fs.readFile(path.join(projectDir, 'package-lock.json'), 'utf-8');
  } catch (err) {
    throw new Error("package-lock.json was not found. depthing v0.1 requires an npm lockfile.");
  }
  
  let pkgJson;
  let pkgLock;
  
  try {
    pkgJson = JSON.parse(pkgJsonStr);
  } catch (err) {
    throw new Error("Failed to parse package.json");
  }
  
  try {
    pkgLock = JSON.parse(pkgLockStr);
  } catch (err) {
    throw new Error("Failed to parse package-lock.json");
  }
  
  if (!pkgLock.packages && (pkgLock.lockfileVersion === 1 || !pkgLock.lockfileVersion)) {
    throw new Error("Unsupported lockfile format. depthing v0.1 requires npm lockfile version 2 or 3.");
  }
  
  const rootEntry = pkgLock.packages[""];
  if (!rootEntry) {
    throw new Error("Invalid lockfile: missing root package entry.");
  }
  
  const rootName = rootEntry.name || pkgJson.name || "root";
  const rootVersion = rootEntry.version || pkgJson.version || "0.0.0";
  
  const graph = createGraph('root', rootName, rootVersion);
  
  const directDeps = new Set<string>(Object.keys(rootEntry.dependencies || {}));
  const devDeps = new Set<string>(Object.keys(rootEntry.devDependencies || {}));
  
  const packages = pkgLock.packages;
  const allPaths = new Set<string>(Object.keys(packages).filter(k => k !== ''));
  
  for (const pkgPath of allPaths) {
    const entry = packages[pkgPath];
    const name = extractPackageName(pkgPath);
    
    let kind: 'direct' | 'dev' | 'transitive' = 'transitive';
    if (directDeps.has(name)) kind = 'direct';
    else if (devDeps.has(name)) kind = 'dev';
    
    addNode(graph, {
      id: pkgPath,
      name,
      version: entry.version || "0.0.0",
      kind,
      packagePath: pkgPath
    });
  }
  
  for (const pkgPath of Object.keys(packages)) {
    const entry = packages[pkgPath];
    const nodeId = pkgPath === '' ? 'root' : pkgPath;
    
    const depsToProcess = [
      ...Object.keys(entry.dependencies || {}),
      ...Object.keys(entry.optionalDependencies || {})
    ];
    
    for (const depName of depsToProcess) {
      const resolved = resolveDepPath(pkgPath, depName, allPaths);
      if (resolved) {
        addEdge(graph, nodeId, resolved);
      }
    }
  }
  
  return graph;
}
