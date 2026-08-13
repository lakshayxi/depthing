import { Command } from 'commander';
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';

const pkg = JSON.parse(
  await readFile(new URL('../package.json', import.meta.url), 'utf-8')
);

const program = new Command();

program
  .name('depthing')
  .description('An interactive dependency explorer for your terminal')
  .version(pkg.version);

/**
 * Validate that the current directory is a supported npm project.
 * Returns the resolved project directory path.
 */
function validateProject(cwd: string): string {
  const dir = resolve(cwd);

  if (!existsSync(resolve(dir, 'package.json'))) {
    console.error('No package.json found in the current directory.');
    console.error('Run depthing from an npm project.');
    process.exit(1);
  }

  if (!existsSync(resolve(dir, 'package-lock.json'))) {
    console.error('package-lock.json was not found.');
    console.error('depthing v0.1 requires an npm lockfile.');
    process.exit(1);
  }

  return dir;
}

// Default command: launch TUI
program
  .action(async () => {
    const dir = validateProject(process.cwd());

    try {
      const { parseNpmProject } = await import('./adapters/npm/index.js');
      const graph = await parseNpmProject(dir);

      const { launchTui } = await import('./tui/render.js');
      await launchTui(graph);
    } catch (err) {
      if (err instanceof Error) {
        console.error(err.message);
      } else {
        console.error('An unexpected error occurred.');
      }
      process.exit(1);
    }
  });

// Snapshot command: generate SVG
program
  .command('snapshot')
  .description('Generate a README-ready SVG dependency visualization')
  .option('-o, --output <path>', 'output file path', 'dependency-map.svg')
  .action(async (options: { output: string }) => {
    const dir = validateProject(process.cwd());

    try {
      const { parseNpmProject } = await import('./adapters/npm/index.js');
      const graph = await parseNpmProject(dir);

      const { computeStats, findDuplicates, getTopDependenciesByReach } = await import('./analysis/index.js');
      const stats = computeStats(graph);
      const duplicates = findDuplicates(graph);
      const topDeps = getTopDependenciesByReach(graph, 8);

      const { generateSvg } = await import('./render/svg.js');
      const svg = generateSvg(graph, stats, topDeps, duplicates);

      const outputPath = resolve(dir, options.output);
      await writeFile(outputPath, svg, 'utf-8');

      console.log(`Dependency visualization saved to ${outputPath}`);
    } catch (err) {
      if (err instanceof Error) {
        console.error(err.message);
      } else {
        console.error('An unexpected error occurred.');
      }
      process.exit(1);
    }
  });

program.parse();
