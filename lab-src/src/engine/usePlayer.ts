import { useCallback, useEffect, useState } from 'react';
import type { Scenario, Step } from './types.ts';

export const SPEEDS = [0.5, 1, 2] as const;
/** Long enough to read the step: about 160 ms a word, plus a moment to look at the lanes. */
const readingTime = (step: Step) => 2000 + 160 * `${step.input} ${step.processing} ${step.output}`.split(/\s+/).length;

interface Position { chapter: number; step: number }

/** Reads `#/registration/2/5` (message 2, step 5). Anything invalid falls back to the start. */
function fromHash(scenario: Scenario): Position {
  const [, id, c, s] = window.location.hash.split('/');
  const chapter = Number(c) - 1;
  const step = Number(s) - 1;
  if (id !== scenario.id || !scenario.chapters[chapter]) return { chapter: 0, step: 0 };
  return { chapter, step: scenario.chapters[chapter].steps[step] ? step : 0 };
}

export function usePlayer(scenario: Scenario) {
  const [pos, setPos] = useState<Position>(() => fromHash(scenario));
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(1);

  const steps = scenario.chapters[pos.chapter].steps;
  const atStart = pos.chapter === 0 && pos.step === 0;
  const atEnd = pos.chapter === scenario.chapters.length - 1 && pos.step === steps.length - 1;

  const advance = useCallback(() => setPos((p) => {
    if (p.step < scenario.chapters[p.chapter].steps.length - 1) return { ...p, step: p.step + 1 };
    if (p.chapter < scenario.chapters.length - 1) return { chapter: p.chapter + 1, step: 0 };
    return p;
  }), [scenario]);

  const goTo = useCallback((chapter: number, step: number) => { setPlaying(false); setPos({ chapter, step }); }, []);
  const next = useCallback(() => { setPlaying(false); advance(); }, [advance]);
  const back = useCallback(() => {
    setPlaying(false);
    setPos((p) => {
      if (p.step > 0) return { ...p, step: p.step - 1 };
      if (p.chapter > 0) return { chapter: p.chapter - 1, step: scenario.chapters[p.chapter - 1].steps.length - 1 };
      return p;
    });
  }, [scenario]);
  const toggle = useCallback(() => {
    if (!playing && atEnd) setPos({ chapter: 0, step: 0 });
    setPlaying((v) => !v);
  }, [playing, atEnd]);
  const replayMessage = useCallback(() => { setPos((p) => ({ ...p, step: 0 })); setPlaying(true); }, []);

  useEffect(() => {
    if (!playing) return;
    if (atEnd) { setPlaying(false); return; }
    const timer = window.setTimeout(advance, readingTime(scenario.chapters[pos.chapter].steps[pos.step]) / speed);
    return () => window.clearTimeout(timer);
  }, [playing, atEnd, speed, pos, advance, scenario]);

  useEffect(() => {
    window.history.replaceState(null, '', `#/${scenario.id}/${pos.chapter + 1}/${pos.step + 1}`);
  }, [scenario.id, pos]);

  useEffect(() => {
    const onHash = () => { setPlaying(false); setPos(fromHash(scenario)); };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [scenario]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest('input, select, textarea')) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); back(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, back]);

  return { ...pos, playing, speed, setSpeed, atStart, atEnd, goTo, next, back, toggle, replayMessage };
}

export type Player = ReturnType<typeof usePlayer>;
