import { Suspense, lazy, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { MapList } from './MapList.tsx';
import { NodePanel, RunPanel, StartPanel } from './Panels.tsx';
import { byId, linksOf, trail } from './graph.ts';
import { type Lit, parse, runHref } from './route.ts';

// React Flow is only downloaded when the canvas is shown.
const Canvas = lazy(() => import('./Canvas.tsx'));

const wide = window.matchMedia('(min-width: 1240px)');
const useWide = () => useSyncExternalStore((f) => { wide.addEventListener('change', f); return () => wide.removeEventListener('change', f); }, () => wide.matches);

export function MapView({ hash }: { hash: string }) {
  const isWide = useWide();
  const { selected, run } = useMemo(() => parse(hash), [hash]);
  const lit = useMemo<Lit | undefined>(() => {
    if (run) return trail(run.walk, run.at);
    if (!selected) return undefined;
    const links = linksOf(selected);
    return { nodes: new Set([selected, ...links.flatMap((l) => [l.from, l.to])]), links: new Set(links.map((l) => l.id)) };
  }, [selected, run]);

  const panel = useRef<HTMLElement>(null);
  useEffect(() => { panel.current?.scrollTo(0, 0); }, [selected, run]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Escape' && selected) window.location.hash = '#/map';
      const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      const stop = by && run?.walk[run.at + by];
      if (run && stop) { e.preventDefault(); window.location.replace(runHref(run, stop.steps[0].index)); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [run, selected]);

  const node = selected ? byId.get(selected) : undefined;
  const details = run ? <RunPanel run={run} /> : node ? <NodePanel node={node} /> : <StartPanel />;

  return (
    <>
      <div className="intro">
        <h1>Architecture map</h1>
        <p>{isWide ? 'Everything WarrantyDesk is made of. Select a part to see its rules, or follow a message.' : 'Everything WarrantyDesk is made of. Tap a part to see its rules, or follow a message.'}</p>
      </div>
      {isWide
        ? <div className="map">
            <Suspense fallback={<p className="map-wait">Loading the map…</p>}><Canvas selected={selected} lit={lit} run={run} /></Suspense>
            <section ref={panel} className="panel map-panel" aria-live="polite">{details}</section>
          </div>
        : <MapList selected={selected} lit={lit} details={details} inline={!run && node !== undefined} />}
      <section className="legend">
        <h2>What the map is based on</h2>
        <p>This is how one agent was designed, not how every Agentforce agent is laid out. The subagents, tools and conditions come from WarrantyDesk’s version 7 script. The records come from reading its Apex classes. The runs are simulations.</p>
      </section>
    </>
  );
}
