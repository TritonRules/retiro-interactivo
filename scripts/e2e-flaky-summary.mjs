#!/usr/bin/env node
/**
 * Resume tests Playwright inestables (pasados tras reintento) para que no
 * queden ocultos en CI.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const reportPath = join(process.cwd(), 'playwright-report/results.json');
if (!existsSync(reportPath)) {
  console.log('No hay playwright-report/results.json; no se puede resumir flaky.');
  process.exit(0);
}

const report = JSON.parse(readFileSync(reportPath, 'utf8'));
const flaky = [];
const failed = [];

function walk(suite, trail = []) {
  const title = [...trail, suite.title].filter(Boolean);
  for (const spec of suite.specs ?? []) {
    for (const test of spec.tests ?? []) {
      const results = test.results ?? [];
      const last = results[results.length - 1];
      const name = [...title, spec.title].join(' › ');
      if (test.status === 'flaky' || (results.length > 1 && last?.status === 'passed')) {
        flaky.push(name);
      }
      if (test.status === 'unexpected' || last?.status === 'failed' || last?.status === 'timedOut') {
        failed.push(name);
      }
    }
  }
  for (const child of suite.suites ?? []) walk(child, title);
}

for (const suite of report.suites ?? []) walk(suite);

console.log(`E2E: ${failed.length} fallidos, ${flaky.length} inestables (flaky).`);
if (flaky.length) {
  console.log('Tests inestables:');
  for (const name of flaky) console.log(`- ${name}`);
}
if (failed.length) {
  console.log('Tests fallidos:');
  for (const name of failed) console.log(`- ${name}`);
}

if (process.env.GITHUB_STEP_SUMMARY) {
  const { appendFileSync } = await import('node:fs');
  const lines = [
    '## Resumen E2E',
    '',
    `- Fallidos: ${failed.length}`,
    `- Inestables (flaky): ${flaky.length}`,
    '',
    ...(flaky.length ? ['### Inestables', ...flaky.map((name) => `- ${name}`), ''] : []),
    ...(failed.length ? ['### Fallidos', ...failed.map((name) => `- ${name}`), ''] : []),
  ];
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${lines.join('\n')}\n`);
}
