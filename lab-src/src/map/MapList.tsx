import { type ReactNode, useEffect, useRef } from 'react';
import { COLUMNS, NODES } from './data.ts';
import { type Lit, nodeHref } from './route.ts';

interface Props { selected?: string; lit?: Lit; details: ReactNode; inline: boolean }

/** The same map for narrow screens. `inline` opens the details under the selected item. */
export function MapList({ selected, lit, details, inline }: Props) {
  const open = useRef<HTMLLIElement>(null);
  useEffect(() => {
    // Following a link inside the details can open an item that is off screen.
    const top = open.current?.getBoundingClientRect().top;
    if (top !== undefined && (top < 62 || top > window.innerHeight - 160)) open.current!.scrollIntoView();
  }, [selected, inline]);

  return (
    <>
      {!inline && <section className="panel map-panel" aria-live="polite">{details}</section>}
      {COLUMNS.map((title, col) => (
        <section key={title} className="map-list">
          <h2>{title}</h2>
          <ul>
            {NODES.filter((n) => n.col === col).map((n) => {
              const on = n.id === selected;
              return (
                <li key={n.id} ref={inline && on ? open : undefined}>
                  <a className={`map-node ${n.kind}${on ? ' on' : ''}${lit && !lit.nodes.has(n.id) ? ' faded' : ''}`} href={on && inline ? '#/map' : nodeHref(n.id)} aria-expanded={inline ? on : undefined}>{n.name}</a>
                  {inline && on && <section className="panel map-panel">{details}</section>}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
}
