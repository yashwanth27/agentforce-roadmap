import type { Scenario } from '../engine/types.ts';
import { scenarios } from '../scenarios/index.ts';
import { byId, onMap, stops, trail, type Stop } from './graph.ts';

export interface Run { scenario: Scenario; chapter: number; walk: Stop[]; at: number }

export const nodeHref = (id: string) => `#/map/${id}`;
/** A stop is addressed by its first step, so map links and run links use the same numbers. */
export const runHref = (run: Pick<Run, 'scenario' | 'chapter'>, step = 0) => `#/map/run/${run.scenario.id}/${run.chapter + 1}/${step + 1}`;

/** `#/map`, `#/map/registration`, or `#/map/run/not-found/1/7`. Anything invalid shows the plain map. */
export function parse(hash: string): { selected?: string; run?: Run } {
  const [, , id, scenarioId, c, s] = hash.split('/');
  if (id !== 'run') return byId.has(id) ? { selected: id } : {};
  const scenario = scenarios.find((x) => x.id === scenarioId && onMap(x));
  const chapter = Number(c) - 1;
  if (!scenario?.chapters[chapter]) return {};
  const walk = stops(scenario, chapter);
  const at = Math.max(0, walk.findIndex((stop) => stop.steps.some(({ index }) => index === Number(s) - 1)));
  return { selected: walk[at].node, run: { scenario, chapter, walk, at } };
}

export type Lit = ReturnType<typeof trail>;
