import { Box, Text, useStdout } from 'ink';
import { useState, useEffect } from 'react';
import type { PackageNode } from '../../graph/types.js';

interface PackageListProps {
  packages: PackageNode[];
  selectedIndex: number;
  searchActive: boolean;
  searchQuery: string;
  activeFilter: string;
}

export function PackageList({ packages, selectedIndex, searchActive, searchQuery, activeFilter }: PackageListProps) {
  const { stdout } = useStdout();
  const [rows, setRows] = useState(stdout?.rows || 24);

  useEffect(() => {
    if (!stdout) return;
    const updateSize = () => setRows(stdout.rows);
    stdout.on('resize', updateSize);
    return () => {
      stdout.off('resize', updateSize);
    };
  }, [stdout]);

  // Viewport height: screen height - header(4) - status(3) = approx 7 rows overhead.
  const viewportHeight = Math.max(5, rows - 10);
  
  // Calculate scroll
  const startIndex = Math.max(0, Math.min(selectedIndex - Math.floor(viewportHeight / 2), packages.length - viewportHeight));
  const endIndex = Math.min(packages.length, startIndex + viewportHeight);
  
  const visiblePackages = packages.slice(startIndex, endIndex);

  return (
    <Box flexDirection="column" flexGrow={1}>
      <Box marginBottom={1}>
        {searchActive ? (
          <Text>/ {searchQuery}<Text inverse>█</Text></Text>
        ) : searchQuery ? (
          <Text dimColor>/ {searchQuery}</Text>
        ) : null}
        {activeFilter !== 'all' && (
          <Text dimColor> [{activeFilter}]</Text>
        )}
        <Box flexGrow={1} justifyContent="flex-end">
          <Text dimColor>{packages.length} packages</Text>
        </Box>
      </Box>

      {packages.length === 0 ? (
        <Box height={viewportHeight} alignItems="center" justifyContent="center">
          <Text dimColor>No packages found.</Text>
        </Box>
      ) : (
        <Box flexDirection="column" height={viewportHeight}>
          {visiblePackages.map((pkg, idx) => {
            const actualIndex = startIndex + idx;
            const isSelected = actualIndex === selectedIndex;
            
            let kindColor = 'gray';
            if (pkg.kind === 'direct') kindColor = 'green';
            if (pkg.kind === 'dev') kindColor = 'yellow';

            return (
              <Box key={pkg.id}>
                <Box width={2}>
                  {isSelected ? <Text color="cyan">{">"}</Text> : <Text> </Text>}
                </Box>
                <Box flexGrow={1}>
                  <Text color={isSelected ? 'cyan' : undefined}>{pkg.name}</Text>
                  <Text dimColor>@{pkg.version}</Text>
                </Box>
                <Box width={12} justifyContent="flex-end">
                  <Text color={kindColor}>{pkg.kind}</Text>
                </Box>
              </Box>
            );
          })}
        </Box>
      )}
    </Box>
  );
}
