import { missionStatus, periodKey } from './progress.js';
import { BadRequest } from './validate.js';

export class NotFound extends Error {}

/** All reads and writes. Every route returns getState(), so the UI never merges updates. */
export function createStore(db) {
  const sql = {
    missions: db.prepare('SELECT * FROM missions ORDER BY optional, chapter, id'),
    mission: db.prepare('SELECT * FROM missions WHERE id = ?'),
    objectives: db.prepare('SELECT * FROM objectives ORDER BY mission_id, position'),
    objective: db.prepare('SELECT * FROM objectives WHERE id = ?'),
    objectivesOf: db.prepare('SELECT id FROM objectives WHERE mission_id = ?'),
    checks: db.prepare("SELECT objective_id, period FROM objective_checks WHERE period IN ('once', ?)"),
    completions: db.prepare('SELECT * FROM completions ORDER BY completed_at DESC, id DESC'),
    insertMission: db.prepare(`
      INSERT INTO missions (title, brief, category, optional, chapter, badge, repeat, per_week, target, reward, created_at)
      VALUES (@title, @brief, @category, @optional, @chapter, @badge, @repeat, @perWeek, @target, @reward, @createdAt)`),
    updateMission: db.prepare(`
      UPDATE missions SET title = @title, brief = @brief, category = @category, optional = @optional,
        chapter = @chapter, badge = @badge, repeat = @repeat, per_week = @perWeek, target = @target, reward = @reward
      WHERE id = @id`),
    deleteMission: db.prepare('DELETE FROM missions WHERE id = ?'),
    markSeen: db.prepare('UPDATE missions SET seen = 1 WHERE id = ?'),
    insertObjective: db.prepare('INSERT INTO objectives (mission_id, text, position) VALUES (?, ?, ?)'),
    updateObjective: db.prepare('UPDATE objectives SET text = ?, position = ? WHERE id = ?'),
    deleteObjective: db.prepare('DELETE FROM objectives WHERE id = ?'),
    check: db.prepare('INSERT OR IGNORE INTO objective_checks VALUES (?, ?)'),
    uncheck: db.prepare('DELETE FROM objective_checks WHERE objective_id = ? AND period = ?'),
    complete: db.prepare(`
      INSERT OR IGNORE INTO completions (mission_id, date, reward, completed_at) VALUES (?, ?, ?, ?)`),
    uncompleteOn: db.prepare('DELETE FROM completions WHERE mission_id = ? AND date = ?'),
    uncompleteAll: db.prepare('DELETE FROM completions WHERE mission_id = ?'),
    getSetting: db.prepare('SELECT value FROM settings WHERE key = ?'),
    setSetting: db.prepare('INSERT INTO settings VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value'),
  };

  const now = () => new Date().toISOString();

  function requireMission(id) {
    const mission = sql.mission.get(id);
    if (!mission) throw new NotFound('That mission no longer exists');
    return mission;
  }

  function insertMission(mission) {
    const { lastInsertRowid } = sql.insertMission.run({
      ...mission, optional: Number(mission.optional), createdAt: now(),
    });
    mission.objectives.forEach((o, i) => sql.insertObjective.run(lastInsertRowid, o.text, i));
    return Number(lastInsertRowid);
  }

  function getState(today) {
    const checks = new Set(sql.checks.all(today).map((c) => `${c.objective_id}|${c.period}`));
    const completions = sql.completions.all();
    const datesByMission = Map.groupBy(completions, (c) => c.mission_id);
    const objectivesByMission = Map.groupBy(sql.objectives.all(), (o) => o.mission_id);

    const missions = sql.missions.all().map((row) => {
      const mission = {
        id: row.id,
        title: row.title,
        brief: row.brief,
        category: row.category,
        optional: row.optional === 1,
        chapter: row.chapter,
        badge: row.badge,
        repeat: row.repeat,
        perWeek: row.per_week,
        target: row.target,
        reward: row.reward,
        isNew: row.seen === 0,
      };
      const dates = (datesByMission.get(row.id) ?? []).map((c) => c.date);
      const period = periodKey(mission, today);
      return {
        ...mission,
        objectives: (objectivesByMission.get(row.id) ?? []).map((o) => ({
          id: o.id, text: o.text, done: checks.has(`${o.id}|${period}`),
        })),
        ...missionStatus(mission, dates, today),
        passedToday: dates.includes(today),
      };
    });

    const active = Number(sql.getSetting.get('active_mission')?.value) || null;
    return {
      today,
      missions,
      activeId: missions.some((m) => m.id === active && !m.finished) ? active : null,
      cash: completions.reduce((sum, c) => sum + c.reward, 0),
      completions: completions.map((c) => ({
        id: c.id, missionId: c.mission_id, date: c.date, reward: c.reward, completedAt: c.completed_at,
      })),
    };
  }

  return {
    getState,

    createMission: db.transaction(insertMission),
    createMissions: db.transaction((missions) => missions.forEach(insertMission)),

    updateMission: db.transaction((id, mission) => {
      requireMission(id);
      sql.updateMission.run({ ...mission, id, optional: Number(mission.optional) });
      // Keep the ids of surviving objectives so today's ticks survive an edit.
      const existing = new Set(sql.objectivesOf.all(id).map((o) => o.id));
      mission.objectives.forEach((objective, position) => {
        if (existing.delete(objective.id)) sql.updateObjective.run(objective.text, position, objective.id);
        else sql.insertObjective.run(id, objective.text, position);
      });
      existing.forEach((objectiveId) => sql.deleteObjective.run(objectiveId));
    }),

    deleteMission(id) {
      requireMission(id);
      sql.deleteMission.run(id);
    },

    markSeen(id) {
      requireMission(id);
      sql.markSeen.run(id);
    },

    setObjective(id, done, today) {
      const objective = sql.objective.get(id);
      if (!objective) throw new NotFound('That objective no longer exists');
      const period = periodKey(requireMission(objective.mission_id), today);
      (done ? sql.check : sql.uncheck).run(id, period);
    },

    /** Passing a mission also ticks every objective in it. */
    completeMission: db.transaction((id, today) => {
      const mission = requireMission(id);
      const { finished } = getState(today).missions.find((m) => m.id === id);
      if (finished) throw new BadRequest('That mission is already finished');
      sql.complete.run(id, today, mission.reward, now());
      const period = periodKey(mission, today);
      sql.objectivesOf.all(id).forEach((o) => sql.check.run(o.id, period));
    }),

    undoMission(id, today) {
      const mission = requireMission(id);
      if (mission.repeat === 'once') sql.uncompleteAll.run(id);
      else sql.uncompleteOn.run(id, today);
    },

    setActive(id) {
      if (id !== null) requireMission(id);
      sql.setSetting.run('active_mission', id === null ? '' : String(id));
    },
  };
}
