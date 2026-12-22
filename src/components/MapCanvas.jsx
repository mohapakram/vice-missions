import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { badgeOf } from '../lib/missions.js';
import { blob, ISLANDS, ISLETS, pinPositions, PARKS, PLAYER, ROADS, WORLD } from '../lib/world.js';

const COASTS = [...Object.values(ISLANDS), ...ISLETS].map(blob);
const DISCOVERED = 'M120 180 620 60 1000 110 1260 30 1860 190 1920 720 1640 1230 900 1270 240 1100 60 640Z';
const line = (points) => `M${points.join('L')}`;
const HIGHWAYS = Object.values(ROADS).filter((r) => r.length).map((r) => line([PLAYER, ...r]));

// Street grid, tilted per island and clipped to its shape.
const STREETS = Array.from({ length: 40 }, (_, i) => i * 52 - 1040);
const DISTRICTS = [['story', -24, 980, 570], ['robberies', 12, 1590, 370], ['activities', -14, 1190, 1030]];

// Building footprints: a fixed pseudo-random scatter, so the city looks the same on every visit.
const BUILDINGS = Array.from({ length: 260 }, (_, i) => {
  const noise = (n) => { const s = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return s - Math.floor(s); };
  return { x: Math.floor(noise(1) * 20 - 10) * 52 + 10, y: Math.floor(noise(2) * 14 - 7) * 52 + 10, w: 12 + noise(3) * 22, h: 10 + noise(4) * 20 };
});

function Terrain() {
  return (
    <>
      <defs>
        {DISTRICTS.map(([name]) => (
          <clipPath key={name} id={`clip-${name}`}><path d={blob(ISLANDS[name])} /></clipPath>
        ))}
      </defs>
      <path className="sea" d={DISCOVERED} />
      {COASTS.map((d) => <path key={d} className="shallows wide" d={d} />)}
      {COASTS.map((d) => <path key={d} className="shallows" d={d} />)}
      {COASTS.map((d) => <path key={d} className="land" d={d} />)}
      {PARKS.map((p) => <path key={p[0]} className="park" d={blob(p)} />)}
      {DISTRICTS.map(([name, angle, cx, cy]) => (
        <g key={name} clipPath={`url(#clip-${name})`}>
          <g transform={`translate(${cx} ${cy}) rotate(${angle})`}>
            {STREETS.map((s) => <path key={s} className="street" d={`M-700 ${s}H700M${s} -700V700`} />)}
            {BUILDINGS.map((b, i) => <rect key={i} className="building" x={b.x} y={b.y} width={b.w} height={b.h} />)}
          </g>
        </g>
      ))}
      {HIGHWAYS.map((d) => <path key={d} className="highway edge" d={d} />)}
      {HIGHWAYS.map((d) => <path key={d} className="highway" d={d} />)}
      <path className="border" d={DISCOVERED} />
    </>
  );
}

function pinKind(mission) {
  if (mission.category !== 'story') return mission.category;
  return mission.optional ? 'optional' : 'main';
}

export function Badge({ mission }) {
  return <span className={`badge ${pinKind(mission)}`}>{badgeOf(mission)}</span>;
}

/** The map, centred on the selected mission. `anchor` is where that mission sits, as fractions of the view. */
export function MapCanvas({ missions, visible, selected, active, anchor, scale, onSelect }) {
  const view = useRef(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => setSize(entry.contentRect));
    observer.observe(view.current);
    return () => observer.disconnect();
  }, []);

  const positions = useMemo(() => pinPositions(missions), [missions]);
  const [x, y] = (selected && positions.get(selected.id)) ?? PLAYER;
  const offset = [size.width * anchor.x - x * scale, size.height * anchor.y - y * scale];
  const at = ([px, py]) => ({ left: px * scale, top: py * scale });

  return (
    <div className="map" ref={view}>
      <div className="world" style={{ transform: `translate(${offset[0]}px, ${offset[1]}px)` }}>
        <svg viewBox={`0 0 ${WORLD.width} ${WORLD.height}`} width={WORLD.width * scale} height={WORLD.height * scale} aria-hidden="true">
          <Terrain />
          {active && <path className="route" d={line([PLAYER, ...ROADS[active.category], positions.get(active.id)])} />}
        </svg>
        <span className="player" style={at(PLAYER)} />
        {visible.map((mission) => (
          <button
            key={mission.id}
            className={`pin ${mission === selected ? 'selected' : ''} ${mission.doneNow ? 'resting' : ''}`}
            style={at(positions.get(mission.id))}
            aria-label={`Show ${mission.title}`}
            onClick={() => onSelect(mission)}
          >
            <Badge mission={mission} />
          </button>
        ))}
      </div>
    </div>
  );
}
