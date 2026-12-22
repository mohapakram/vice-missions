import { useCallback, useEffect, useState } from 'react';
import { api, SignedOut } from './lib/api.js';
import { useKeys } from './lib/useKeys.js';
import { BriefScreen } from './components/BriefScreen.jsx';
import { LoginScreen, NameScreen } from './components/LoginScreen.jsx';
import { MapScreen } from './components/MapScreen.jsx';
import { MissionEditor } from './components/MissionEditor.jsx';
import { MissionPassed } from './components/MissionPassed.jsx';
import { ProgressScreen } from './components/ProgressScreen.jsx';
import { TopNav } from './components/TopNav.jsx';

const SCREENS = ['map', 'brief', 'progress'];

export function App() {
  const [state, setState] = useState(null);
  const [signedOut, setSignedOut] = useState(false);
  const [screen, setScreen] = useState('map');
  const [editing, setEditing] = useState(null); // mission draft, or null
  const [passed, setPassed] = useState(null); // mission just passed, or null
  const [error, setError] = useState(null);

  /** Shows the login screen and drops everything of the user who was signed in. */
  const leave = useCallback(() => {
    setSignedOut(true);
    setState(null);
    setScreen('map');
    setEditing(null);
    setPassed(null);
    setError(null);
  }, []);

  /** Runs an API call and shows its new state. Resolves to that state, or null on failure. */
  const run = useCallback(async (call) => {
    try {
      const next = await call;
      setState(next);
      setError(null);
      return next;
    } catch (err) {
      if (err instanceof SignedOut) leave();
      else setError(err.message);
      return null;
    }
  }, [leave]);

  const refresh = useCallback(() => run(api.getState()), [run]);

  useEffect(() => {
    refresh();
    // Reopening the app may mean a new day, or changes made on another device.
    const onVisible = () => document.visibilityState === 'visible' && refresh();
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [refresh]);

  const step = (offset) => setScreen(
    SCREENS[(SCREENS.indexOf(screen) + offset + SCREENS.length) % SCREENS.length],
  );
  const overlayOpen = Boolean(editing || passed);
  useKeys({ q: () => step(-1), e: () => step(1) }, Boolean(state) && !overlayOpen && !signedOut);

  if (signedOut) {
    return <LoginScreen onSignedIn={() => { setSignedOut(false); refresh(); }} />;
  }
  if (!state) {
    return (
      <main className="loading">
        {error ? <><p>{error}</p><button className="solid" onClick={refresh}>Try again</button></> : <p>Loading</p>}
      </main>
    );
  }

  if (!state.user.name) return <NameScreen onSaved={setState} />;

  const actions = {
    edit: setEditing,
    select: (mission) => mission.isNew && run(api.markSeen(mission.id)),
    tick: (objective) => run(api.setObjective(objective.id, !objective.done)),
    setActive: (id) => run(api.setActive(id)),
    undo: (id) => run(api.undoMission(id)),
    loadStarterPack: (name) => run(api.loadStarterPack(name)),
    complete: async (id) => {
      const next = await run(api.completeMission(id));
      if (next) setPassed(next.missions.find((m) => m.id === id));
    },
    signOut: () => api.logout().then(leave, (err) => setError(err.message)),
  };

  return (
    <div className="app">
      <TopNav screens={SCREENS} current={screen} onSelect={setScreen} onStep={step} />
      {screen === 'map' && <MapScreen state={state} actions={actions} keysEnabled={!overlayOpen} />}
      {screen === 'brief' && <BriefScreen state={state} />}
      {screen === 'progress' && <ProgressScreen state={state} actions={actions} keysEnabled={!overlayOpen} />}
      {editing && (
        <MissionEditor
          draft={editing}
          onClose={() => setEditing(null)}
          onSave={api.saveMission}
          onDelete={api.deleteMission}
          onSaved={(next) => { setState(next); setEditing(null); }}
        />
      )}
      {passed && <MissionPassed mission={passed} onClose={() => setPassed(null)} />}
      {error && (
        <p className="toast" role="alert">{error}<button onClick={() => setError(null)}>Dismiss</button></p>
      )}
    </div>
  );
}
