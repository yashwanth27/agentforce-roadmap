import assert from 'node:assert/strict';
import { test } from 'node:test';
import { registrationScenario } from '../scenarios/registration.ts';
import { scenarios } from '../scenarios/index.ts';
import { NODES, RECORDS, byId } from './data.ts';
import { LINKS, linkBetween, onMap, stops } from './graph.ts';

test('node ids are unique and every link has both ends', () => {
  assert.equal(byId.size, NODES.length);
  for (const link of LINKS) assert.ok(byId.has(link.from) && byId.has(link.to), link.id);
});

test('every node except the channel can be reached', () => {
  const seen = new Set(['channel']);
  for (let grew = true; grew;) {
    grew = false;
    for (const l of LINKS) if (seen.has(l.from) && !seen.has(l.to)) { seen.add(l.to); grew = true; }
  }
  assert.deepEqual(NODES.filter((n) => !seen.has(n.id)).map((n) => n.id), []);
});

test('every Apex class has records, and only the model chooses tools', () => {
  for (const n of NODES) if (n.kind === 'apex') assert.ok(RECORDS[n.id], n.id);
  for (const l of LINKS) assert.equal(l.decided === 'model', ['router', 'subagent'].includes(byId.get(l.from)!.kind), l.id);
});

test('runs only travel along links, or back the way they came', () => {
  for (const scenario of scenarios.filter(onMap)) scenario.chapters.forEach((_, c) => {
    const walk = stops(scenario, c);
    assert.equal(walk[0].node, 'channel');
    for (let i = 1; i < walk.length; i++) {
      const [a, b] = [walk[i - 1].node, walk[i].node];
      const reply = b === 'channel';
      const visited = walk.slice(0, i).some((s) => s.node === b);
      assert.ok(linkBetween(a, b) || reply || visited, `${scenario.id}: ${a} to ${b}`);
    }
  });
});

test('the map agrees with the scenarios about when tools are hidden', () => {
  const registration = byId.get('registration')!.tools!;
  const names = registrationScenario.chapters[0].steps.flatMap((s) => [...(s.tools?.visible ?? []), ...(s.tools?.hidden ?? [])]).filter((n) => !n.startsWith('go_to_'));
  assert.deepEqual([...new Set(names)].sort(), registration.map((t) => t.name).sort());
  const hidden = new Set(registrationScenario.chapters[0].steps.flatMap((s) => s.tools?.hidden ?? []));
  assert.deepEqual([...hidden].sort(), registration.filter((t) => t.rule).map((t) => t.name).sort());
});
