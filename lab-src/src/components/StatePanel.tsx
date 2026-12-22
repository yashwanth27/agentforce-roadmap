import type { Snapshot } from '../engine/types.ts';

interface Props { title: string; hasPrompt: boolean; snapshot: Snapshot }

export function StatePanel({ title, hasPrompt, snapshot }: Props) {
  const { variables, changed, prompt, tools, picked } = snapshot;
  return (
    <section className="panel state" aria-label="State">
      <h2>{title}</h2>
      <table>
        <tbody>
          {Object.entries(variables).map(([name, value]) => (
            <tr key={name} className={name in changed && changed[name] !== value ? 'changed' : ''}>
              <th scope="row">{name}</th>
              <td>{name in changed && changed[name] !== value && <><s>{changed[name]}</s><span className="sr"> became </span></>}<span>{value}</span></td>
            </tr>
          ))}
        </tbody>
      </table>

      {hasPrompt && <>
      <h2>What the model is told</h2>
      {prompt?.text.length
        ? <div className="prompt"><p className="owner">Prompt from <code>{prompt.owner}</code></p>{prompt.text.map((t) => <p key={t}>{t}</p>)}</div>
        : <p className="empty">{prompt ? 'Empty. The previous prompt was thrown away.' : 'Nothing yet.'}</p>}

      <h2>Tools the model can use</h2>
      {tools.visible.length + tools.hidden.length
        ? <ul className="tools">
            {tools.visible.map((t) => <li key={t} className={t === picked ? 'picked' : ''}>{t}{t === picked && <span className="sr"> (chosen)</span>}</li>)}
            {tools.hidden.map((t) => <li key={t} className="hidden">{t}<small>hidden</small></li>)}
          </ul>
        : <p className="empty">None yet.</p>}
      </>}
    </section>
  );
}
