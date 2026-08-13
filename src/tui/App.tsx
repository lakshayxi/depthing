import { Box, useInput, useApp } from 'ink';
import { useState, useMemo, useEffect } from 'react';
import type { DependencyGraph } from '../graph/types.js';
import { Header } from './components/Header.js';
import { PackageList } from './components/PackageList.js';
import { PackageInspector } from './components/PackageInspector.js';
import { GraphView } from './components/GraphView.js';
import { StatusBar } from './components/StatusBar.js';

import { 
  computeStats, 
  getAllPackagesSorted, 
  filterPackages, 
  getPackageDetails 
} from '../analysis/index.js';

interface AppProps {
  graph: DependencyGraph;
}

type FilterType = 'all' | 'direct' | 'dev' | 'transitive' | 'duplicate';

export function App({ graph }: AppProps) {
  const { exit } = useApp();

  const [view, setView] = useState<'list' | 'inspector' | 'graph'>('list');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchActive, setSearchActive] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const stats = useMemo(() => computeStats(graph), [graph]);
  const allPackages = useMemo(() => getAllPackagesSorted(graph), [graph]);

  const filteredPackages = useMemo(() => {
    let pkgs = activeFilter !== 'all' 
      ? filterPackages(graph, activeFilter) 
      : allPackages;
    if (searchQuery) {
      const lowerQuery = searchQuery.toLowerCase();
      pkgs = pkgs.filter(p => p.name.toLowerCase().includes(lowerQuery));
    }
    return pkgs;
  }, [graph, allPackages, activeFilter, searchQuery]);

  // Clamp selectedIndex when filteredPackages changes
  useEffect(() => {
    if (filteredPackages.length === 0) {
      setSelectedIndex(0);
    } else if (selectedIndex >= filteredPackages.length) {
      setSelectedIndex(filteredPackages.length - 1);
    }
  }, [filteredPackages, selectedIndex]);

  useInput((input, key) => {
    if (searchActive) {
      if (key.escape) {
        setSearchActive(false);
        setSearchQuery('');
      } else if (key.return) {
        setSearchActive(false);
      } else if (key.backspace || key.delete) {
        setSearchQuery(prev => prev.slice(0, -1));
      } else if (input && !key.ctrl && !key.meta) {
        setSearchQuery(prev => prev + input);
      }
      return;
    }

    if (view === 'list') {
      if (input === 'q') {
        exit();
        return;
      }
      
      if (key.downArrow || input === 'j') {
        setSelectedIndex(prev => Math.min(prev + 1, Math.max(0, filteredPackages.length - 1)));
      } else if (key.upArrow || input === 'k') {
        setSelectedIndex(prev => Math.max(prev - 1, 0));
      } else if (input === '/') {
        setSearchActive(true);
      } else if (key.return) {
        const pkg = filteredPackages[selectedIndex];
        if (pkg) {
          setSelectedNodeId(pkg.id);
          setView('inspector');
        }
      } else if (input === 'g') {
        const pkg = filteredPackages[selectedIndex];
        if (pkg) {
          setSelectedNodeId(pkg.id);
          setView('graph');
        }
      } else if (input === 'f') {
        const filters: FilterType[] = ['all', 'direct', 'dev', 'transitive', 'duplicate'];
        setActiveFilter(prev => {
          const nextIdx = (filters.indexOf(prev) + 1) % filters.length;
          return filters[nextIdx];
        });
      }
    } else if (view === 'inspector' || view === 'graph') {
      if (key.escape || input === 'q') {
        setView('list');
      }
    }
  });

  return (
    <Box flexDirection="column" width="100%" height="100%">
      <Header stats={stats} rootName={graph.rootName} />
      
      {view === 'list' && (
        <PackageList 
          packages={filteredPackages}
          selectedIndex={selectedIndex}
          searchActive={searchActive}
          searchQuery={searchQuery}
          activeFilter={activeFilter}
        />
      )}

      {view === 'inspector' && selectedNodeId && (
        <PackageInspector 
          details={getPackageDetails(graph, selectedNodeId)}
          graph={graph}
        />
      )}

      {view === 'graph' && selectedNodeId && (
        <GraphView 
          nodeId={selectedNodeId}
          graph={graph}
        />
      )}

      <StatusBar view={view} searchActive={searchActive} />
    </Box>
  );
}
