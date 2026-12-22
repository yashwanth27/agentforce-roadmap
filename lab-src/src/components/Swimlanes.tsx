import * as m from 'motion/react-m';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { LaneId, Step } from '../engine/types.ts';

const LANES: { id: LaneId; name: string }[] = [
  { id: 'customer', name: 'Customer and channel' },
  { id: 'platform', name: 'Agentforce platform' },
  { id: 'llm', name: 'LLM reasoning' },
  { id: 'backend', name: 'Salesforce backend' },
  { id: 'external', name: 'External integrations' },
];
const ROW = 42;
const MIN_COL = 46;

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setWidth(el.clientWidth));
    setWidth(el.clientWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

interface Props { steps: Step[]; current: number; hideNext: boolean; onSelect: (step: number) => void }

/** `hideNext` keeps the road ahead out of sight while a question about it is open. */
export function Swimlanes({ steps, current, hideNext, onSelect }: Props) {
  const [scroller, width] = useWidth<HTMLDivElement>();
  const col = Math.max(MIN_COL, width / steps.length);
  const at = (i: number) => ({ x: col * (i + 0.5), y: ROW * (LANES.findIndex((l) => l.id === steps[i].lane) + 0.5) });
  const path = (upTo: number) => steps.slice(0, upTo + 1).map((_, i) => {
    const p = at(i);
    if (i === 0) return `M${p.x} ${p.y}`;
    const from = at(i - 1);
    const mid = (from.x + p.x) / 2;
    return `C${mid} ${from.y} ${mid} ${p.y} ${p.x} ${p.y}`;
  }).join(' ');
  const here = at(current);
  const used = new Set(steps.map((s) => s.lane));
  const shown = hideNext ? steps.slice(0, current + 1) : steps;

  useEffect(() => {
    const el = scroller.current;
    if (el && el.scrollWidth > el.clientWidth) el.scrollTo({ left: here.x - el.clientWidth / 2 });
  }, [scroller, here.x]);

  return (
    <div className="lanes">
      <ul className="lane-names" style={{ gridAutoRows: ROW }}>
        {LANES.map((lane) => (
          <li key={lane.id} className={lane.id === steps[current].lane ? 'on' : hideNext || used.has(lane.id) ? '' : 'unused'}>
            {lane.name}{!hideNext && !used.has(lane.id) && <small>not used here</small>}
          </li>
        ))}
      </ul>
      <div className="lane-scroll" ref={scroller}>
        <div className="lane-board" style={{ width: col * steps.length, height: ROW * LANES.length }}>
          {LANES.map((lane, i) => <div key={lane.id} className={`lane-band${lane.id === steps[current].lane ? ' on' : ''}`} style={{ top: i * ROW, height: ROW }} />)}
          {width > 0 && (
            <>
              <svg width="100%" height="100%" aria-hidden="true">
                <path className="route" d={path(shown.length - 1)} />
                <path className="route done" d={path(current)} />
              </svg>
              <ol>
                {shown.map((step, i) => (
                  <li key={step.id} style={{ left: at(i).x, top: at(i).y }}>
                    <button type="button" className={`node ${step.kind}${i < current ? ' past' : ''}${i === current ? ' on' : ''}`}
                      aria-current={i === current ? 'step' : undefined} aria-label={`Step ${i + 1}: ${step.title}`} title={step.title}
                      onClick={() => onSelect(i)}>{i + 1}</button>
                  </li>
                ))}
              </ol>
              <m.span className="packet" aria-hidden="true" initial={false} animate={{ x: here.x, y: here.y }}
                transition={{ type: 'spring', stiffness: 170, damping: 24 }} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
