import type { Scenario, Snapshot, Step } from './types.ts';

/** State after `stepIndex` of `chapterIndex`, rebuilt from the start so any step can be opened directly. */
export function replay(scenario: Scenario, chapterIndex: number, stepIndex: number): Snapshot {
  const variables = { ...scenario.variables };
  let snap: Omit<Snapshot, 'variables'> = blank();

  for (let c = 0; c <= chapterIndex; c++) {
    snap = blank();
    const steps = scenario.chapters[c].steps;
    const last = c === chapterIndex ? stepIndex : steps.length - 1;
    for (let i = 0; i <= last; i++) snap = apply(snap, steps[i], variables);
  }
  return { ...snap, variables };
}

function blank(): Omit<Snapshot, 'variables'> {
  return { changed: {}, kept: new Set(), dropped: new Set(), prompt: undefined, tools: { visible: [], hidden: [] } };
}

function apply(prev: Omit<Snapshot, 'variables'>, step: Step, variables: Record<string, string>) {
  const kept = new Set(step.resetLines ? [] : prev.kept);
  const dropped = new Set(step.resetLines ? [] : prev.dropped);
  step.kept?.forEach((id) => { kept.add(id); dropped.delete(id); });
  step.dropped?.forEach((id) => { dropped.add(id); kept.delete(id); });

  const changed: Record<string, string> = {};
  for (const [name, value] of Object.entries(step.set ?? {})) {
    changed[name] = variables[name];
    variables[name] = value;
  }
  return {
    kept, dropped, changed,
    prompt: step.prompt ?? prev.prompt,
    tools: step.tools ?? prev.tools,
    picked: step.picked,
  };
}
