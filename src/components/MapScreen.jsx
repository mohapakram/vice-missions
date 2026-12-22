import { useState } from 'react';
import { dayLabel, timeOfDay } from '../lib/dates.js';
import { CATEGORIES, indexGroups, INDEX_TABS, money, nextObjective, tabLabel, TODAY } from '../lib/missions.js';
import { useKeys } from '../lib/useKeys.js';
import { useMedia } from '../lib/useMedia.js';
import { Icon } from './Icon.jsx';
import { Badge, MapCanvas } from './MapCanvas.jsx';
import { MissionCard } from './MissionCard.jsx';
import { Prompts } from './Prompts.jsx';
import { useNow } from './TopNav.jsx';

export const newMission = (category = 'story') => ({
  title: '', brief: '', category, optional: false, chapter: 1, badge: '',
  repeat: 'daily', perWeek: 3, target: null, reward: 100, objectives: [],
});

function MissionRow({ mission, selected, active, onSelect }) {
  let note = null;
  if (mission.doneNow) note = <Icon name="check" />;
  else if (mission.repeat === 'weekly') note = `${mission.weekCount} / ${mission.perWeek}`;
  else if (mission.streak > 0) note = `Day ${mission.streak + 1}`;
  return (
    <li>
      <button className="row" aria-current={selected || undefined} onClick={() => onSelect(mission)}>
        <Badge mission={mission} />
        <span className="row-title">{mission.title}</span>
        {active && <span className="tracked" title="Destination set" />}
        {mission.isNew && <span className="new" title="New" />}
        <span className="row-note">{note}</span>
      </button>
    </li>
  );
}

function EmptyTab({ tab, firstRun, actions }) {
  const category = tab === TODAY ? 'story' : tab;
  return (
    <div className="empty">
      <p>{tab === TODAY && !firstRun ? 'Nothing left for today. Go explore.' : `No open missions${CATEGORIES[tab] ? `. ${CATEGORIES[tab].hint} goes here.` : ' yet.'}`}</p>
      {actions && <button className="solid" onClick={() => actions.edit(newMission(category))}>New mission</button>}
      {actions && firstRun && category === 'story' && (
        <button className="outline" onClick={actions.loadStarterPack}>Load yoga starter missions</button>
      )}
    </div>
  );
}

export function MapScreen({ state, actions, keysEnabled }) {
  const { missions, activeId, cash, readOnly } = state;
  const now = useNow();
  const phone = useMedia('(max-width: 760px)');
  const [tab, setTab] = useState('story');
  const [selectedId, setSelectedId] = useState(null);
  const [cardOpen, setCardOpen] = useState(false); // phones only: the card is a sheet over the list

  const groups = indexGroups(tab, missions);
  const visible = groups.flatMap((group) => group.missions);
  const selected = visible.find((m) => m.id === selectedId) ?? visible[0] ?? null;
  // A destination that is done for now stays set, but drops off the map until it is due again.
  const active = missions.find((m) => m.id === activeId && !m.doneNow) ?? null;

  const select = (mission) => {
    setSelectedId(mission.id);
    setCardOpen(true);
    if (!readOnly) actions.select(mission);
  };
  const openTab = (next) => { setTab(next); setSelectedId(null); setCardOpen(false); };
  const stepTab = (n) => openTab(INDEX_TABS[(INDEX_TABS.indexOf(tab) + n + INDEX_TABS.length) % INDEX_TABS.length]);
  const stepRow = (n) => {
    if (visible.length) select(visible[(visible.indexOf(selected) + n + visible.length) % visible.length]);
  };

  const canPass = selected && !selected.passedToday && !selected.finished;
  const togglePass = () => {
    if (canPass) actions.complete(selected.id);
    else if (selected?.passedToday) actions.undo(selected.id);
  };
  const toggleActive = () => {
    if (selected && !selected.finished) actions.setActive(selected.id === activeId ? null : selected.id);
  };
  const edit = () => selected && actions.edit(selected);
  const create = () => actions.edit(newMission(tab === TODAY ? 'story' : tab));

  useKeys({
    ArrowUp: () => stepRow(-1),
    ArrowDown: () => stepRow(1),
    ArrowLeft: () => stepTab(-1),
    ArrowRight: () => stepTab(1),
    ...(!readOnly && { c: togglePass, d: toggleActive, x: edit, n: create }),
    Escape: () => setCardOpen(false),
  }, keysEnabled);

  const showCard = selected && (!phone || cardOpen);
  const missionPrompts = selected && [
    { label: canPass || !selected.passedToday ? 'Complete mission' : 'Undo pass', glyph: 'C', onClick: togglePass, disabled: !canPass && !selected.passedToday },
    { label: selected.id === activeId ? 'Remove destination' : 'Set destination', glyph: 'D', onClick: toggleActive, disabled: selected.finished },
    { label: 'Edit', glyph: 'X', onClick: edit },
  ];

  return (
    <main className="mapscreen" data-time={timeOfDay(now.getHours())} data-card={showCard ? 'open' : undefined}>
      <MapCanvas
        missions={missions}
        visible={visible}
        selected={selected}
        active={active}
        anchor={phone ? { x: 0.5, y: 0.55 } : { x: 0.52, y: 0.4 }}
        scale={phone ? 0.8 : 1.25}
        onSelect={select}
      />

      <section className="index" aria-label="Index">
        <h1>{tabLabel(tab)}</h1>
        <div className="rail" role="group" aria-label="Categories">
          {INDEX_TABS.map((name) => (
            <button key={name} aria-label={tabLabel(name)} title={tabLabel(name)} aria-pressed={name === tab} onClick={() => openTab(name)}>
              <Icon name={name} />
              {missions.some((m) => m.isNew && m.category === name) && <span className="new" />}
            </button>
          ))}
        </div>
        <div className="list">
          {groups.map((group) => (
            <section key={group.title ?? 'main'}>
              {group.title && <h2>{group.title}</h2>}
              <ul>
                {group.missions.map((mission) => (
                  <MissionRow key={mission.id} mission={mission} selected={mission === selected} active={mission.id === activeId} onSelect={select} />
                ))}
              </ul>
            </section>
          ))}
          {visible.length === 0 && <EmptyTab tab={tab} firstRun={missions.length === 0} actions={readOnly ? null : actions} />}
        </div>
      </section>

      <p className="cash">{money(cash)}</p>
      <p className="street-name">{dayLabel()}</p>
      {active && (
        <p className="subtitle"><b>{active.title}</b>{nextObjective(active) && `: ${nextObjective(active)}`}</p>
      )}

      {showCard && <MissionCard key={selected.id} mission={selected} onTick={readOnly ? null : actions.tick} onClose={() => setCardOpen(false)} />}
      <Prompts items={readOnly
        ? [{ label: 'Sign in to edit', glyph: '→', onClick: actions.signIn }]
        : [...(showCard ? missionPrompts : []), { label: 'New mission', glyph: 'N', onClick: create }]} />
    </main>
  );
}
