import { Box, Text } from 'ink';
import type { GraphStats } from '../../graph/types.js';

interface HeaderProps {
  stats: GraphStats;
  rootName: string;
}

export function Header({ stats, rootName: _rootName }: HeaderProps) {
  return (
    <Box flexDirection="column" marginBottom={1}>
      <Box justifyContent="space-between">
        <Text bold>depthing</Text>
        <Text dimColor>npm</Text>
      </Box>
      <Text>─────────────────────────────────────────────────────</Text>
      <Box justifyContent="space-between">
        <Text><Text dimColor>direct</Text> <Text bold>{stats.directCount}</Text></Text>
        <Text><Text dimColor>transitive</Text> <Text bold>{stats.transitiveCount}</Text></Text>
        <Text><Text dimColor>depth</Text> <Text bold>{stats.maxDepth}</Text></Text>
        <Text><Text dimColor>duplicates</Text> <Text bold>{stats.duplicateCount}</Text></Text>
      </Box>
    </Box>
  );
}
