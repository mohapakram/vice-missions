import { useEffect, useRef, useState } from 'react';
import { CATEGORIES } from '../lib/missions.js';
import { Icon } from './Icon.jsx';

function Choice({ legend, name, value, options, onChange }) {
  return (
    <fieldset className="choice">
      <legend>{legend}</legend>
      <div>
        {options.map(([key, label]) => (
          <label key={String(key)}>
            <input type="radio" name={name} checked={value === key} onChange={() => onChange(key)} />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const toNumber = (value) => (value === '' || value === null ? null : Number(value));

export function MissionEditor({ draft, onClose, onSave, onDelete, onSaved }) {
  const dialog = useRef(null);
  const nextKey = useRef(0);
  const withKey = (objective) => ({ ...objective, key: (nextKey.current += 1) });
  const [form, setForm] = useState(() => ({ ...draft, objectives: draft.objectives.map(withKey) }));
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const heading = useRef(null);
  useEffect(() => {
    dialog.current.showModal();
    // Editing starts on the heading, so phones do not open the keyboard over the form.
    if (draft.id) heading.current.focus();
  }, [draft.id]);

  const set = (field) => (value) => setForm((f) => ({ ...f, [field]: value }));
  const input = (field) => ({ value: form[field] ?? '', onChange: (e) => set(field)(e.target.value) });
  const setObjectives = (change) => setForm((f) => ({ ...f, objectives: change(f.objectives) }));

  async function submit(call) {
    setBusy(true);
    try {
      onSaved(await call());
    } catch (err) {
      setError(err.message || 'You are signed out. Reload the page to sign in.');
      setBusy(false);
    }
  }

  const save = (event) => {
    event.preventDefault();
    submit(() => onSave({
      ...form,
      chapter: toNumber(form.chapter),
      perWeek: toNumber(form.perWeek),
      target: toNumber(form.target),
      reward: toNumber(form.reward) ?? 0,
      objectives: form.objectives.filter((o) => o.text.trim()).map(({ id, text }) => ({ id, text })),
    }));
  };

  return (
    <dialog className="editor purple" ref={dialog} onClose={onClose} aria-labelledby="editor-title">
      <form onSubmit={save}>
        <h1 id="editor-title" className="crumbs" ref={heading} tabIndex={-1}><span>Missions</span> {draft.id ? 'Edit' : 'New'}</h1>

        <div className="editor-columns">
          <div>
            <label className="field">Mission name<input {...input('title')} required maxLength={60} /></label>
            <label className="field">Briefing<textarea {...input('brief')} rows={3} maxLength={400} /></label>
            <fieldset className="objectives">
              <legend>Objectives</legend>
              {form.objectives.map((objective, i) => (
                <div key={objective.key}>
                  <input
                    aria-label={`Objective ${i + 1}`}
                    value={objective.text}
                    maxLength={140}
                    autoFocus={objective.added}
                    onChange={(e) => setObjectives((all) => all.map((o) => (o.key === objective.key ? { ...o, text: e.target.value } : o)))}
                  />
                  <button type="button" aria-label={`Remove objective ${i + 1}`} onClick={() => setObjectives((all) => all.filter((o) => o.key !== objective.key))}>
                    <Icon name="close" />
                  </button>
                </div>
              ))}
              {form.objectives.length < 20 && (
                <button type="button" className="outline" onClick={() => setObjectives((all) => [...all, withKey({ text: '', added: true })])}>Add objective</button>
              )}
            </fieldset>
          </div>

          <div>
            <Choice legend="Category" name="category" value={form.category} onChange={set('category')} options={Object.entries(CATEGORIES).map(([key, { label }]) => [key, label])} />
            <p className="hint">{CATEGORIES[form.category].hint}</p>
            {form.category === 'story' && (
              <div className="field-row">
                <Choice legend="Type" name="optional" value={form.optional} onChange={set('optional')} options={[[false, 'Main'], [true, 'Optional']]} />
                <label className="field small">Chapter<input type="number" min={1} max={20} required {...input('chapter')} /></label>
              </div>
            )}
            <Choice legend="Repeats" name="repeat" value={form.repeat} onChange={set('repeat')} options={[['once', 'One-off'], ['daily', 'Every day'], ['weekly', 'Weekly']]} />
            <div className="field-row">
              {form.repeat === 'weekly' && <label className="field small">Times a week<input type="number" min={1} max={7} required {...input('perWeek')} /></label>}
              {form.repeat !== 'once' && <label className="field small">Finish after<input type="number" min={1} max={1000} placeholder="Never" {...input('target')} /></label>}
              <label className="field small">Reward ($)<input type="number" min={0} max={1000000} {...input('reward')} /></label>
              <label className="field small">Map badge<input maxLength={2} placeholder="Auto" {...input('badge')} /></label>
            </div>
          </div>
        </div>

        {error && <p className="form-error" role="alert">{error}</p>}
        {confirming ? (
          <footer>
            <p>Delete this mission? Its history and cash go with it.</p>
            <button type="button" className="outline" onClick={() => setConfirming(false)}>Keep it</button>
            <button type="button" className="solid" disabled={busy} onClick={() => submit(() => onDelete(draft.id))}>Delete mission</button>
          </footer>
        ) : (
          <footer>
            {draft.id && <button type="button" className="outline start" onClick={() => setConfirming(true)}>Delete</button>}
            <button type="button" className="outline" onClick={() => dialog.current.close()}>Cancel</button>
            <button className="solid" disabled={busy}>Save mission</button>
          </footer>
        )}
      </form>
    </dialog>
  );
}
