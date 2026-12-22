import { useEffect, useRef } from 'react';
import type { Scenario } from '../engine/types.ts';

interface Props { scenarios: Scenario[]; current?: Scenario; answers: Record<string, number> }

function score(scenario: Scenario, answers: Record<string, number>) {
  const asked = scenario.chapters.flatMap((c) => c.steps).filter((s) => s.ask);
  const right = asked.filter((s) => s.ask!.options[answers[s.id]]?.correct).length;
  return { right, total: asked.length };
}

export function ScenarioPicker({ scenarios, current, answers }: Props) {
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    // On phones the list scrolls sideways; keep the open scenario in view without moving the page.
    const on = nav.current?.querySelector<HTMLElement>('[aria-current]');
    if (nav.current && on) nav.current.scrollLeft = on.offsetLeft - nav.current.offsetLeft - 14;
  }, [current]);

  const group = (name: Scenario['group'], label: string) => (
    <div>
      <h2 id={`group-${name}`}>{label}</h2>
      <ul aria-labelledby={`group-${name}`}>
        {scenarios.filter((s) => s.group === name).map((s) => {
          const { right, total } = score(s, answers);
          return (
            <li key={s.id}>
              <a href={`#/${s.id}/1/1`} aria-current={s === current ? 'page' : undefined}>
                {s.title}<small aria-label={`${right} of ${total} questions right`}>{right}/{total}</small>
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
  return <nav ref={nav} className="picker" aria-label="Scenarios">
    <div>
      <h2 id="group-map">The whole agent</h2>
      <ul aria-labelledby="group-map"><li><a href="#/map" aria-current={current ? undefined : 'page'}>Architecture map</a></li></ul>
    </div>
    {group('works', 'When it works')}{group('fails', 'When it goes wrong')}</nav>;
}
