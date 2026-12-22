// The fictional map. Coordinates are world units; MapCanvas multiplies them by its scale.
export const WORLD = { width: 2000, height: 1300 };
export const PLAYER = [980, 610];

/** Smooth closed path through points (Catmull-Rom converted to Beziers). */
export function blob(points) {
  const at = (i) => points[(i + points.length) % points.length];
  const curves = points.map((p1, i) => {
    const [p0, p2, p3] = [at(i - 1), at(i + 1), at(i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    return `C${c1} ${c2} ${p2}`;
  });
  return `M${points[0]}${curves.join('')}Z`;
}

export const ISLANDS = {
  story: [[700, 470], [790, 350], [950, 340], [1040, 300], [1180, 370], [1290, 460], [1270, 600], [1210, 730], [1070, 780], [930, 830], [780, 750], [720, 640], [660, 560]],
  robberies: [[1400, 340], [1470, 230], [1610, 190], [1750, 260], [1790, 390], [1700, 510], [1560, 540], [1430, 460]],
  activities: [[820, 1090], [950, 990], [1140, 930], [1330, 890], [1500, 920], [1570, 990], [1440, 1070], [1230, 1110], [1010, 1170], [870, 1160]],
  exploration: [[190, 530], [290, 390], [430, 370], [550, 450], [540, 600], [570, 700], [470, 800], [350, 850], [230, 780], [170, 660]],
};

export const ISLETS = [
  [[640, 960], [710, 930], [740, 980], [690, 1020], [630, 1010]],
  [[1420, 700], [1500, 660], [1560, 720], [1520, 790], [1440, 780]],
  [[600, 250], [660, 220], [700, 260], [660, 310], [600, 300]],
  [[1660, 1080], [1720, 1060], [1740, 1110], [1690, 1140]],
];

export const PARKS = [
  [[760, 640], [860, 620], [900, 700], [860, 780], [780, 740]],
  [[1090, 390], [1190, 410], [1230, 480], [1150, 510], [1080, 460]],
  [[1600, 230], [1700, 260], [1720, 330], [1630, 330]],
  [[1320, 920], [1450, 920], [1490, 980], [1390, 1020], [1310, 990]],
  [[230, 560], [320, 430], [450, 420], [500, 520], [480, 680], [400, 780], [290, 770], [220, 680]],
];

/** Highways from the safehouse to each island. Routes to a mission follow them. */
export const ROADS = {
  story: [],
  robberies: [[1120, 540], [1260, 470], [1430, 390], [1560, 370]],
  activities: [[1060, 700], [1110, 820], [1130, 960], [1220, 1010]],
  exploration: [[820, 560], [680, 540], [530, 570], [400, 600]],
};

const PINS = {
  story: [[870, 480], [1090, 600], [990, 420], [840, 620], [1180, 500], [1000, 730], [1160, 670], [760, 520], [920, 700], [1100, 400]],
  robberies: [[1530, 300], [1650, 420], [1700, 310], [1500, 420], [1600, 480], [1610, 250]],
  activities: [[1130, 1020], [1380, 960], [960, 1080], [1490, 990], [1260, 980], [1050, 1040]],
  exploration: [[360, 500], [470, 640], [290, 640], [380, 740], [430, 460], [250, 560]],
};

/** Map position per mission id. Missions beyond the prepared spots are nudged off earlier ones. */
export function pinPositions(missions) {
  const used = {};
  return new Map([...missions].sort((a, b) => a.id - b.id).map((mission) => {
    const spots = PINS[mission.category];
    const n = used[mission.category] ?? 0;
    used[mission.category] = n + 1;
    const [x, y] = spots[n % spots.length];
    const lap = Math.floor(n / spots.length);
    return [mission.id, [x + lap * 34, y + (lap % 2 ? 26 : -26) * Math.min(lap, 1)]];
  }));
}
