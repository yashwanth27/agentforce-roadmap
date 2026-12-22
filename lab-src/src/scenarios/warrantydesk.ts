import type { Source, Step } from '../engine/types.ts';

/* The parts of WarrantyDesk (version 7) that several scenarios share. */

const GUIDE = 'https://developer.salesforce.com/docs/ai/agentforce/guide/';
export const FLOW: Source = { label: 'Agent Script: Flow of Control', href: `${GUIDE}ascript-flow.html` };
export const TOOLS: Source = { label: 'Agent Script: Tools', href: `${GUIDE}ascript-ref-tools.html` };
export const UTILS: Source = { label: 'Agent Script: Utils', href: `${GUIDE}ascript-ref-utils.html` };
export const AFTER: Source = { label: 'Agent Script: After Reasoning', href: `${GUIDE}ascript-ref-before-after-reasoning.html` };
export const ACTIONS: Source = { label: 'Agent Script: Actions', href: `${GUIDE}ascript-ref-actions.html` };
export const BLOCKS: Source = { label: 'Agent Script: Blocks', href: `${GUIDE}ascript-blocks.html` };
export const API: Source = { label: 'Agent API: Troubleshooting', href: `${GUIDE}agent-api-troubleshooting.html` };
export const LOOP: Source = {
  label: 'Salesforce skill library: Instruction Resolution',
  href: 'https://github.com/forcedotcom/afv-library/blob/main/skills/agentforce-generate/references/instruction-resolution.md',
};

export const SEE_ROUTING = 'sf agent trace read --session-id <ID> --format detail --dimension routing';
export const SEE_ACTIONS = 'sf agent trace read --session-id <ID> --format detail --dimension actions';
export const SEE_REASONS = 'sf agent trace read --session-id <ID> --format detail --dimension grounding';

export const TRANSITIONS = ['go_to_registration', 'go_to_claim', 'go_to_status', 'go_to_pickup', 'go_to_escalation', 'go_to_off_topic', 'go_to_ambiguous'];
export const ALWAYS = ['to_claim', 'escalate_now'];

export const ROUTER_PROMPT = {
  owner: 'warranty_router',
  text: [
    'You are a router only. Do not answer questions yourself and do not call business actions. A first message that contains a serial number … means the customer wants to register a warranty. Route to registration.',
  ],
};
export const BASE =
  'Register the warranty on the serial number the customer gives you, in this order. First, record the serial with remember_serial, then confirm it with check_serial. Then ask for the customer\'s full name, wait for the answer, then ask for their email address. One question per message. Then call register_warranty …';
export const NOT_CHECKED = 'No serial has been looked up yet. If the conversation already contains a serial number, record and check it now. …';
export const NOT_FOUND = 'A serial has already been looked up and was not found in our records. Do not look up the same value again. Tell the customer plainly that the serial did not match, ask them to re-read it from the sticker in case a character was misread, and if the second attempt also fails offer to bring in a person.';
export const MISMATCH = 'The details the customer gave did not match the person on the order, so the warranty was not registered. Do not retry and do not ask them to guess. Say you need a colleague to verify the details and escalate.';
export const COMPLETE = 'Registration is complete. Confirm the details once, … and ask nothing further.';
export const registration = (...text: string[]) => ({ owner: 'registration', text: [BASE, ...text] });

export const BASE_LINES = ['s3', 's4', 's5', 's6'];
export const CONDITIONS = { i1: ['i1', 'i1p'], i2: ['i2', 'i2p'], i3: ['i3', 'i3p'], i4: ['i4', 'i4p'], i5: ['i5', 'i5p'] };
export const ROUTER_TOOLS = { visible: TRANSITIONS, hidden: [] };

/** Every condition, split into kept and dropped lines given the ones that are true. */
export function conditions(...open: (keyof typeof CONDITIONS)[]) {
  const names = Object.keys(CONDITIONS) as (keyof typeof CONDITIONS)[];
  return {
    kept: [...BASE_LINES, ...open.flatMap((n) => CONDITIONS[n])],
    dropped: names.filter((n) => !open.includes(n)).flatMap((n) => CONDITIONS[n]),
  };
}

