/**
 * Normalized dependency graph types.
 *
 * These types are the shared contract between the npm adapter,
 * graph analysis, TUI, and SVG renderer. All modules operate
 * on this normalized representation — never on raw lockfile data.
 */

/** Classification of a dependency relative to the project root. */
export type DependencyKind = 'direct' | 'dev' | 'transitive';

/**
 * A single resolved package in the dependency graph.
 *
 * `id` is derived from the lockfile path and is unique even when
 * the same package name appears at multiple versions.
 */
export interface PackageNode {
  /** Unique node identifier (derived from lockfile path). */
  id: string;
  /** Package name (e.g. "react", "@types/node"). */
  name: string;
  /** Installed version string. */
  version: string;
  /** Dependency classification relative to the project root. */
  kind: DependencyKind;
  /** Lockfile package path (e.g. "node_modules/react"). */
  packagePath: string;
}

/** A directed edge from one package to a dependency it requires. */
export interface DependencyEdge {
  from: string;
  to: string;
}

/**
 * The normalized dependency graph.
 *
 * `outgoing` maps a node to the set of nodes it depends on.
 * `incoming` maps a node to the set of nodes that depend on it.
 */
export interface DependencyGraph {
  rootId: string;
  rootName: string;
  rootVersion: string;
  nodes: Map<string, PackageNode>;
  outgoing: Map<string, Set<string>>;
  incoming: Map<string, Set<string>>;
}

/** A package that exists at multiple installed versions. */
export interface DuplicatePackage {
  name: string;
  versions: string[];
  nodeIds: string[];
}

/** Aggregate statistics for the dependency graph. */
export interface GraphStats {
  totalPackages: number;
  directCount: number;
  devCount: number;
  transitiveCount: number;
  edgeCount: number;
  maxDepth: number;
  duplicateCount: number;
}

/** Detailed information about a single package for the inspector view. */
export interface PackageDetails {
  node: PackageNode;
  dependsOn: PackageNode[];
  requiredBy: PackageNode[];
  /** Node IDs forming the shortest path from root to this package. */
  pathFromRoot: string[];
  duplicateVersions: DuplicatePackage | null;
  /** Number of unique packages that directly depend on this one. */
  dependentCount: number;
}
