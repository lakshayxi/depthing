import { Box, Text } from 'ink';
import type { DependencyGraph, PackageDetails } from '../../graph/types.js';

interface PackageInspectorProps {
  details: PackageDetails;
  graph: DependencyGraph;
}

export function PackageInspector({ details, graph }: PackageInspectorProps) {
  const { node, dependsOn, requiredBy, pathFromRoot, duplicateVersions, dependentCount } = details;

  let kindColor = 'gray';
  if (node.kind === 'direct') kindColor = 'green';
  if (node.kind === 'dev') kindColor = 'yellow';

  const pathNames = pathFromRoot.map(id => {
    if (id === graph.rootId) return graph.rootName;
    return graph.nodes.get(id)?.name || id;
  });

  return (
    <Box flexDirection="column" flexGrow={1}>
      <Box>
        <Text bold>{node.name}</Text>
        <Text dimColor>@{node.version}</Text>
      </Box>
      <Text>─────────────────────────────────────────────────────</Text>
      
      <Box flexDirection="column" marginY={1}>
        <Box><Box width={15}><Text dimColor>Type</Text></Box><Text color={kindColor}>{node.kind}</Text></Box>
        <Box><Box width={15}><Text dimColor>Installed</Text></Box><Text>{node.version}</Text></Box>
        <Box><Box width={15}><Text dimColor>Dependents</Text></Box><Text>{dependentCount}</Text></Box>
      </Box>

      {duplicateVersions && (
        <Box marginBottom={1}>
          <Text color="yellow">⚠ Duplicate versions: {duplicateVersions.versions.join(', ')}</Text>
        </Box>
      )}

      <Box flexDirection="column" marginBottom={1}>
        <Text dimColor>Depends on</Text>
        {dependsOn.length === 0 ? (
          <Text dimColor>(none)</Text>
        ) : (
          dependsOn.map(dep => (
            <Text key={dep.id}>- {dep.name}<Text dimColor>@{dep.version}</Text></Text>
          ))
        )}
      </Box>

      <Box flexDirection="column" marginBottom={1}>
        <Text dimColor>Required by</Text>
        {requiredBy.length === 0 ? (
          <Text dimColor>(none)</Text>
        ) : (
          requiredBy.map(dep => {
            const isRoot = dep.id === graph.rootId;
            return (
              <Text key={dep.id}>- {isRoot ? graph.rootName : dep.name}{!isRoot && <Text dimColor>@{dep.version}</Text>}</Text>
            );
          })
        )}
      </Box>

      <Box flexDirection="column">
        <Text dimColor>Path from root</Text>
        <Text>{pathNames.join(' → ')}</Text>
      </Box>
    </Box>
  );
}
