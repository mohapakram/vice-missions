import { money, scheduleLabel, streakLabel } from '../lib/missions.js';
import { Icon } from './Icon.jsx';
import { Badge } from './MapCanvas.jsx';

export function MissionCard({ mission, onTick, onClose }) {
  const facts = [
    scheduleLabel(mission),
    mission.repeat === 'weekly' && `${mission.weekCount} / ${mission.perWeek} this week`,
    mission.target && `${mission.count} / ${mission.target} to finish`,
    mission.reward > 0 && money(mission.reward),
  ].filter(Boolean);
  const streak = streakLabel(mission);

  return (
    <article className="card" aria-label={mission.title}>
      <header>
        <Badge mission={mission} />
        <h2>{mission.title}</h2>
        <button className="card-close" aria-label="Close mission" onClick={onClose}><Icon name="close" /></button>
      </header>
      {streak && <p className="streak">{streak}</p>}
      {mission.brief && <p>{mission.brief}</p>}
      {mission.objectives.length > 0 && (
        <ul>
          {mission.objectives.map((objective) => (
            <li key={objective.id}>
              <label>
                <input type="checkbox" checked={objective.done} disabled={mission.finished || !onTick} onChange={() => onTick(objective)} />
                <span>{objective.text}</span>
              </label>
            </li>
          ))}
        </ul>
      )}
      <p className="facts">{facts.map((fact) => <span key={fact}>{fact}</span>)}</p>
    </article>
  );
}
