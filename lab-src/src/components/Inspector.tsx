import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import type { ReactNode } from 'react';
import type { Evidence, Step } from '../engine/types.ts';

export const EVIDENCE: Record<Evidence, { label: string; meaning: string }> = {
  documented: { label: 'Documented by Salesforce', meaning: 'How the platform works, with a link to the source.' },
  implementation: { label: 'own design', meaning: 'True here because of how this agent or app was built, not a rule of the platform.' },
  recommendation: { label: 'Recommendation', meaning: 'Advice, not a rule of the platform.' },
  simulated: { label: 'Simulated', meaning: 'A plausible model decision. A real run may word it, or choose, differently.' },
};

export function EvidenceTag({ kind, subject }: { kind: Evidence; subject: string }) {
  const label = kind === 'implementation' ? `${subject}’s ${EVIDENCE[kind].label}` : EVIDENCE[kind].label;
  return <span className={`evidence ${kind}`} title={EVIDENCE[kind].meaning}>{label}</span>;
}

const DECIDER = { person: 'A person', deterministic: 'Fixed rules decide', model: 'The model decides' } as const;

interface Props { step: Step; number: number; subject: string; next: string; question: ReactNode; open: boolean; mapHref?: string }

/** While a question is `open`, what comes next stays hidden. */
export function Inspector({ step, number, subject, next, question, open, mapHref }: Props) {
  return (
    <section className="panel inspector" aria-live="polite">
      <AnimatePresence mode="wait" initial={false}>
        <m.div key={step.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
          <h2>{number}. {step.title}</h2>
          <p className="who"><code>{step.component}</code><span className={`decider ${step.kind}`}>{DECIDER[step.kind]}</span>{mapHref && <a href={mapHref}>See it on the map</a>}</p>
          <dl>
            <dt>Input</dt><dd>{step.input}</dd>
            <dt>What happens</dt>
            <dd>{step.processing}
              <span className="cite"><EvidenceTag kind={step.evidence} subject={subject} />{step.source && <a href={step.source.href} target="_blank" rel="noopener">{step.source.label}</a>}</span>
            </dd>
            <dt>Output</dt><dd>{step.output}</dd>
            {!open && <><dt>Next</dt><dd>{next}</dd></>}
          </dl>
          {question}
          {step.tip && <p className="tip"><EvidenceTag kind="recommendation" subject={subject} />{step.tip.text}{step.tip.href && <> <a href={step.tip.href}>{step.tip.linkLabel}</a></>}</p>}
          {step.observe && <div className="observe"><b>See the real thing</b><p>In a preview run of your agent, this shows up in the trace:</p><code>{step.observe}</code></div>}
        </m.div>
      </AnimatePresence>
    </section>
  );
}
