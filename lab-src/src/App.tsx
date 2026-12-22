import { LazyMotion, MotionConfig, domAnimation } from 'motion/react';
import { useEffect, useState } from 'react';
import { Runs } from './components/Runs.tsx';
import { ScenarioPicker } from './components/ScenarioPicker.tsx';
import { useAnswers } from './engine/useAnswers.ts';
import { MapView } from './map/MapView.tsx';
import { scenarios } from './scenarios/index.ts';

const SITE = '../agentforce-roadmap.html';
const TABS = [['Agent', '#/'], ['Roadmap', '#/roadmap'], ['Tree', '#/tree'], ['Study', '#/study'], ['Trace', '#/trace']];

export function App() {
  const store = useAnswers();
  const [hash, setHash] = useState(window.location.hash);
  const [scenario, setScenario] = useState(scenarios[0]);
  useEffect(() => {
    const onHash = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const isMap = hash.startsWith('#/map');

  return (
    <LazyMotion features={domAnimation} strict><MotionConfig reducedMotion="user">
      <header className="topbar">
        <a className="brand" href={`${SITE}#/`}><span aria-hidden="true" /><b>Agentforce</b><em>developer roadmap</em></a>
        <nav aria-label="Site">{TABS.map(([name, to]) => <a key={name} href={SITE + to}>{name}</a>)}</nav>
        <a className="lab-link" href="./" aria-current="page">Lab</a>
      </header>
      <main>
        <ScenarioPicker scenarios={scenarios} current={isMap ? undefined : scenario} answers={store.answers} />
        {isMap ? <MapView hash={hash} /> : <Runs store={store} onScenario={setScenario} />}
      </main>
    </MotionConfig></LazyMotion>
  );
}
