import type { Scenario, Step } from '../engine/types.ts';
import { NODES, RECORDS, byId } from './data.ts';

/** `model`: the model decides whether to go this way. `fixed`: it always happens. */
export interface Link { id: string; from: string; to: string; decided: 'model' | 'fixed'; labels: string[]; bothWays?: boolean }

function build(): Link[] {
  const links = new Map<string, Link>();
  const add = (from: string, to: string, decided: Link['decided'], label: string) => {
    const back = links.get(`${to}>${from}`);
    if (back) { back.bothWays = true; back.labels.push(label); return; }
    const id = `${from}>${to}`;
    const link = links.get(id) ?? { id, from, to, decided, labels: [] };
    link.labels.push(label);
    links.set(id, link);
  };
  add('channel', 'router', 'fixed', 'every message');
  for (const node of NODES) for (const tool of node.tools ?? []) if (tool.to) add(node.id, tool.to, 'model', tool.name);
  for (const [action, records] of Object.entries(RECORDS)) for (const [record, does] of Object.entries(records)) add(action, record, 'fixed', does);
  add('omni', 'person', 'fixed', 'chooses who takes over');
  return [...links.values()];
}

export const LINKS = build();
export const linkBetween = (a: string, b: string) => LINKS.find((l) => (l.from === a && l.to === b) || (l.bothWays && l.from === b && l.to === a));
export const linksOf = (id: string) => LINKS.filter((l) => l.from === id || l.to === id);

const COMPONENTS: Record<string, string> = {
  'start_agent warranty_router': 'router', warranty_router: 'router', 'Model call: routing': 'router', '@utils.transition to': 'router',
  CheckSerialRegistrationAction: 'check_serial', RegisterWarrantyAction: 'register_warranty', WarrantyDesk_Messaging_Routing: 'omni',
};
/** Where on the map a step happens. Everything that isn't named elsewhere runs inside registration. */
export function place(step: Step): string {
  if (step.lane === 'customer') return 'channel';
  return COMPONENTS[step.component] ?? 'registration';
}

export interface Stop { node: string; steps: { step: Step; index: number }[] }

/** One message as a walk over the map: consecutive steps in the same place become one stop. */
export function stops(scenario: Scenario, chapter: number): Stop[] {
  const out: Stop[] = [];
  scenario.chapters[chapter].steps.forEach((step, index) => {
    const node = place(step);
    if (out.at(-1)?.node !== node) out.push({ node, steps: [] });
    out.at(-1)!.steps.push({ step, index });
  });
  return out;
}

/** Everything lit after `upTo` stops. An action's records light up with it. */
export function trail(walk: Stop[], upTo: number) {
  const nodes = new Set<string>();
  const links = new Set<string>();
  walk.slice(0, upTo + 1).forEach((stop, i) => {
    nodes.add(stop.node);
    const link = i > 0 && linkBetween(walk[i - 1].node, stop.node);
    if (link) links.add(link.id);
    for (const record of Object.keys(RECORDS[stop.node] ?? {})) { nodes.add(record); links.add(`${stop.node}>${record}`); }
  });
  return { nodes, links };
}

export const onMap = (scenario: Scenario) => scenario.code === 'registration';
export { byId };