export const EVERY_CONDITION = Object.keys(CONDITIONS);
export const TOOLS_START = { visible: ['remember_serial', ...ALWAYS], hidden: ['check_serial', 'register_warranty'] };
export const TOOLS_SERIAL = { visible: ['remember_serial', 'check_serial', ...ALWAYS], hidden: ['register_warranty'] };
export const TOOLS_FOUND = { visible: ['remember_serial', 'check_serial', 'register_warranty', ...ALWAYS], hidden: [] };

export const EMPTY_VARIABLES = {
  ContactId: '""',
  serial_number: '""',
  serial_found: 'False',
  serial_lookup_message: '""',
  asset_id: '""',
  product_name: '""',
  already_registered: 'False',
  customer_first_name: '""',
  registration_done: 'False',
  needs_escalation: 'False',
  warranty_end_date: '""',
};
/** What a successful check_serial writes. */
export const LOOKUP_RESULT = {
  serial_found: 'True',
  serial_lookup_message: '"AquaFlow 300 … is in our records and not registered yet. …"',
  asset_id: '"02i…"',
  product_name: '"AquaFlow 300"',
  customer_first_name: '"Priya"',
};
/** Memory once the pump has been found, before the warranty is registered. */
export const AFTER_LOOKUP = { ...EMPTY_VARIABLES, ContactId: '"003…"', serial_number: '"SN-00042-1"', ...LOOKUP_RESULT };

/** The router's three steps as one, for scenarios about something else. */
export function viaRouter(id: string, message: string, why: string): Step {
  return {
    id, lane: 'llm', kind: 'model', component: 'warranty_router', title: 'The router chooses registration',
    input: message,
    processing: `The message enters at the router, like every message. ${why} The transition then hands over to registration. “Registering a pump” shows these three steps one by one.`,
    output: 'go_to_registration',
    evidence: 'simulated', source: FLOW, observe: SEE_ROUTING,
    current: ['r6', 'r7'], resetLines: true, prompt: ROUTER_PROMPT, tools: ROUTER_TOOLS, picked: 'go_to_registration',
  };
}

/** The three router steps every message begins with. */
export function enterRouter(prefix: string, messageNote: string, why: string, whyLogic: string): Step[] {
  return [
    {
      id: `${prefix}-router`, lane: 'platform', kind: 'deterministic', component: 'start_agent warranty_router', title: 'The router is resolved',
      input: messageNote,
      processing: 'Every message enters at start_agent. The runtime reads the router’s instructions from top to bottom. There are no conditions in them, so all of the text is kept.',
      output: 'A finished router prompt, and seven transitions offered as tools.',
      evidence: 'documented', source: FLOW,
      current: ['r0', 'r3', 'r4'], kept: ['r3', 'r4'], resetLines: true, prompt: ROUTER_PROMPT, tools: ROUTER_TOOLS,
    },
    {
      id: `${prefix}-route`, lane: 'llm', kind: 'model', component: 'Model call: routing', title: 'The model picks a transition',
      input: 'The router prompt, the conversation so far, and the names and descriptions of seven tools.',
      processing: whyLogic,
      output: why,
      evidence: 'simulated', source: TOOLS, observe: SEE_ROUTING,
      current: ['r6', 'r7'], tools: ROUTER_TOOLS, picked: 'go_to_registration',
    },
    {
      id: `${prefix}-transition`, lane: 'platform', kind: 'deterministic', component: '@utils.transition to', title: 'Control moves to registration',
      input: 'The chosen tool, go_to_registration.',
      processing: 'A transition is one way. The router’s prompt is thrown away, and registration is read from its first line. Variables keep their values.',
      output: 'registration is now the running subagent.',
      evidence: 'documented', source: UTILS, observe: SEE_ROUTING,
      current: ['s0'], resetLines: true, prompt: { owner: 'registration', text: [] }, tools: { visible: [], hidden: [] },
    },
  ];
}
