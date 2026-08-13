import { Box, Text } from 'ink';

interface StatusBarProps {
  view: 'list' | 'inspector' | 'graph';
  searchActive: boolean;
}

export function StatusBar({ view, searchActive }: StatusBarProps) {
  return (
    <Box flexDirection="column" marginTop={1}>
      <Text dimColor>─────────────────────────────────────────────────────</Text>
      {searchActive ? (
        <Text dimColor>[esc] cancel   [enter] confirm</Text>
      ) : view === 'list' ? (
        <Text dimColor>[↑↓/jk] navigate   [enter] inspect   [/] search   [f] filter   [g] graph   [q] quit</Text>
      ) : (
        <Text dimColor>[esc] back   [q] back</Text>
      )}
    </Box>
  );
}
