import { Background, Controls, type Edge, Handle, MarkerType, type Node, type NodeProps, Position, ReactFlow } from '@xyflow/react';
import '@xyflow/react/dist/base.css';
import { useMemo } from 'react';
import { COLUMNS, type MapNode, NODES, byId } from './data.ts';
import { LINKS, linkBetween } from './graph.ts';
import { type Lit, type Run, nodeHref } from './route.ts';

const X = [0, 150, 326, 534, 804];
const WIDTH = [112, 138, 164, 228, 152];
const ROW = 65;

type Card = Node<{ node: MapNode; on: boolean; faded: boolean }, 'card'>;
type Heading = Node<{ title: string }, 'heading'>;

function CardNode({ data: { node, on, faded } }: NodeProps<Card>) {
  return (
    <>
      <Handle id="l" type="target" position={Position.Left} /><Handle id="t" type="target" position={Position.Top} />
      <a className={`map-node ${node.kind}${on ? ' on' : ''}${faded ? ' faded' : ''}`} href={nodeHref(node.id)} draggable={false} aria-current={on ? 'true' : undefined}>
        {/* Lets long names break between words */}
        {node.name.split(/(?<=[a-z])(?=[A-Z])|(?<=_)/).map((part, i) => <span key={i}>{i > 0 && <wbr />}{part}</span>)}
      </a>
      <Handle id="r" type="source" position={Position.Right} /><Handle id="b" type="source" position={Position.Bottom} />
    </>
  );
}
const HeadingNode = ({ data }: NodeProps<Heading>) => <h2 className="map-col">{data.title}</h2>;
const nodeTypes = { card: CardNode, heading: HeadingNode };

const fixed = { draggable: false, selectable: false, connectable: false, focusable: false } as const;
const headings: Heading[] = COLUMNS.map((title, col) => ({ id: `col-${col}`, type: 'heading', position: { x: X[col], y: -36 }, width: WIDTH[col], data: { title }, ...fixed }));

/** Links run left to right, except between two subagents in the same column. */
function toEdge(link: (typeof LINKS)[number], lit: Lit | undefined, travelling?: string): Edge {
  const stacked = byId.get(link.from)!.col === byId.get(link.to)!.col;
  const on = lit?.links.has(link.id) ?? false;
  const marker = { type: MarkerType.ArrowClosed, width: 17, height: 17, markerUnits: 'userSpaceOnUse', color: on ? (link.decided === 'model' ? '#0B7F60' : '#2F55D4') : '#BDB8AC' };
  return {
    id: link.id, ariaLabel: `${byId.get(link.from)!.name} to ${byId.get(link.to)!.name}: ${link.labels.join(', ')}`, source: link.from, target: link.to, sourceHandle: stacked ? 'b' : 'r', targetHandle: stacked ? 't' : 'l',
    className: `${link.decided}${on ? ' lit' : lit ? ' faded' : ''}`, animated: link.id === travelling,
    markerEnd: marker, markerStart: link.bothWays ? { ...marker, orient: 'auto-start-reverse' } : undefined, zIndex: on ? 1 : 0, focusable: false, selectable: false,
  };
}

interface Props { selected?: string; lit?: Lit; run?: Run }

export default function Canvas({ selected, lit, run }: Props) {
  const nodes = useMemo<(Card | Heading)[]>(() => [...headings, ...NODES.map((node): Card => ({
    id: node.id, type: 'card', position: { x: X[node.col], y: node.row * ROW }, width: WIDTH[node.col], height: 48,
    // Links inside must stay clickable even though nodes can't be selected or dragged.
    style: { pointerEvents: 'all' }, data: { node, on: node.id === selected, faded: lit !== undefined && !lit.nodes.has(node.id) }, ...fixed,
  }))], [selected, lit]);
  const travelling = run && run.at > 0 ? linkBetween(run.walk[run.at - 1].node, run.walk[run.at].node)?.id : undefined;
  const edges = useMemo(() => LINKS.map((l) => toEdge(l, lit, travelling)), [lit, travelling]);

  return (
    <div className="map-canvas">
      <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} fitView fitViewOptions={{ padding: '3%' }} minZoom={0.4} maxZoom={2}
        nodesDraggable={false} nodesConnectable={false} nodesFocusable={false} edgesFocusable={false} elementsSelectable={false}
        zoomOnScroll={false} zoomOnDoubleClick={false} preventScrolling={false}>
        <Background gap={24} size={1} color="#DAD6CC" />
        <Controls showInteractive={false} fitViewOptions={{ padding: '3%' }} />
      </ReactFlow>
      <ul className="map-key"><li className="model">The model decides</li><li className="fixed">Always happens</li></ul>
    </div>
  );
}
