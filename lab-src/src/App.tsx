import { LazyMotion, MotionConfig, domAnimation } from 'motion/react';
import { useMemo } from 'react';
import { CodePanel, type CodeLine } from './components/CodePanel.tsx';
import { EVIDENCE, EvidenceTag, Inspector } from './components/Inspector.tsx';
import { StatePanel } from './components/StatePanel.tsx';
import { Swimlanes } from './components/Swimlanes.tsx';
import { Transport } from './components/Transport.tsx';
import { replay } from './engine/replay.ts';
import type { Evidence } from './engine/types.ts';
import { usePlayer } from './engine/usePlayer.ts';
import code from './generated/registration.json';
import { registrationScenario as scenario } from './scenarios/registration.ts';

const SITE = '../agentforce-roadmap.html';
const TABS = [['Agent', '#/'], ['Roadmap', '#/roadmap'], ['Tree', '#/tree'], ['Study', '#/study'], ['Trace', '#/trace']];
const LEGEND: Evidence[] = ['documented', 'implementation', 'simulated', 'recommendation'];

export function App() {
  const player = usePlayer(scenario);
  const { chapter, step } = player;
  const steps = scenario.chapters[chapter].steps;
  const snapshot = useMemo(() => replay(scenario, chapter, step), [chapter, step]);
  const upcoming = steps[step + 1]
    ?? scenario.chapters[chapter + 1]?.steps[0];

  return (
    <LazyMotion features={domAnimation} strict><MotionConfig reducedMotion="user">
      <header className="topbar">
        <a className="brand" href={`${SITE}#/`}><span aria-hidden="true" /><b>Agentforce</b><em>developer roadmap</em></a>
        <nav aria-label="Site">{TABS.map(([name, hash]) => <a key={name} href={SITE + hash}>{name}</a>)}</nav>
        <a className="lab-link" href="./" aria-current="page">Lab</a>
      </header>
      <main>
        <div className="intro">
          <h1>{scenario.title}</h1>
          <p>{scenario.intro}</p>
        </div>

        <ol className="chapters" aria-label="Customer messages">
          {scenario.chapters.map((c, i) => (
            <li key={c.id}>
              <button type="button" aria-current={i === chapter ? 'true' : undefined} onClick={() => player.goTo(i, 0)}>
                <small>Message {i + 1}</small>{c.message}
              </button>
            </li>
          ))}
        </ol>

        <Swimlanes steps={steps} current={step} onSelect={(s) => player.goTo(chapter, s)} />
        <Transport player={player} total={steps.length} />

        <div className="bench">
          <Inspector step={steps[step]} number={step + 1}
            next={upcoming ? (steps[step + 1] ? upcoming.title : `The agent waits. Next message: “${scenario.chapters[chapter + 1].message}”`) : 'The agent waits for the next message.'} />
          <CodePanel lines={code as unknown as CodeLine[]} step={steps[step]} snapshot={snapshot} />
          <StatePanel snapshot={snapshot} />
        </div>

        <section className="legend">
          <h2>How to read the labels</h2>
          <p>This is a simulation, not a recording. The agent’s script, actions and rules are real. The customer, the pump and the model’s choices are invented.</p>
          <dl>{LEGEND.map((e) => <div key={e}><dt><EvidenceTag kind={e} /></dt><dd>{EVIDENCE[e].meaning}</dd></div>)}</dl>
        </section>
      </main>
    </MotionConfig></LazyMotion>
  );
}
