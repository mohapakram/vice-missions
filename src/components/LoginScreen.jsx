import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { Scene } from './Art.jsx';

const RESEND_SECONDS = 60; // the server refuses anything sooner

/** The card over the sunset. `onSubmit` may throw; its message is shown in the form. */
function LoginCard({ title, action, onSubmit, children, footer }) {
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function run(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onSubmit();
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  return (
    <main className="login">
      <Scene category="story" seed={0} />
      <form onSubmit={run}>
        <h1>{title}</h1>
        {children}
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="solid" disabled={busy}>{action}</button>
        {footer?.({ busy, setError })}
      </form>
    </main>
  );
}

function PhoneStep({ phone, setPhone, onSent }) {
  return (
    <LoginCard
      title="Vice Missions"
      action="Send code on WhatsApp"
      onSubmit={async () => onSent((await api.requestCode(phone)).phone)}
    >
      <p>Sign in or sign up with your phone number.</p>
      <label className="field">Phone number, with country code
        <input type="tel" autoComplete="tel" placeholder="+49 170 1234567" value={phone} onChange={(e) => setPhone(e.target.value)} required autoFocus />
      </label>
    </LoginCard>
  );
}

function CodeStep({ phone, onSignedIn, onBack }) {
  const [code, setCode] = useState('');
  const [wait, setWait] = useState(RESEND_SECONDS);
  useEffect(() => {
    if (wait === 0) return undefined;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  return (
    <LoginCard
      title="Enter your code"
      action="Sign in"
      onSubmit={async () => { await api.verifyCode(phone, code); onSignedIn(); }}
      footer={({ busy, setError }) => (
        <p className="links">
          <button type="button" onClick={onBack}>Change number</button>
          <button
            type="button"
            disabled={busy || wait > 0}
            onClick={() => {
              setWait(RESEND_SECONDS);
              setCode('');
              setError(null);
              api.requestCode(phone).catch((err) => setError(err.message));
            }}
          >
            {wait > 0 ? `New code in ${wait}s` : 'Send a new code'}
          </button>
        </p>
      )}
    >
      <p>We sent 6 digits to {phone} on WhatsApp. They work for 5 minutes.</p>
      <label className="field">Code
        <input className="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} value={code} onChange={(e) => setCode(e.target.value)} required autoFocus />
      </label>
    </LoginCard>
  );
}

export function LoginScreen({ onSignedIn }) {
  const [phone, setPhone] = useState('');
  const [sentTo, setSentTo] = useState(null);
  return sentTo
    ? <CodeStep phone={sentTo} onSignedIn={onSignedIn} onBack={() => setSentTo(null)} />
    : <PhoneStep phone={phone} setPhone={setPhone} onSent={setSentTo} />;
}

/** Shown once, to people who just signed up. */
export function NameScreen({ onSaved }) {
  const [name, setName] = useState('');
  return (
    <LoginCard title="New in town" action="Start" onSubmit={async () => onSaved(await api.saveName(name))}>
      <label className="field">What should we call you?
        <input autoComplete="given-name" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
      </label>
    </LoginCard>
  );
}
