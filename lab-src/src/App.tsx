import { LazyMotion, MotionConfig, domAnimation } from 'motion/react';
import { useCallback, useMemo } from 'react';
import { CodePanel, type CodeLine } from './components/CodePanel.tsx';
import { EVIDENCE, EvidenceTag, Inspector } from './components/Inspector.tsx';
import { QuestionBox } from './components/QuestionBox.tsx';
import { ScenarioPicker } from './components/ScenarioPicker.tsx';
import { StatePanel } from './components/StatePanel.tsx';
import { Swimlanes } from './components/Swimlanes.tsx';
import { Transport } from './components/Transport.tsx';
import { replay } from './engine/replay.ts';
import type { CodeId, Evidence, Step } from './engine/types.ts';
import { useAnswers } from './engine/useAnswers.ts';
import { usePlayer } from './engine/usePlayer.ts';
import queue from './generated/queue.json';
import registration from './generated/registration.json';
import { scenarios } from './scenarios/index.ts';

const SITE = '../agentforce-roadmap.html';
const TABS = [['Agent', '#/'], ['Roadmap', '#/roadmap'], ['Tree', '#/tree'], ['Study', '#/study'], ['Trace', '#/trace']];
const LEGEND: Evidence[] = ['documented', 'implementation', 'simulated', 'recommendation'];
const CODE: Record<CodeId, { title: string; intro: string; lines: CodeLine[] }> = {
  registration: { title: 'The script', intro: 'From WarrantyDesk version 7, shortened.', lines: registration as unknown as CodeLine[] },
  queue: { title: 'The app’s code', intro: 'A JavaScript example, shortened.', lines: queue as unknown as CodeLine[] },
};

export function App() {
  const { ask, answers, setAsk, answer, clear } = useAnswers();
  const isOpen = useCallback((s: Step) => ask && s.ask !== undefined && s.ask.options[answers[s.id]] === undefined, [ask, answers]);
  const player = usePlayer(scenarios, isOpen);
  const { scenario, chapter, step } = player;
  const steps = scenario.chapters[chapter].steps;
  const current = steps[step];
  const snapshot = useMemo(() => replay(scenario, chapter, step), [scenario, chapter, step]);
  const code = CODE[scenario.code];
  const hasPrompt = scenario.code === 'registration';
  const following = scenario.chapters[chapter + 1];
  const next = steps[step + 1]?.title
    ?? (following ? (following.label ? `The same again: ${following.label.toLowerCase()}` : `The agent waits. Next message: “${following.message}”`) : 'This is the end of the scenario.');

  return (
    <LazyMotion features={domAnimation} strict><MotionConfig reducedMotion="user">
      <header className="topbar">
        <a className="brand" href={`${SITE}#/`}><span aria-hidden="true" /><b>Agentforce</b><em>developer roadmap</em></a>
        <nav aria-label="Site">{TABS.map(([name, hash]) => <a key={name} href={SITE + hash}>{name}</a>)}</nav>
        <a className="lab-link" href="./" aria-current="page">Lab</a>
      </header>
      <main>
        <ScenarioPicker scenarios={scenarios} current={scenario} answers={answers} />
        <div className="intro">
          <h1>{scenario.title}</h1>
          <p>{scenario.intro}</p>
          <label className="asks"><input type="checkbox" checked={ask} onChange={(e) => setAsk(e.target.checked)} />Ask me questions</label>
        </div>

        <ol className="chapters" aria-label="Customer messages">
          {scenario.chapters.map((c, i) => (
            <li key={c.id}>
              <button type="button" aria-current={i === chapter ? 'true' : undefined} onClick={() => player.goTo(i, 0)}>
                <small>{c.label ?? (scenario.chapters.length > 1 ? `Message ${i + 1}` : 'The customer’s message')}</small>{c.message}
              </button>
            </li>
          ))}
        </ol>

        <Swimlanes steps={steps} current={step} hideNext={player.held} onSelect={(s) => player.goTo(chapter, s)} />
        <Transport player={player} total={steps.length} />

        <div className="bench">
          <Inspector step={current} number={step + 1} subject={scenario.subject} next={next} open={player.held}
            question={ask && current.ask && <QuestionBox ask={current.ask} chosen={answers[current.id]} onAnswer={(o) => answer(current.id, o)} onClear={() => clear(current.id)} />} />
          <CodePanel title={code.title} intro={code.intro} lines={code.lines} hasPrompt={hasPrompt} step={current} snapshot={snapshot} />
          <StatePanel title={scenario.stateTitle} hasPrompt={hasPrompt} snapshot={snapshot} />
        </div>

        <section className="legend">
          <h2>How to read the labels</h2>
          <p>These are simulations, not recordings. {hasPrompt
            ? 'The agent’s script, actions and rules are real. The customer, the pump and the model’s choices are invented.'
            : 'The Agent API’s limit is real. The app, the customer and the replies are invented.'}</p>
          <dl>{LEGEND.map((e) => <div key={e}><dt><EvidenceTag kind={e} subject={scenario.subject} /></dt><dd>{EVIDENCE[e].meaning}</dd></div>)}</dl>
        </section>
      </main>
    </MotionConfig></LazyMotion>
  );
}
