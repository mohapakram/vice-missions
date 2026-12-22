import { useEffect, useRef } from 'react';
import { money, streakLabel } from '../lib/missions.js';

export function MissionPassed({ mission, onClose }) {
  const dialog = useRef(null);
  useEffect(() => {
    dialog.current.showModal();
    const timer = setTimeout(() => dialog.current?.close(), 3500);
    return () => clearTimeout(timer);
  }, []);
  const streak = streakLabel(mission);
  return (
    <dialog className="passed" ref={dialog} onClose={onClose} aria-labelledby="passed-title">
      <button autoFocus aria-label="Continue" onClick={() => dialog.current.close()}>
        <span id="passed-title">{mission.finished ? 'Mission finished' : 'Mission passed'}</span>
        <strong>{mission.title}</strong>
        {mission.reward > 0 && <em>+{money(mission.reward)}</em>}
        {streak && <small>{streak}</small>}
      </button>
    </dialog>
  );
}
