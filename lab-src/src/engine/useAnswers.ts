import { useCallback, useEffect, useState } from 'react';

const KEY = 'afkb-lab';
interface Saved { ask: boolean; answers: Record<string, number> }

function load(): Saved {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Saved>;
    return { ask: saved.ask !== false, answers: saved.answers && typeof saved.answers === 'object' ? saved.answers : {} };
  } catch {
    return { ask: true, answers: {} };
  }
}

/** Answers are kept in this browser, by step id, next to the site's own progress. */
export function useAnswers() {
  const [saved, setSaved] = useState(load);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* Private browsing: the answers last until the page closes. */ }
  }, [saved]);

  const setAsk = useCallback((ask: boolean) => setSaved((s) => ({ ...s, ask })), []);
  const answer = useCallback((id: string, option: number) => setSaved((s) => ({ ...s, answers: { ...s.answers, [id]: option } })), []);
  const clear = useCallback((id: string) => setSaved((s) => {
    const answers = { ...s.answers };
    delete answers[id];
    return { ...s, answers };
  }), []);
  return { ...saved, setAsk, answer, clear };
}

export type AnswerStore = ReturnType<typeof useAnswers>;
