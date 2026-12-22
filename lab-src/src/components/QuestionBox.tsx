import type { Question } from '../engine/types.ts';

interface Props { ask: Question; chosen: number | undefined; onAnswer: (option: number) => void; onClear: () => void }

export function QuestionBox({ ask, chosen, onAnswer, onClear }: Props) {
  const answered = chosen !== undefined && ask.options[chosen] !== undefined;
  const right = answered && ask.options[chosen].correct;
  return (
    <div className="question" role="group" aria-label="Question">
      <p className="q">{ask.question}</p>
      {!answered
        ? <ul>{ask.options.map((o, i) => <li key={o.text}><button type="button" onClick={() => onAnswer(i)}>{o.text}</button></li>)}</ul>
        : <div className="result" role="status">
            <p className={right ? 'verdict right' : 'verdict'}>{right ? 'That’s right.' : 'Not quite.'}</p>
            <ul>
              {ask.options.map((o, i) => (i === chosen || o.correct) && (
                <li key={o.text} className={o.correct ? 'correct' : 'wrong'}>
                  <b>{o.text}</b>{!right && <small>{o.correct ? 'correct answer' : 'your answer'}</small>}
                  <p>{o.why}</p>
                </li>
              ))}
            </ul>
            <button type="button" className="again" onClick={onClear}>Answer again</button>
          </div>}
    </div>
  );
}
