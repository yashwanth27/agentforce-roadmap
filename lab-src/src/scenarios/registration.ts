import type { Scenario, Source, Step } from '../engine/types.ts';

/*
 * WarrantyDesk (version 7) registering a pump over Apple Messages.
 * Real: subagents, actions, conditions, inputs and outputs, and the script text.
 * Invented: the customer, the serial, the dates, and what the model chooses to say.
 */

const GUIDE = 'https://developer.salesforce.com/docs/ai/agentforce/guide/';
const FLOW: Source = { label: 'Agent Script: Flow of Control', href: `${GUIDE}ascript-flow.html` };
const TOOLS: Source = { label: 'Agent Script: Tools', href: `${GUIDE}ascript-ref-tools.html` };
const UTILS: Source = { label: 'Agent Script: Utils', href: `${GUIDE}ascript-ref-utils.html` };
const AFTER: Source = { label: 'Agent Script: After Reasoning', href: `${GUIDE}ascript-ref-before-after-reasoning.html` };
const LOOP: Source = {
  label: 'Salesforce skill library: Instruction Resolution',
  href: 'https://github.com/forcedotcom/afv-library/blob/main/skills/agentforce-generate/references/instruction-resolution.md',
};

const SEE_ROUTING = 'sf agent trace read --session-id <ID> --format detail --dimension routing';
const SEE_ACTIONS = 'sf agent trace read --session-id <ID> --format detail --dimension actions';
const SEE_REASONS = 'sf agent trace read --session-id <ID> --format detail --dimension grounding';

const TRANSITIONS = ['go_to_registration', 'go_to_claim', 'go_to_status', 'go_to_pickup', 'go_to_escalation', 'go_to_off_topic', 'go_to_ambiguous'];
const ALWAYS = ['to_claim', 'escalate_now'];

const ROUTER_PROMPT = {
  owner: 'warranty_router',
  text: [
    'You are a router only. Do not answer questions yourself and do not call business actions. A first message that contains a serial number … means the customer wants to register a warranty. Route to registration.',
  ],
};
const BASE =
  'Register the warranty on the serial number the customer gives you, in this order. First, record the serial with remember_serial, then confirm it with check_serial. Then ask for the customer\'s full name, wait for the answer, then ask for their email address. One question per message. Then call register_warranty …';
const NOT_CHECKED = 'No serial has been looked up yet. If the conversation already contains a serial number, record and check it now. …';
const COMPLETE = 'Registration is complete. Confirm the details once, … and ask nothing further.';
const registration = (...text: string[]) => ({ owner: 'registration', text: [BASE, ...text] });

const BASE_LINES = ['s3', 's4', 's5', 's6'];
const CONDITIONS = { i1: ['i1', 'i1p'], i2: ['i2', 'i2p'], i3: ['i3', 'i3p'], i4: ['i4', 'i4p'], i5: ['i5', 'i5p'] };
const ROUTER_TOOLS = { visible: TRANSITIONS, hidden: [] };

