import { scenarios } from '../scenarios/index.ts';
import type { MapNode, Tool } from './data.ts';
import { byId, linksOf, onMap } from './graph.ts';
import { type Run, nodeHref, runHref } from './route.ts';

const SITE = '../agentforce-roadmap.html';
const KIND: Record<MapNode['kind'], string> = {
  channel: 'Channel', router: 'Agent router', subagent: 'Subagent', apex: 'Apex class', flow: 'Omni-Channel flow', record: 'Salesforce record', person: 'People',
};
const Go = ({ id }: { id: string }) => <a href={nodeHref(id)}>{byId.get(id)!.name}</a>;

export function StartPanel() {
  return (
    <>
      <h2>Follow a message</h2>
      <p>Pick a message to see which parts of the agent it reaches. The rest of the map fades.</p>
      <ul className="map-runs">
        {scenarios.filter(onMap).map((scenario) => (
          <li key={scenario.id}><b>{scenario.title}</b>
            {scenario.chapters.map((c, chapter) => <a key={c.id} href={runHref({ scenario, chapter })}>{c.message}</a>)}
          </li>
        ))}
      </ul>
      <p>“Two messages at once” isn’t here, because the second message is turned away before it reaches the agent.</p>
    </>
  );
}

function ToolRow({ tool }: { tool: Tool }) {
  const model = tool.inputs?.filter((i) => i.from === 'model') ?? [];
  const bound = tool.inputs?.filter((i) => i.from !== 'model') ?? [];
  return (
    <li>
      <p className="tool-name"><code>{tool.name}</code> {tool.does}{tool.to ? <> <Go id={tool.to} /></> : ' variables'}</p>
      <p className="tool-text">“{tool.description}”</p>
      {tool.rule && <p className="rule">Hidden unless <code>{tool.rule}</code></p>}
      {(model.length > 0 || bound.length > 0 || tool.saves) && (
        <details><summary>Inputs and results</summary>
          <dl>
            {model.length > 0 && <><dt>The model fills in</dt><dd>{model.map((i) => <code key={i.name}>{i.name}</code>)}</dd></>}
            {bound.length > 0 && <><dt>Filled from variables</dt><dd>{bound.map((i) => <code key={i.name}>{i.name} = @variables.{i.from}</code>)}</dd></>}
            {tool.saves && <><dt>Saves to</dt><dd>{tool.saves.map((v) => <code key={v}>@variables.{v}</code>)}</dd></>}
          </dl>
        </details>
      )}
    </li>
  );
}

const count = (n: number) => (n === 0 ? 'No conditions. Its prompt is always the same text.' : `${n} if conditions decide which lines reach the model.`);

export function NodePanel({ node }: { node: MapNode }) {
  const links = linksOf(node.id);
  const incoming = links.filter((l) => l.to === node.id || l.bothWays);
  const records = node.kind === 'apex' || node.kind === 'flow' || node.kind === 'channel' ? links.filter((l) => l.from === node.id) : [];
  const usedBy = incoming.map((l) => (l.to === node.id ? l.from : l.to));
  const isAgent = node.kind === 'router' || node.kind === 'subagent';
  return (
    <>
      <p className="map-kind">{KIND[node.kind]}<a href="#/map">Close</a></p>
      <h2>{node.name}</h2>
      <p>{node.about}</p>
      {isAgent && <p className="map-if">{count(node.conditions ?? 0)}</p>}
      {node.tools && node.tools.length > 0 && <><h3>Tools the model can choose</h3><ul className="map-tools">{node.tools.map((t) => <ToolRow key={t.name} tool={t} />)}</ul></>}
      {records.length > 0 && <><h3>{node.kind === 'apex' ? 'Records it touches' : 'Leads to'}</h3><ul className="map-links">{records.map((l) => <li key={l.id}>{node.kind === 'apex' ? <>{l.labels[0]} <Go id={l.to} /></> : <><Go id={l.to} /> ({l.labels[0]})</>}</li>)}</ul></>}
      {usedBy.length > 0 && <><h3>{node.kind === 'record' ? 'Used by' : 'Reached from'}</h3>
        <ul className="map-links">{incoming.map((l, i) => {
          const from = byId.get(usedBy[i])!;
          const names = from.tools ? from.tools.filter((t) => t.to === node.id).map((t) => t.name) : l.labels;
          return <li key={l.id}><Go id={from.id} /> {from.tools ? names.map((n) => <code key={n}>{n}</code>) : names.join(', ')}</li>;
        })}</ul></>}
      {node.review && <><h3>Could be better</h3><ul className="map-links">{node.review.map(([id, title]) => <li key={id}><a href={`${SITE}#/review/${id}`}>{title}</a></li>)}</ul></>}
      {node.topic && <p><a href={`${SITE}#/t/${node.topic[0]}`}>Learn more: {node.topic[1]}</a></p>}
    </>
  );
}

export function RunPanel({ run }: { run: Run }) {
  const { scenario, chapter, walk, at } = run;
  const stop = walk[at];
  const to = (i: number) => window.location.replace(runHref(run, walk[i].steps[0].index));
  const message = scenario.chapters[chapter];
  const following = scenario.chapters[chapter + 1];
  return (
    <>
      <p className="map-kind">{scenario.title}<a href="#/map">Close</a></p>
      <p className="bubble">{message.message}</p>
      <div className="map-steps">
        <button type="button" className="btn" disabled={at === 0} onClick={() => to(at - 1)}>Back</button>
        <button type="button" className="btn primary" disabled={at === walk.length - 1} onClick={() => to(at + 1)}>Next stop</button>
        <span>Stop {at + 1} of {walk.length}</span>
      </div>
      <h2>{byId.get(stop.node)!.name}</h2>
      <ol className="map-stop" start={stop.steps[0].index + 1}>
        {stop.steps.map(({ step, index }) => (
          <li key={step.id}><b>{step.title}</b><p>{step.output}</p><a href={`#/${scenario.id}/${chapter + 1}/${index + 1}`}>Open step {index + 1}</a></li>
        ))}
      </ol>
      {at === walk.length - 1 && following && <p>Next message: <a href={runHref({ scenario, chapter: chapter + 1 })}>{following.message}</a></p>}
    </>
  );
}
