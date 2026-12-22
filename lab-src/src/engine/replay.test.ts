import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { scenarios } from '../scenarios/index.ts';
import { replay } from './replay.ts';
import type { ScriptLine } from './types.ts';

const load = (name: string) => new Map((JSON.parse(readFileSync(new URL(`../scenarios/${name}.script.json`, import.meta.url), 'utf8')) as ScriptLine[]).map((l) => [l.id, l.text.trim()]));
const code = { registration: load('registration'), queue: load('queue') };
const text = code.registration;
const every = scenarios.flatMap((scenario) => scenario.chapters.flatMap((c, ci) => c.steps.map((step, si) => ({ scenario, step, ci, si }))));

/** Evaluates `a == b and c != d` against the variables, the way the script writes it. */
function holds(condition: string, vars: Record<string, string>): boolean {
  return condition.split(' and ').every((part) => {
    const m = part.trim().match(/^@variables\.(\w+) (==|!=) (.+)$/);
    assert.ok(m, `unreadable condition: ${part}`);
    return (vars[m[1]] === m[3]) === (m[2] === '==');
  });
}

test('step ids are unique', () => {
  const ids = every.map(({ step }) => step.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('steps only point at script lines and variables that exist', () => {
  for (const { scenario, step } of every) {
    for (const id of [...(step.current ?? []), ...(step.kept ?? []), ...(step.dropped ?? [])]) assert.ok(code[scenario.code].has(id), `${step.id}: line ${id}`);
    for (const name of Object.keys(step.set ?? {})) assert.ok(name in scenario.variables, `${step.id}: variable ${name}`);
  }
});

test('kept and dropped paragraphs match what the conditions say', () => {
  for (const { scenario, step, ci, si } of every) {
    const snap = replay(scenario, ci, si);
    for (const id of ['i1', 'i2', 'i3', 'i4', 'i5']) {
      if (!step.kept && !step.dropped) continue;
      if (!snap.kept.has(id) && !snap.dropped.has(id)) continue;
      const condition = text.get(id)!.replace(/^if (.*):$/, '$1');
      assert.equal(snap.kept.has(id), holds(condition, snap.variables), `${step.id}: ${id}`);
    }
  }
});

test('hidden tools match their available when rules', () => {
  const rules = { check_serial: 't2a', register_warranty: 't3a' };
  for (const { scenario, step, ci, si } of every) {
    if (!step.tools?.visible.includes('remember_serial')) continue;
    const { tools, variables } = replay(scenario, ci, si);
    for (const [tool, line] of Object.entries(rules)) {
      const allowed = holds(text.get(line)!.replace('available when ', ''), variables);
      assert.equal(tools.visible.includes(tool), allowed, `${step.id}: ${tool}`);
      assert.equal(tools.hidden.includes(tool), !allowed, `${step.id}: ${tool}`);
    }
  }
});

test('the model only picks tools it can see', () => {
  for (const { scenario, step, ci, si } of every) if (step.picked) assert.ok(replay(scenario, ci, si).tools.visible.includes(step.picked), step.id);
});

test('documented steps cite a source, and only the model’s steps are simulated', () => {
  for (const { step } of every) {
    if (step.evidence === 'documented') assert.ok(step.source, step.id);
    assert.equal(step.evidence === 'simulated', step.kind === 'model', step.id);
  }
});

test('the prompt shown matches the paragraphs that are kept', () => {
  const opening: Record<string, string> = { i1p: 'No serial has been', i2p: 'A serial has already', i3p: 'This unit is', i4p: 'The details the customer', i5p: 'Registration is complete' };
  for (const { scenario, step, ci, si } of every) {
    const { kept, dropped, prompt } = replay(scenario, ci, si);
    if (prompt?.owner !== 'registration' || !dropped.size) continue;
    for (const [id, start] of Object.entries(opening)) assert.equal(prompt.text.some((t) => t.startsWith(start)), kept.has(id), `${step.id}: ${id}`);
  }
});

test('each question has one right answer, and a reason for every option', () => {
  for (const { step } of every) {
    if (!step.ask) continue;
    assert.equal(step.ask.options.filter((o) => o.correct).length, 1, step.id);
    assert.ok(step.ask.options.length > 2 && step.ask.options.every((o) => o.why), step.id);
  }
});

test('a failed save changes no variables', () => {
  const s = scenarios.find((x) => x.id === 'write-fails')!;
  assert.deepEqual(replay(s, 0, s.chapters[0].steps.length - 1).variables, s.variables);
});

test('variables carry over between messages', () => {
  const [registration] = scenarios;
  assert.equal(replay(registration, 1, 0).variables.serial_number, '"SN-00042-1"');
  assert.equal(replay(registration, 0, 0).variables.serial_number, '""');
});
