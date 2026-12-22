import { missionStatus, periodKey } from './progress.js';
import { BadRequest } from './validate.js';

export class NotFound extends Error {}

/**
 * All reads and writes of missions. Every function takes the signed-in user first, and
 * requireMission() is what stops one user from touching another's data: call it before any
 * write by id. Every route returns getState(), so the UI never merges updates.
 */
export function createStore(db) {
  const sql = {
    missions: db.prepare('SELECT * FROM missions WHERE user_id = ? ORDER BY optional, chapter, id'),
    mission: db.prepare('SELECT * FROM missions WHERE id = ? AND user_id = ?'),
    objectives: db.prepare(`
      SELECT o.* FROM objectives o JOIN missions m ON m.id = o.mission_id
      WHERE m.user_id = ? ORDER BY o.mission_id, o.position`),
    objective: db.prepare('SELECT * FROM objectives WHERE id = ?'),
    objectivesOf: db.prepare('SELECT id FROM objectives WHERE mission_id = ?'),
    checks: db.prepare(`
      SELECT c.* FROM objective_checks c
        JOIN objectives o ON o.id = c.objective_id JOIN missions m ON m.id = o.mission_id
      WHERE m.user_id = ? AND c.period IN ('once', ?)`),
    completions: db.prepare(`
      SELECT c.* FROM completions c JOIN missions m ON m.id = c.mission_id
      WHERE m.user_id = ? ORDER BY c.completed_at DESC, c.id DESC`),
    insertMission: db.prepare(`
      INSERT INTO missions (user_id, title, brief, category, optional, chapter, badge, repeat, per_week, target, reward, created_at)
      VALUES (@userId, @title, @brief, @category, @optional, @chapter, @badge, @repeat, @perWeek, @target, @reward, @createdAt)`),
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
    user: db.prepare('SELECT * FROM users WHERE id = ?'),
    setName: db.prepare('UPDATE users SET name = ? WHERE id = ?'),
    setActive: db.prepare('UPDATE users SET active_mission = ? WHERE id = ?'),
  };

  const now = () => new Date().toISOString();

  function requireMission(userId, id) {
    const mission = sql.mission.get(id, userId);
    if (!mission) throw new NotFound('That mission no longer exists');
    return mission;
  }

  function insertMission(userId, mission) {
    const { lastInsertRowid } = sql.insertMission.run({
      ...mission, userId, optional: Number(mission.optional), createdAt: now(),
    });
    mission.objectives.forEach((o, i) => sql.insertObjective.run(lastInsertRowid, o.text, i));
    return Number(lastInsertRowid);
  }

  function getState(userId, today) {
    const checks = new Set(sql.checks.all(userId, today).map((c) => `${c.objective_id}|${c.period}`));
    const completions = sql.completions.all(userId);
    const datesByMission = Map.groupBy(completions, (c) => c.mission_id);
    const objectivesByMission = Map.groupBy(sql.objectives.all(userId), (o) => o.mission_id);

    const missions = sql.missions.all(userId).map((row) => {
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

    const { name, phone, active_mission: active } = sql.user.get(userId);
    return {
      today,
      user: { name, phone },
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
    createMissions: db.transaction((userId, missions) => {
      missions.forEach((mission) => insertMission(userId, mission));
    }),

    updateMission: db.transaction((userId, id, mission) => {
      requireMission(userId, id);
      sql.updateMission.run({ ...mission, id, optional: Number(mission.optional) });
      // Keep the ids of surviving objectives so today's ticks survive an edit.
      const existing = new Set(sql.objectivesOf.all(id).map((o) => o.id));
      mission.objectives.forEach((objective, position) => {
        if (existing.delete(objective.id)) sql.updateObjective.run(objective.text, position, objective.id);
        else sql.insertObjective.run(id, objective.text, position);
      });
      existing.forEach((objectiveId) => sql.deleteObjective.run(objectiveId));
    }),

    deleteMission(userId, id) {
      requireMission(userId, id);
      sql.deleteMission.run(id);
    },

    markSeen(userId, id) {
      requireMission(userId, id);
      sql.markSeen.run(id);
    },

    setObjective(userId, id, done, today) {
      const objective = sql.objective.get(id);
      if (!objective) throw new NotFound('That objective no longer exists');
      const period = periodKey(requireMission(userId, objective.mission_id), today);
      (done ? sql.check : sql.uncheck).run(id, period);
    },

    /** Passing a mission also ticks every objective in it. */
    completeMission: db.transaction((userId, id, today) => {
      const mission = requireMission(userId, id);
      const { finished } = getState(userId, today).missions.find((m) => m.id === id);
      if (finished) throw new BadRequest('That mission is already finished');
      sql.complete.run(id, today, mission.reward, now());
      const period = periodKey(mission, today);
      sql.objectivesOf.all(id).forEach((o) => sql.check.run(o.id, period));
    }),

    undoMission(userId, id, today) {
      const mission = requireMission(userId, id);
      if (mission.repeat === 'once') sql.uncompleteAll.run(id);
      else sql.uncompleteOn.run(id, today);
    },

    setActive(userId, id) {
      if (id !== null) requireMission(userId, id);
      sql.setActive.run(id, userId);
    },

    setName: (userId, name) => sql.setName.run(name, userId),
  };
}