/** The three router steps every message begins with. */
function enterRouter(prefix: string, messageNote: string, why: string, whyLogic: string): Step[] {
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

export const registrationScenario: Scenario = {
  id: 'registration',
  title: 'Registering a pump',
  intro: 'A customer scans the QR code on a new pump. WarrantyDesk needs three messages to register it. Step through what happens behind each reply.',
  variables: {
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
  },
  chapters: [
    {
      id: 'serial',
      message: 'Hi, registering my pump: SN-00042-1',
      steps: [
        {
          id: 'serial-message', lane: 'customer', kind: 'person', component: 'Apple Messages', title: 'The customer sends a message',
          input: 'Hi, registering my pump: SN-00042-1',
          processing: 'The message arrives in a messaging session. The script links three variables to that session: ContactId, EndUserId and RoutableId. They are filled in without asking the customer who they are.',
          output: 'The message, plus the linked variables.',
          evidence: 'implementation', set: { ContactId: '"003…"' },
        },
        ...enterRouter('serial', 'The message, and the starting value of every variable.',
          'go_to_registration',
          'The model compares the message with each tool’s name and description. The router’s instructions also say that a first message with a serial number means registration.'),
        {
          id: 'serial-resolve-1', lane: 'platform', kind: 'deterministic', component: 'Instructions, round 1', title: 'Conditions decide what the model will read',
          input: 'serial_found is False and serial_lookup_message is empty.',
          processing: 'Each if is checked against the variables. Only the first is true: nothing has been looked up yet. The text under the other four is dropped, and the model never sees it.',
          output: 'A prompt of two paragraphs.',
          evidence: 'documented', source: FLOW,
          current: ['i1', 'i2', 'i3', 'i4', 'i5'], kept: [...BASE_LINES, ...CONDITIONS.i1],
          dropped: [...CONDITIONS.i2, ...CONDITIONS.i3, ...CONDITIONS.i4, ...CONDITIONS.i5],
          prompt: registration(NOT_CHECKED),
        },
        {
          id: 'serial-tools-1', lane: 'platform', kind: 'deterministic', component: 'available when, round 1', title: 'Two tools stay hidden',
          input: 'serial_number is empty and serial_found is False.',
          processing: 'check_serial needs a recorded serial. register_warranty needs a pump that was found. Neither is true yet, so both are left off the list the model receives.',
          output: 'Three tools: remember_serial, to_claim and escalate_now.',
          evidence: 'documented', source: TOOLS,
          current: ['t2a', 't3a'], tools: { visible: ['remember_serial', ...ALWAYS], hidden: ['check_serial', 'register_warranty'] },
        },
        {
          id: 'serial-remember', lane: 'llm', kind: 'model', component: 'Model call, round 1', title: 'The model asks to save the serial',
          input: 'The finished prompt, the conversation and three tools.',
          processing: 'The prompt says to record the serial first. The model finds it in the message and fills in the three dots.',
          output: 'remember_serial(serial_number: "SN-00042-1")',
          evidence: 'simulated', source: UTILS, observe: SEE_REASONS,
          current: ['t1', 't1a'], picked: 'remember_serial',
        },
        {
          id: 'serial-set', lane: 'platform', kind: 'deterministic', component: '@utils.setVariables', title: 'The serial becomes a variable',
          input: '"SN-00042-1", supplied by the model.',
          processing: 'The value is written to memory. From here on, logic can use it without the model reading the chat again.',
          output: 'serial_number now has a value.',
          evidence: 'documented', source: UTILS, observe: SEE_ACTIONS,
          current: ['t1a'], set: { serial_number: '"SN-00042-1"' },
        },
        {
          id: 'serial-round-2', lane: 'platform', kind: 'deterministic', component: 'Round 2', title: 'Everything is rebuilt, and a tool appears',
          input: 'The new value of serial_number.',
          processing: 'After a tool call, the runtime rebuilds the instructions and the tool list before asking the model again. This is still the same customer message. The text comes out the same, but check_serial is now allowed.',
          output: 'The same prompt, with check_serial added to the tools.',
          evidence: 'documented', source: LOOP,
          current: ['t2a'], resetLines: true, kept: [...BASE_LINES, ...CONDITIONS.i1],
          dropped: [...CONDITIONS.i2, ...CONDITIONS.i3, ...CONDITIONS.i4, ...CONDITIONS.i5],
          prompt: registration(NOT_CHECKED),
          tools: { visible: ['remember_serial', 'check_serial', ...ALWAYS], hidden: ['register_warranty'] },
        },
        {
          id: 'serial-check', lane: 'llm', kind: 'model', component: 'Model call, round 2', title: 'The model asks for the lookup',
          input: 'The rebuilt prompt and four tools.',
          processing: 'The prompt says to confirm the serial with check_serial. The model only chooses the tool. The serial is bound to the variable, so the model cannot alter it.',
          output: 'check_serial',
          evidence: 'simulated', source: TOOLS, observe: SEE_REASONS,
          current: ['t2', 't2b'], picked: 'check_serial',
        },
        {
          id: 'serial-apex', lane: 'backend', kind: 'deterministic', component: 'CheckSerialRegistrationAction', title: 'Apex looks up the pump',
          input: 'serialNumber: "SN-00042-1"',
          processing: 'The action’s definition says this class reports whether the serial exists, whether it is registered, and until when it is covered. The code inside the class isn’t shown here. The customer sees “Looking up that serial number...” meanwhile.',
          output: 'found: true, alreadyRegistered: false, productName: "AquaFlow 300", contactFirstName: "Priya", message: "Serial found …", and more.',
          evidence: 'implementation', observe: SEE_ACTIONS,
          current: ['d1', 'd1a', 'd1b'],
        },
        {
          id: 'serial-map', lane: 'platform', kind: 'deterministic', component: 'set', title: 'The results are copied into variables',
          input: 'The outputs Apex returned.',
          processing: 'Each set line copies one output into one variable. An output with no set line isn’t kept.',
          output: 'Five variables change. The other two, already_registered and warranty_end_date, were returned but keep the values they had.',
          evidence: 'implementation',
          current: ['t2c', 't2d', 't2e'],
          set: { serial_found: 'True', serial_lookup_message: '"Serial found …"', asset_id: '"02i…"', product_name: '"AquaFlow 300"', customer_first_name: '"Priya"' },
        },
        {
          id: 'serial-round-3', lane: 'platform', kind: 'deterministic', component: 'Round 3', title: 'Rebuilt again, with a shorter prompt',
          input: 'serial_found is now True.',
          processing: 'All five conditions are false now, so “No serial has been looked up yet” disappears. register_warranty is allowed for the first time.',
          output: 'A prompt of one paragraph, and five tools.',
          evidence: 'documented', source: LOOP,
          current: ['i1', 'i2', 't3a'], resetLines: true, kept: BASE_LINES, dropped: Object.values(CONDITIONS).flat(),
          prompt: registration(),
          tools: { visible: ['remember_serial', 'check_serial', 'register_warranty', ...ALWAYS], hidden: [] },
        },
        {
          id: 'serial-answer', lane: 'llm', kind: 'model', component: 'Model call, round 3', title: 'The model writes a reply',
          input: 'The shorter prompt, the conversation, the lookup result and five tools.',
          processing: 'register_warranty is available, but the prompt says to collect a name first. The model answers in text and calls no tool.',
          output: '“Found it, thanks. What’s your full name?”',
          evidence: 'simulated', source: LOOP, observe: SEE_REASONS,
          current: ['s5'],
          tip: { text: 'Nothing but the prompt stops the model registering too early here. Apex would still refuse a name or email that doesn’t match the order.' },
        },
        {
          id: 'serial-reply', lane: 'customer', kind: 'person', component: 'Apple Messages', title: 'The reply is delivered',
          input: 'The model’s text.',
          processing: 'A reply with no tool call ends the loop. An after_reasoning block would run now, but registration doesn’t have one.',
          output: 'The customer reads: “Found it, thanks. What’s your full name?”',
          evidence: 'documented', source: AFTER,
        },
      ],
    },
    {
      id: 'name',
      message: 'Priya Shah',
      steps: [
        {
          id: 'name-message', lane: 'customer', kind: 'person', component: 'Apple Messages', title: 'The customer sends a name',
          input: 'Priya Shah',
          processing: 'This is a new message in the same session, so the variables still hold everything learned so far.',
          output: 'The message, plus variables that are already filled in.',
          evidence: 'documented', source: FLOW,
        },
        ...enterRouter('name', 'The message “Priya Shah”, and the variables from last time.',
          'go_to_registration',
          'On its own, a name matches none of the seven descriptions. The conversation makes the answer clear: the agent has just asked for it while registering a pump.'),
        {
          id: 'name-resolve', lane: 'platform', kind: 'deterministic', component: 'Instructions, round 1', title: 'All five conditions are false',
          input: 'serial_found is True. registration_done is False.',
          processing: 'None of the five situations applies, so only the opening paragraph is kept. Both tools that were hidden at the start are available.',
          output: 'A prompt of one paragraph, and five tools.',
          evidence: 'documented', source: FLOW,
          current: ['i1', 'i2', 'i3', 'i4', 'i5'], kept: BASE_LINES, dropped: Object.values(CONDITIONS).flat(),
          prompt: registration(),
          tools: { visible: ['remember_serial', 'check_serial', 'register_warranty', ...ALWAYS], hidden: [] },
        },
        {
          id: 'name-answer', lane: 'llm', kind: 'model', component: 'Model call, round 1', title: 'The model asks for the email',
          input: 'The prompt, the conversation and five tools.',
          processing: 'The prompt says to ask for the email next, one question per message. The model replies in text and calls no tool.',
          output: '“Thanks, Priya. And the email address on your order?”',
          evidence: 'simulated', source: LOOP, observe: SEE_REASONS,
          current: ['s5'],
          tip: { text: 'Look at the variables: the full name was not saved. It exists only in the conversation, and the model will have to find it there next time. The email is about to have the same problem.', href: '../agentforce-roadmap.html#/review/email', linkLabel: 'Suggested fix' },
        },
        {
          id: 'name-reply', lane: 'customer', kind: 'person', component: 'Apple Messages', title: 'The reply is delivered',
          input: 'The model’s text.',
          processing: 'No tool was called, so the loop ends after one round.',
          output: 'The customer reads: “Thanks, Priya. And the email address on your order?”',
          evidence: 'documented', source: LOOP,
        },
      ],
    },
    {
      id: 'email',
      message: 'priya.shah@example.com',
      steps: [
        {
          id: 'email-message', lane: 'customer', kind: 'person', component: 'Apple Messages', title: 'The customer sends an email address',
          input: 'priya.shah@example.com',
          processing: 'The third message in the same session.',
          output: 'The message, plus the same variables.',
          evidence: 'documented', source: FLOW,
        },
        ...enterRouter('email', 'The message, and the variables from last time.',
          'go_to_registration',
          'Again, the conversation makes the choice clear. The agent has just asked for this email.'),
        {
          id: 'email-resolve', lane: 'platform', kind: 'deterministic', component: 'Instructions, round 1', title: 'The same prompt as last time',
          input: 'No variable has changed since the last message.',
          processing: 'The same variables always produce the same prompt. Only the conversation has grown.',
          output: 'A prompt of one paragraph, and five tools.',
          evidence: 'documented', source: FLOW,
          current: ['i1', 'i2', 'i3', 'i4', 'i5'], kept: BASE_LINES, dropped: Object.values(CONDITIONS).flat(),
          prompt: registration(),
          tools: { visible: ['remember_serial', 'check_serial', 'register_warranty', ...ALWAYS], hidden: [] },
        },
        {
          id: 'email-register', lane: 'llm', kind: 'model', component: 'Model call, round 1', title: 'The model asks to register the pump',
          input: 'The prompt, the conversation and five tools.',
          processing: 'It now has everything the prompt asked for. It copies the name and email out of the conversation. The serial comes from the variable.',
          output: 'register_warranty(customerName: "Priya Shah", customerEmail: "priya.shah@example.com")',
          evidence: 'simulated', source: TOOLS, observe: SEE_REASONS,
          current: ['t3', 't3b', 't3c', 't3d'], picked: 'register_warranty',
        },
        {
          id: 'email-apex', lane: 'backend', kind: 'deterministic', component: 'RegisterWarrantyAction', title: 'Apex checks who is asking',
          input: 'serialNumber: "SN-00042-1", customerName: "Priya Shah", customerEmail: "priya.shah@example.com"',
          processing: 'The action’s definition says this class compares the name and email with the person who placed the order, and only then activates the warranty. The code inside the class isn’t shown here. No wording in the chat can skip this check.',
          output: 'success: true, needsEscalation: false, warrantyEndDate: "14 March 2029"',
          evidence: 'implementation', observe: SEE_ACTIONS,
          current: ['d2', 'd2a', 'd2b'],
        },
        {
          id: 'email-map', lane: 'platform', kind: 'deterministic', component: 'set', title: 'The results are copied into variables',
          input: 'The outputs Apex returned.',
          processing: 'success goes into registration_done, and the date into warranty_end_date. If the identity had not matched, needs_escalation would have become True instead.',
          output: 'registration_done is True.',
          evidence: 'implementation',
          current: ['t3e', 't3f', 't3g'], set: { registration_done: 'True', warranty_end_date: '"14 March 2029"' },
        },
        {
          id: 'email-round-2', lane: 'platform', kind: 'deterministic', component: 'Round 2', title: 'A new paragraph appears',
          input: 'registration_done is now True.',
          processing: 'The instructions are rebuilt. The last condition is finally true, so the model is told that registration is complete. It could not have been told that before Apex succeeded.',
          output: 'A prompt of two paragraphs.',
          evidence: 'documented', source: LOOP,
          current: ['i5', 'i5p'], resetLines: true, kept: [...BASE_LINES, ...CONDITIONS.i5],
          dropped: [...CONDITIONS.i1, ...CONDITIONS.i2, ...CONDITIONS.i3, ...CONDITIONS.i4],
          prompt: registration(COMPLETE),
        },
        {
          id: 'email-answer', lane: 'llm', kind: 'model', component: 'Model call, round 2', title: 'The model confirms',
          input: 'The rebuilt prompt, the conversation and the result from Apex.',
          processing: 'The new paragraph says to confirm the details once and ask nothing further. The model replies in text.',
          output: '“You’re all set, Priya. Your AquaFlow 300 (SN-00042-1) is covered until 14 March 2029.”',
          evidence: 'simulated', source: LOOP, observe: SEE_REASONS,
          current: ['i5p'],
        },
        {
          id: 'email-reply', lane: 'customer', kind: 'person', component: 'Apple Messages', title: 'The pump is registered',
          input: 'The model’s text.',
          processing: 'No tool was called, so the loop ends. The next message, even months later, will start at the router again.',
          output: 'The customer reads: “You’re all set, Priya. Your AquaFlow 300 (SN-00042-1) is covered until 14 March 2029.”',
          evidence: 'documented', source: FLOW,
        },
      ],
    },
  ],
};
