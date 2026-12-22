/*
 * WarrantyDesk version 7 as a map. Tools, rules, inputs and outputs are from the published script;
 * the records each action touches are from its Apex class. Connections are derived from this data.
 */

export type NodeKind = 'channel' | 'router' | 'subagent' | 'apex' | 'flow' | 'record' | 'person';

export interface Input { name: string; from: 'model' | string }

export interface Tool {
  name: string;
  does: 'moves to' | 'runs' | 'saves' | 'hands over';
  /** The node on the other end, if the tool leaves the subagent. */
  to?: string;
  /** What the model reads when it decides. */
  description: string;
  /** The available when condition. Without one, the tool is always on offer. */
  rule?: string;
  inputs?: Input[];
  saves?: string[];
}

export interface MapNode {
  id: string;
  kind: NodeKind;
  name: string;
  about: string;
  col: number;
  row: number;
  tools?: Tool[];
  /** How many if conditions shape the prompt. */
  conditions?: number;
  /** Links to the review page: [id, title]. */
  review?: [string, string][];
  topic?: [string, string];
}

const model = (...names: string[]): Input[] => names.map((name) => ({ name, from: 'model' }));
const bound = (pairs: Record<string, string>): Input[] => Object.entries(pairs).map(([name, from]) => ({ name, from }));
const go = (name: string, to: string, description: string): Tool => ({ name, does: 'moves to', to, description });
const escalate = (name = 'escalate_now', description = 'Hand the conversation to a human support agent'): Tool => ({ name, does: 'hands over', to: 'omni', description });

