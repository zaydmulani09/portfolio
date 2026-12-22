import assert from 'node:assert/strict';
import { cleanLine, cleanName, isJunk, judge, plainWords, plainHtml } from './auto.mjs';

const lines = [
  ['tidewatch \u2014 a tide clock for your terminal \u{1F30A}', 'tidewatch', 'A tide clock for your terminal.'],
  ['\u{1F680} Blazingly fast, robust log viewer!!', 'x', 'Log viewer.'],
  ['A powerful tool to delve into heap dumps', 'x', 'A tool to look at heap dumps.'],
  ["It's not just a linter, it's a compiler for config files.", 'x', 'A compiler for config files.'],
  ['Search engine for notes: fuzzy matching, tagging, and backlinks', 'x', 'Search engine for notes.'],
  ['Reads vision, sound and radio on two nodes', 'x', null],
  ['**Mapper** is a [tile server](https://x.y) for old maps. Built with love.', 'mapper', 'A tile server for old maps.'],
  ['Everything from parsing to rendering in one file', 'x', 'Parsing and rendering in one file.'],
  ['wip', 'x', ''],
  ['', 'x', ''],
];
for (const [raw, name, want] of lines) {
  const got = cleanLine(raw, name);
  if (want === null) assert(!/\w+, \w+,? and \w+/.test(got), got);
  else if (want === 'Log viewer.') assert(got === '' || got === want, got);
  else assert.equal(got, want);
}

assert.equal(cleanLine('🌊 A powerful, blazing-fast CLI — seamlessly reads NOAA tide tables and prints the next low tide for a beach!!', 'tidewatch'), 'A CLI that reads NOAA tide tables and prints the next low tide for a beach.');
assert.equal(cleanLine('A CLI, tools for sailors', 'x'), 'A CLI, tools for sailors.');

const long = cleanLine('A tool that watches a folder and '.repeat(12), 'x');
assert(long.length <= 172 && long.endsWith('.'), long);
assert.equal(cleanName('my__cool_repo'), 'my-cool-repo');
assert.equal(plainWords('Furthermore, it enhances maps'), 'It improves maps');
assert.equal(plainHtml('<p title="crucial">crucial <code>crucial</code></p>'), '<p title="crucial">important <code>crucial</code></p>');

for (const n of ['test', 'test-repo', 'tmp', 'ci-risk-test', 'hello-world', 'untitled1', 'zaydmulani09.github.io']) assert(isJunk({ name: n }), n);
for (const n of ['tailite', 'verdict', 'contest-bot', 'latest', 'demodulator', 'testimony', 'logjar', 'template-engine', 'foobar2000-sync']) assert(!isJunk({ name: n }), n);

const head = { sha: 'abc' };
const ok = { name: 'tidewatch', description: 'A tide clock for your terminal', language: 'Rust' };
assert.equal(judge(ok, { head, readme: '<p>x</p>' }).keep, true);
assert.equal(judge({ ...ok, fork: true }, { head }).keep, false);
assert.equal(judge(ok, { head: null }).keep, false);
assert.equal(judge({ ...ok, description: '' }, { head, readme: null }).keep, false);
assert.equal(judge({ ...ok, description: '' }, { head, readme: '<h1>x</h1><p>A tide clock for your terminal. More.</p>' }).line, 'A tide clock for your terminal.');
console.log('auto listing checks pass');
