import { useState } from 'react';
import { api } from '../lib/api.js';
import { Scene } from './Art.jsx';

export function LoginScreen({ onSignedIn, onCancel }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);

  async function signIn(event) {
    event.preventDefault();
    try {
      await api.login(password);
      onSignedIn();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="login">
      <Scene category="story" seed={0} />
      <form onSubmit={signIn}>
        <h1>Vice Missions</h1>
        <input type="text" name="username" autoComplete="username" defaultValue="player" hidden readOnly />
        <label className="field">Password
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required autoFocus />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="solid">Sign in</button>
        {onCancel && <button type="button" className="outline" onClick={onCancel}>Back to map</button>}
      </form>
    </main>
  );
}
