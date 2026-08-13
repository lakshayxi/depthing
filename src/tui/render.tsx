import { render } from 'ink';
import { createElement } from 'react';
import { App } from './App.js';
import type { DependencyGraph } from '../graph/types.js';

export async function launchTui(graph: DependencyGraph): Promise<void> {
  const { waitUntilExit } = render(createElement(App, { graph }));
  await waitUntilExit();
}
