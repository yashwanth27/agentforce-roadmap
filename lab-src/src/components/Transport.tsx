import { SPEEDS, type Player } from '../engine/usePlayer.ts';

export function Transport({ player, total }: { player: Player; total: number }) {
  return (
    <div className="transport" role="group" aria-label="Playback">
      <button type="button" className="btn" onClick={player.back} disabled={player.atStart}>Back</button>
      <button type="button" className="btn primary" onClick={player.next} disabled={player.atEnd}>Next step</button>
      <button type="button" className="btn" onClick={player.toggle} aria-pressed={player.playing}>{player.playing ? 'Pause' : 'Play'}</button>
      <button type="button" className="btn" onClick={player.replayMessage} title="Play this message from its first step">Replay</button>
      <label className="scrub">
        <span>Step {player.step + 1} of {total}</span>
        <input type="range" min={1} max={total} value={player.step + 1} aria-label="Step"
          onChange={(e) => player.goTo(player.chapter, Number(e.target.value) - 1)} />
      </label>
      <fieldset className="speed">
        <legend>Speed</legend>
        {SPEEDS.map((s) => (
          <label key={s}><input type="radio" name="speed" checked={player.speed === s} onChange={() => player.setSpeed(s)} /><span>{s}×</span></label>
        ))}
      </fieldset>
    </div>
  );
}
