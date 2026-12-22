import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Scenario, Step } from './types.ts';

export const SPEEDS = [0.5, 1, 2] as const;
/** Long enough to read the step: about 160 ms a word, plus a moment to look at the lanes. */
const readingTime = (step: Step) => 2000 + 160 * `${step.input} ${step.processing} ${step.output}`.split(/\s+/).length;

interface Position { scenario: number; chapter: number; step: number }

/** Reads `#/registration/2/5` (message 2, step 5). Anything invalid falls back to the start. */
function fromHash(scenarios: Scenario[]): Position {
  const [, id, c, s] = window.location.hash.split('/');
  const scenario = Math.max(0, scenarios.findIndex((x) => x.id === id));
  const chapters = scenarios[scenario].chapters;
  const chapter = Number(c) - 1;
  const step = Number(s) - 1;
  if (scenarios[scenario].id !== id || !chapters[chapter]) return { scenario, chapter: 0, step: 0 };
  return { scenario, chapter, step: chapters[chapter].steps[step] ? step : 0 };
}

/** `isHeld` pauses the timer on a step, for example while a question waits for an answer. */
export function usePlayer(scenarios: Scenario[], isHeld: (step: Step) => boolean) {
  const [pos, setPos] = useState<Position>(() => fromHash(scenarios));
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(1);

  const scenario = scenarios[pos.scenario];
  const steps = scenario.chapters[pos.chapter].steps;
  const step = steps[pos.step];
  const atStart = pos.chapter === 0 && pos.step === 0;
  const atEnd = pos.chapter === scenario.chapters.length - 1 && pos.step === steps.length - 1;
  const held = isHeld(step);

  const advance = useCallback(() => setPos((p) => {
    const chapters = scenarios[p.scenario].chapters;
    if (p.step < chapters[p.chapter].steps.length - 1) return { ...p, step: p.step + 1 };
    if (p.chapter < chapters.length - 1) return { ...p, chapter: p.chapter + 1, step: 0 };
    return p;
  }), [scenarios]);

  const goTo = useCallback((chapter: number, next: number) => { setPlaying(false); setPos((p) => ({ ...p, chapter, step: next })); }, []);
  const next = useCallback(() => { setPlaying(false); advance(); }, [advance]);
  const back = useCallback(() => {
    setPlaying(false);
    setPos((p) => {
      if (p.step > 0) return { ...p, step: p.step - 1 };
      if (p.chapter > 0) return { ...p, chapter: p.chapter - 1, step: scenarios[p.scenario].chapters[p.chapter - 1].steps.length - 1 };
      return p;
    });
  }, [scenarios]);
  const toggle = useCallback(() => {
    if (!playing && atEnd) setPos((p) => ({ ...p, chapter: 0, step: 0 }));
    setPlaying((v) => !v);
  }, [playing, atEnd]);
  const replayMessage = useCallback(() => { setPos((p) => ({ ...p, step: 0 })); setPlaying(true); }, []);

  useEffect(() => {
    if (!playing || held) return;
    if (atEnd) { setPlaying(false); return; }
    const timer = window.setTimeout(advance, readingTime(step) / speed);
    return () => window.clearTimeout(timer);
  }, [playing, held, atEnd, speed, step, advance]);

  useEffect(() => {
    window.history.replaceState(null, '', `#/${scenario.id}/${pos.chapter + 1}/${pos.step + 1}`);
  }, [scenario.id, pos]);

  useEffect(() => {
    const onHash = () => {
      if (window.location.hash.startsWith('#/map')) return;
      setPlaying(false); setPos(fromHash(scenarios)); };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [scenarios]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest('input, select, textarea')) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); back(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, back]);

  return useMemo(() => ({ chapter: pos.chapter, step: pos.step, scenario, playing, held, speed, setSpeed, atStart, atEnd, goTo, next, back, toggle, replayMessage }),
    [pos, scenario, playing, held, speed, atStart, atEnd, goTo, next, back, toggle, replayMessage]);
}

export type Player = ReturnType<typeof usePlayer>;
