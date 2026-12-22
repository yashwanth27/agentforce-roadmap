import { useEffect, useRef, useState } from 'react';
import type { Snapshot, Step } from '../engine/types.ts';

type Token = [text: string, color: string, bold: 0 | 1];
export interface CodeLine { id: string; note: string; indent: number; tokens: Token[] }

interface Props { title: string; intro: string; lines: CodeLine[]; hasPrompt: boolean; step: Step; snapshot: Snapshot }

export function CodePanel({ title, intro, lines, hasPrompt, step, snapshot }: Props) {
  const box = useRef<HTMLOListElement>(null);
  const [open, setOpen] = useState<string | null>(null);
  const current = new Set(step.current);
  const first = step.current?.[0];

  useEffect(() => {
    setOpen(null);
    const list = box.current;
    const line = first && list?.querySelector<HTMLElement>(`[data-line="${first}"]`);
    // Scrolls the panel only; the page itself must not jump while playing.
    if (list && line) list.scrollTo({ top: line.offsetTop - 70 });
  }, [step.id, first]);

  return (
    <section className="panel code" aria-label={title}>
      <header><h2>{title}</h2><p>{intro} Select a line for an explanation.</p></header>
      <ol ref={box}>
        {lines.map((line) => {
          if (!line.tokens.length) return <li key={line.id} className="gap" aria-hidden="true" />;
          // An if line never reaches the model, so it is shown as true or false, not as kept or dropped.
          const condition = line.tokens.some(([text]) => text === 'if');
          const kept = snapshot.kept.has(line.id);
          const dropped = snapshot.dropped.has(line.id);
          const state = [current.has(line.id) && 'on', !condition && kept && 'kept', !condition && dropped && 'dropped'].filter(Boolean).join(' ');
          return (
            <li key={line.id} data-line={line.id} className={state}>
              <button type="button" aria-expanded={open === line.id} style={{ paddingLeft: `calc(${line.indent * 0.5}ch + 26px)` }}
                onClick={() => setOpen(open === line.id ? null : line.id)}>
                {line.tokens.map(([text, color, bold], i) => <span key={i} style={{ color, fontWeight: bold ? 600 : undefined }}>{text}</span>)}
                {condition && (kept || dropped) && <em className={kept ? 'true' : 'false'}>{kept ? 'true' : 'false'}</em>}
                {!condition && dropped && <span className="sr"> (left out)</span>}
              </button>
              {open === line.id && <p>{line.note}</p>}
            </li>
          );
        })}
      </ol>
      <ul className="key"><li className="on">This step</li>{hasPrompt && <><li className="kept">Sent to the model</li><li className="dropped">Left out</li></>}</ul>
    </section>
  );
}
