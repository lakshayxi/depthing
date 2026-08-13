import { Box, Text } from 'ink';
import { useMemo } from 'react';
import type { DependencyGraph } from '../../graph/types.js';

// We need to dynamically import or require the analysis module based on instructions.
// The instructions say "Code against the type signatures from your system prompt. The analysis module at src/analysis/index.ts is being built concurrently by another agent".
// We will import them as if they are available.
import { getDirectDependencies, getReverseDependencies, findShortestPath } from '../../analysis/index.js';

interface GraphViewProps {
  nodeId: string;
  graph: DependencyGraph;
}

export function GraphView({ nodeId, graph }: GraphViewProps) {
  const node = graph.nodes.get(nodeId);
  const name = node ? node.name : nodeId;

  const { pathFromRoot, dependencies, dependents } = useMemo(() => {
    const pathIds = findShortestPath(graph, nodeId);
    const pathNodes = pathIds.map(id => {
      if (id === graph.rootId) return { name: graph.rootName, id };
      const n = graph.nodes.get(id);
      return n ? { name: n.name, id } : { name: id, id };
    });

    const deps = getDirectDependencies(graph, nodeId);
    const revs = getReverseDependencies(graph, nodeId);

    return { pathFromRoot: pathNodes, dependencies: deps, dependents: revs };
  }, [graph, nodeId]);

  const renderTreeList = (list: any[], max: number = 15) => {
    if (list.length === 0) return <Text dimColor>  (none)</Text>;
    
    const visible = list.slice(0, max);
    const hidden = list.length - max;
    
    return (
      <>
        {visible.map((item, index) => {
          const isLast = index === visible.length - 1 && hidden <= 0;
          const prefix = isLast ? '└── ' : '├── ';
          const isRoot = item.id === graph.rootId;
          return (
            <Text key={item.id}>
              {prefix}{isRoot ? graph.rootName : item.name}{!isRoot && item.version && <Text dimColor>@{item.version}</Text>}
            </Text>
          );
        })}
        {hidden > 0 && <Text>└── <Text dimColor>+ {hidden} more</Text></Text>}
      </>
    );
  };

  return (
    <Box flexDirection="column" flexGrow={1}>
      <Box>
        <Text bold>Graph: </Text>
        <Text>{name}</Text>
      </Box>
      <Text>─────────────────────────────────────────────────────</Text>
      
      <Box flexDirection="column" marginY={1}>
        <Text dimColor>Path from root</Text>
        {pathFromRoot.map((item, idx) => {
          // indent and prefix handled by marginLeft on Box
          const isTarget = item.id === nodeId;
          return (
            <Box key={item.id} marginLeft={idx * 4}>
              <Text>└── {item.name} {isTarget ? <Text color="cyan">◀</Text> : ''}</Text>
            </Box>
          );
        })}
      </Box>

      <Box flexDirection="column" marginBottom={1}>
        <Text dimColor>Dependencies ({dependencies.length})</Text>
        {renderTreeList(dependencies)}
      </Box>

      <Box flexDirection="column">
        <Text dimColor>Dependents ({dependents.length})</Text>
        {renderTreeList(dependents)}
      </Box>
    </Box>
  );
}