export const NODES: MapNode[] = [
  {
    id: 'channel', kind: 'channel', name: 'Apple Messages', col: 0, row: 4,
    about: 'Where the customer writes. The messaging session also fills in three linked variables, EndUserId, ContactId and RoutableId, so the agent can know who is writing without asking.',
    topic: ['ascript-variables', 'Variables'],
  },
  {
    id: 'router', kind: 'router', name: 'warranty_router', col: 1, row: 4, conditions: 0,
    about: 'Every message enters here, even in the middle of a task. Its only job is to choose a subagent. It answers nothing itself and calls no Apex.',
    topic: ['patterns-router', 'Agent router'],
    tools: [
      go('go_to_registration', 'registration', 'Register a product warranty, or check whether a serial number is already registered'),
      go('go_to_claim', 'claim_intake', 'File a warranty claim because a product is faulty, damaged, incomplete or wrong'),
      go('go_to_status', 'claim_status', 'Check progress on a claim that was already filed'),
      go('go_to_pickup', 'pickup_scheduling', 'Book a collection slot for a claim that has been approved'),
      go('go_to_escalation', 'escalation', 'Hand the conversation to a human support agent'),
      go('go_to_off_topic', 'off_topic', 'Anything unrelated to warranty registration or warranty claims, such as pricing or sales questions'),
      go('go_to_ambiguous', 'ambiguous_question', 'The request is too vague to act on'),
    ],
  },
  {
    id: 'registration', kind: 'subagent', name: 'registration', col: 2, row: 0.5, conditions: 5,
    about: 'Registers a warranty from a serial number. Its conditions cover a serial that hasn’t been checked, wasn’t found or is already registered.',
    review: [['retries', 'Retries are counted in the model’s head'], ['save-failed', 'A failed save has no instructions'], ['email', 'The email is collected but not kept']],
    tools: [
      { name: 'remember_serial', does: 'saves', description: 'Record the serial number the customer supplied', inputs: model('serial_number'), saves: ['serial_number'] },
      {
        name: 'check_serial', does: 'runs', to: 'check_serial', description: 'Confirm the serial number against our records', rule: '@variables.serial_number != ""',
        inputs: bound({ serialNumber: 'serial_number' }),
        saves: ['serial_found', 'serial_lookup_message', 'asset_id', 'product_name', 'already_registered', 'warranty_end_date', 'customer_first_name'],
      },
      {
        name: 'register_warranty', does: 'runs', to: 'register_warranty', description: 'Activate the warranty once the name and email have been collected', rule: '@variables.serial_found == True',
        inputs: [...bound({ serialNumber: 'serial_number' }), ...model('customerName', 'customerEmail')],
        saves: ['registration_done', 'needs_escalation', 'warranty_end_date'],
      },
      go('to_claim', 'claim_intake', 'The customer wants to file a claim instead'),
      escalate(),
    ],
  },
  {
    id: 'claim_intake', kind: 'subagent', name: 'claim_intake', col: 2, row: 2.5, conditions: 5,
    about: 'Files a warranty claim. The script holds the create_claim tool back until the kind of problem and a description are both saved.',
    review: [['claim-filter', 'The claim tool doesn’t check cover or the chosen product'], ['stale', 'A second claim can inherit the first one’s answers'], ['fetch', 'The product lookup depends on the model remembering Step 1'], ['choices', 'Fixed choices are typed as free text']],
    tools: [
      {
        name: 'find_products', does: 'runs', to: 'get_customer_assets', description: 'List the customer’s registered products and which are still covered',
        inputs: [...bound({ contactId: 'ContactId', messagingEndUserId: 'EndUserId' }), ...model('customerEmail')],
        saves: ['warranty_active', 'claim_asset_id', 'product_name'],
      },
      { name: 'remember_claim_product', does: 'saves', description: 'Record the serial number of the product the customer chose to claim against, copied exactly from the list you showed them', inputs: model('claim_serial'), saves: ['claim_serial'] },
      { name: 'remember_defect', does: 'saves', description: 'Record the defect category the customer chose and their description of what is wrong, in their own words', inputs: model('defect_category', 'defect_description'), saves: ['defect_category', 'defect_description'] },
      {
        name: 'create_claim', does: 'runs', to: 'create_claim', description: 'File the warranty claim. Only call this once the product, the defect category and a description have all been collected.',
        rule: '@variables.defect_description != "" and @variables.defect_category != ""',
        inputs: bound({ assetId: 'claim_asset_id', serialNumber: 'claim_serial', defectCategory: 'defect_category', description: 'defect_description' }),
        saves: ['claim_filed', 'claim_number'],
      },
      escalate(),
      go('to_registration', 'registration', 'Nothing is registered yet, so register the product first'),
    ],
  },
  {
    id: 'claim_status', kind: 'subagent', name: 'claim_status', col: 2, row: 4, conditions: 0,
    about: 'Reports where a claim has got to. It has no conditions, so its prompt is always the same text.',
    tools: [
      { name: 'look_up_claim', does: 'runs', to: 'claim_status_action', description: 'Look up claim progress', inputs: [...model('caseNumber'), ...bound({ contactId: 'ContactId', messagingEndUserId: 'EndUserId' })], saves: ['claim_number'] },
      go('to_pickup', 'pickup_scheduling', 'The claim is approved and the customer wants to book collection'),
      escalate(),
    ],
  },
  {
    id: 'pickup_scheduling', kind: 'subagent', name: 'pickup_scheduling', col: 2, row: 5, conditions: 0,
    about: 'Books a collection for an approved claim.',
    review: [['pickup', 'Booking isn’t gated on approval'], ['choices', 'Fixed choices are typed as free text']],
    tools: [
      { name: 'book_pickup', does: 'runs', to: 'schedule_pickup', description: 'Book the collection window the customer chose', inputs: model('caseNumber', 'pickupSlot') },
      go('check_first', 'claim_status', 'Check the claim stage before booking'),
      escalate(),
    ],
  },
  {
    id: 'escalation', kind: 'subagent', name: 'escalation', col: 2, row: 6, conditions: 0,
    about: 'For customers who ask for a person. Four other subagents can also hand over directly, without coming through here.',
    review: [['hours', 'Escalation has no out-of-hours path in the script']],
    tools: [escalate('escalate_to_human', 'Transfer the conversation to a human support agent')],
  },
  { id: 'off_topic', kind: 'subagent', name: 'off_topic', col: 2, row: 7, conditions: 0, about: 'Politely turns away questions about pricing, sales or anything else. It has no tools, so it can only write a reply.', tools: [] },
  { id: 'ambiguous_question', kind: 'subagent', name: 'ambiguous_question', col: 2, row: 8, conditions: 0, about: 'Asks one short question when a message is too vague to route. It has no tools. The customer’s answer goes to the router as a new message.', tools: [] },

  { id: 'check_serial', kind: 'apex', name: 'CheckSerialRegistrationAction', col: 3, row: 0, about: 'Finds a pump by its serial number and says whether it is already registered. It changes nothing.' },
  { id: 'register_warranty', kind: 'apex', name: 'RegisterWarrantyAction', col: 3, row: 1, about: 'Compares the name and email with the contact on the order, then marks the pump as registered.' },
  { id: 'get_customer_assets', kind: 'apex', name: 'GetCustomerAssetsAction', col: 3, row: 2, about: 'Lists the customer’s registered products and says which are still covered.' },
  { id: 'create_claim', kind: 'apex', name: 'CreateWarrantyClaimAction', col: 3, row: 3, about: 'Creates the claim as a case. It refuses if the warranty has ended or the description is too short, whatever the model asks for.' },
  { id: 'claim_status_action', kind: 'apex', name: 'GetClaimStatusAction', col: 3, row: 4, about: 'Reads the customer’s claims. It only returns claims that belong to the customer in this conversation.' },
  { id: 'schedule_pickup', kind: 'apex', name: 'SchedulePickupAction', col: 3, row: 5, about: 'Saves the collection time on an approved claim. It refuses if the claim isn’t approved or the time is in the past.' },
  { id: 'omni', kind: 'flow', name: 'WarrantyDesk_Messaging_Routing', col: 3, row: 6.2, about: 'The Omni-Channel flow that decides which person or queue takes the conversation. The script names it in the connection messaging block.', topic: ['ascript-utils', 'Utils: escalate'] },

  { id: 'asset', kind: 'record', name: 'Asset', col: 4, row: 1, about: 'One pump: its serial number, status, warranty end date and owner.' },
  { id: 'contact', kind: 'record', name: 'Contact', col: 4, row: 2.1, about: 'The customer who placed the order.' },
  { id: 'enduser', kind: 'record', name: 'MessagingEndUser', col: 4, row: 3.2, about: 'The person on the other end of the messaging channel. It can point to a Contact.' },
  { id: 'case', kind: 'record', name: 'Case', col: 4, row: 4.3, about: 'One warranty claim: its category, stage and collection time.' },
  { id: 'person', kind: 'person', name: 'Support team', col: 4, row: 6.2, about: 'The people who take over.' },
];

/** What each Apex class does to each kind of record. */
export const RECORDS: Record<string, Record<string, 'reads' | 'reads and changes' | 'creates'>> = {
  check_serial: { asset: 'reads' },
  register_warranty: { asset: 'reads and changes', contact: 'reads' },
  get_customer_assets: { asset: 'reads', contact: 'reads', enduser: 'reads' },
  create_claim: { asset: 'reads', case: 'creates' },
  claim_status_action: { enduser: 'reads', case: 'reads' },
  schedule_pickup: { case: 'reads and changes' },
};

export const COLUMNS = ['Channel', 'Agent router', 'Subagents', 'Apex and flow', 'Records and people'];

export const byId = new Map(NODES.map((n) => [n.id, n]));
