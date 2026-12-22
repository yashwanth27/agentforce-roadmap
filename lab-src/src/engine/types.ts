/** One execution is data. Every view (lanes, inspector, code, state) reads the same steps. */

export type LaneId = 'customer' | 'platform' | 'llm' | 'backend' | 'external';

/** Who decides the outcome of a step: fixed rules, or the model. */
export type Kind = 'person' | 'deterministic' | 'model';

/** Where the claim in "What happens" comes from. */
export type Evidence = 'documented' | 'implementation' | 'recommendation' | 'simulated';

export interface Source { label: string; href: string }

export interface Tip { text: string; href?: string; linkLabel?: string }

export interface Step {
  id: string;
  lane: LaneId;
  kind: Kind;
  component: string;
  title: string;
  input: string;
  processing: string;
  output: string;
  evidence: Evidence;
  source?: Source;
  /** How to see this step in a real run, when the platform exposes it. */
  observe?: string;
  tip?: Tip;
  /** Script line ids, by what the step does to them. */
  current?: string[];
  kept?: string[];
  dropped?: string[];
  /** Clears earlier kept/dropped marks: a new block starts, or the instructions are rebuilt. */
  resetLines?: boolean;
  set?: Record<string, string>;
  prompt?: { owner: string; text: string[] };
  tools?: { visible: string[]; hidden: string[] };
  picked?: string;
}

export interface Chapter { id: string; message: string; steps: Step[] }

export interface ScriptLine { id: string; text: string; note: string }

export interface Scenario {
  id: string;
  title: string;
  intro: string;
  variables: Record<string, string>;
  chapters: Chapter[];
}

export interface Snapshot {
  variables: Record<string, string>;
  /** Values before this step ran, for the ones it changed. */
  changed: Record<string, string>;
  kept: Set<string>;
  dropped: Set<string>;
  prompt: Step['prompt'];
  tools: NonNullable<Step['tools']>;
  picked?: string;
}
