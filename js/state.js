/* =====================================================================
   THE IMPOSTER — localStorage State Manager & Contribution Scoring Engine
   ===================================================================== */

window.ImposterApp = window.ImposterApp || {};

(function (App) {
  'use strict';

  const STORAGE_KEY = 'the_imposter_state_v1';
  let state = null;
  const listeners = new Set();

  function safeClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.members && parsed.tasks && parsed.team) {
          state = parsed;
          return state;
        }
      }
    } catch (err) {
      console.warn('Could not load saved state, resetting to demo data.', err);
    }
    state = App.Data.createDemoState();
    save(false);
    return state;
  }

  function save(notify = true) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn('localStorage quota exceeded or unavailable.', err);
      // Fallback: strip base64 image thumbnails if too large
      try {
        const slim = safeClone(state);
        slim.evidences.forEach((e) => { e.previewDataUrl = ''; });
        localStorage.setItem(STORAGE_KEY, JSON.stringify(slim));
      } catch (_) {}
    }
    if (notify) {
      emit();
    }
  }

  function emit() {
    listeners.forEach((fn) => {
      try { fn(state); } catch (err) { console.error(err); }
    });
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function get() {
    if (!state) load();
    return state;
  }

  function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  }

  function resetToDemo() {
    state = App.Data.createDemoState();
    save(true);
    return state;
  }

  function getMember(id) {
    return get().members.find((m) => m.id === id) || null;
  }

  function getActingMember() {
    const s = get();
    return getMember(s.actingMemberId) || s.members[0];
  }

  function setActingMember(id) {
    const s = get();
    if (s.members.some((m) => m.id === id)) {
      s.actingMemberId = id;
      save(true);
    }
  }

  function addXP(amount) {
    const s = get();
    s.team.xp = Math.max(0, (s.team.xp || 0) + amount);
    save(true);
  }

  function getLevelInfo() {
    const xp = get().team.xp || 0;
    const xpPerLevel = 250;
    const level = Math.floor(xp / xpPerLevel) + 1;
    const current = xp % xpPerLevel;
    return {
      xp,
      level,
      current,
      next: xpPerLevel,
      pct: Math.round((current / xpPerLevel) * 100)
    };
  }

  function isTaskOverdue(task) {
    if (!task) return false;
    if (task.status === 'Verified') return false;
    if (task.status === 'Overdue') return true;
    if (!task.deadline) return false;
    return new Date(task.deadline).getTime() < Date.now();
  }

  /* -------------------------------------------------------------------
     HONEST CONTRIBUTION SCORING ENGINE
     Strictly based on:
       - Task difficulty weight (Easy 10, Medium 20, Hard 35, Boss 50)
       - Verified evidence = 100% of task weight
       - Peer confirmation bonus = +5 pts per verified peer-confirmed task
       - Submitted (awaiting review) = 30% provisional credit
       - In Progress = up to 15% partial progress credit
       - Overdue penalty = -5 pts per overdue unverified task
     Zero credit for clicks or online time!
     ------------------------------------------------------------------- */
  function computeMemberStats(memberId) {
    const s = get();
    const tasks = s.tasks.filter((t) => t.assigneeId === memberId);
    const evidences = s.evidences.filter((e) => e.memberId === memberId);
    const approvedEv = evidences.filter((e) => e.status === 'Approved');
    const pendingEv = evidences.filter((e) => e.status === 'Pending');
    const rejectedEv = evidences.filter((e) => e.status === 'Rejected');
    const excuses = s.excuseHistory.filter((x) => x.memberId === memberId);

    let possiblePoints = 0;
    let verifiedPoints = 0;
    let provisionalPoints = 0;
    let peerBonus = 0;
    let penaltyPoints = 0;

    let completed = 0;
    let submitted = 0;
    let inProgress = 0;
    let pending = 0;
    let overdue = 0;
    let hasHardBossVerified = false;

    tasks.forEach((task) => {
      const weight = App.Data.DIFFICULTY_POINTS[task.difficulty] || 15;
      possiblePoints += weight;

      const taskApproved = approvedEv.some((e) => e.taskId === task.id);
      if (task.status === 'Verified') {
        completed += 1;
        // Full contribution points only for verified tasks
        verifiedPoints += taskApproved ? weight : Math.round(weight * 0.85);
        if (task.peerConfirmed || taskApproved) {
          peerBonus += 5;
        }
        if (task.difficulty === 'Hard' || task.difficulty === 'Boss') {
          hasHardBossVerified = true;
        }
      } else if (task.status === 'Submitted') {
        submitted += 1;
        provisionalPoints += Math.round(weight * 0.30);
      } else if (isTaskOverdue(task)) {
        overdue += 1;
        penaltyPoints += 5;
        provisionalPoints += Math.round(weight * Math.min(0.1, (task.progress || 0) / 1000));
      } else if (task.status === 'In Progress') {
        inProgress += 1;
        provisionalPoints += Math.round(weight * Math.min(0.15, ((task.progress || 0) / 100) * 0.15));
      } else {
        pending += 1;
      }
    });

    const netScore = Math.max(0, verifiedPoints + peerBonus + provisionalPoints - penaltyPoints);
    const completionPct = possiblePoints > 0 ? Math.round((verifiedPoints / possiblePoints) * 100) : 0;

    // Suspicion indicator based strictly on recorded task evidence gaps (0-100)
    const unverifiedRatio = tasks.length > 0 ? (tasks.length - completed) / tasks.length : 0.4;
    const rawGap =
      unverifiedRatio * 42 +
      overdue * 18 +
      rejectedEv.length * 14 +
      Math.max(0, 1 - verifiedPoints / 35) * 18 +
      Math.min(12, excuses.length * 4);
    const suspicionScore = Math.max(4, Math.min(98, Math.round(rawGap)));

    return {
      memberId,
      assigned: tasks.length,
      completed,
      submitted,
      inProgress,
      pending,
      overdue,
      possiblePoints,
      verifiedPoints,
      provisionalPoints,
      peerBonus,
      penaltyPoints,
      netScore,
      completionPct,
      approvedEvidence: approvedEv.length,
      pendingEvidence: pendingEv.length,
      rejectedEvidence: rejectedEv.length,
      totalEvidence: evidences.length,
      excuseCount: excuses.length,
      hasHardBossVerified,
      suspicionScore
    };
  }

  function computeTeamAnalytics() {
    const s = get();
    const memberStats = s.members.map((m) => ({
      member: m,
      ...computeMemberStats(m.id)
    }));

    const totalNet = memberStats.reduce((sum, x) => sum + x.netScore, 0);
    const totalVerified = memberStats.reduce((sum, x) => sum + x.verifiedPoints, 0);
    const totalPossible = memberStats.reduce((sum, x) => sum + x.possiblePoints, 0);
    const totalTasks = s.tasks.length;
    const totalCompleted = memberStats.reduce((sum, x) => sum + x.completed, 0);
    const totalOverdue = memberStats.reduce((sum, x) => sum + x.overdue, 0);
    const totalSubmitted = memberStats.reduce((sum, x) => sum + x.submitted, 0);

    memberStats.forEach((x) => {
      x.sharePct = totalNet > 0 ? Math.round((x.netScore / totalNet) * 100) : 0;
      x.verifiedSharePct = totalVerified > 0 ? Math.round((x.verifiedPoints / totalVerified) * 100) : 0;
    });

    const leaderboard = [...memberStats].sort((a, b) => b.netScore - a.netScore || b.verifiedPoints - a.verifiedPoints);
    const mvp = leaderboard[0] || null;
    const mostFlagged = [...memberStats].sort((a, b) => b.suspicionScore - a.suspicionScore || a.verifiedPoints - b.verifiedPoints)[0] || null;

    const productivityScore = totalPossible > 0
      ? Math.min(100, Math.round(((totalVerified + totalSubmitted * 8) / totalPossible) * 100))
      : 0;

    // Determine fun dynamic Team Personality
    let teamPersonality = 'THE BALANCED SQUAD';
    let personalityDesc = 'Shockingly functional teamwork. Are you sure you are in college?';
    if (mvp && mvp.sharePct >= 50) {
      teamPersonality = 'THE ONE-PERSON STARTUP';
      personalityDesc = `${mvp.member.name} is basically the founder, engineer, QA, and coffee supplier.`;
    } else if (totalOverdue >= 3) {
      teamPersonality = 'THE 11:59 PM WARRIORS';
      personalityDesc = 'Adrenaline is your primary project management framework.';
    } else if (s.chaosHistory.length >= 5) {
      teamPersonality = 'CHAOS SURVIVORS';
      personalityDesc = 'Wi-Fi failed, laptop updated, professor changed scope — still standing.';
    } else if (mvp && mvp.sharePct >= 38) {
      teamPersonality = 'THE CARRY & FRIENDS';
      personalityDesc = 'One overworked human, a couple helpers, and suspiciously calm vibes.';
    }

    // Most common excuse
    const excuseCounts = {};
    s.excuseHistory.forEach((x) => {
      excuseCounts[x.excuse] = (excuseCounts[x.excuse] || 0) + 1;
    });
    let topExcuse = s.excuseHistory[s.excuseHistory.length - 1]?.excuse || "Bro, I'll do it tomorrow.";
    let maxEx = 0;
    Object.entries(excuseCounts).forEach(([k, v]) => {
      if (v > maxEx) { maxEx = v; topExcuse = k; }
    });

    return {
      memberStats,
      leaderboard,
      mvp,
      mostFlagged,
      totalNet,
      totalVerified,
      totalPossible,
      totalTasks,
      totalCompleted,
      totalOverdue,
      totalSubmitted,
      productivityScore,
      teamPersonality,
      personalityDesc,
      topExcuse,
      totalExcuses: s.excuseHistory.length,
      totalChaos: s.chaosHistory.length
    };
  }

  function evaluateAchievements() {
    const s = get();
    const a = computeTeamAnalytics();
    const mvp = a.mvp;
    const chaosCount = s.chaosHistory.length;

    return App.Data.ACHIEVEMENTS.map((def) => {
      let unlocked = false;
      let holder = null;
      let progress = 0;

      if (def.id === 'one-person-army') {
        if (mvp) {
          progress = Math.min(100, Math.round((mvp.verifiedSharePct / 45) * 100));
          if (mvp.verifiedSharePct >= 45) { unlocked = true; holder = mvp.member; }
        }
      } else if (def.id === 'ceo-nothing') {
        const ceoCand = a.memberStats.find((x) => x.member.personality === 'ceo' && x.verifiedPoints <= 10 && x.assigned >= 1);
        const lowCand = [...a.memberStats].sort((x, y) => x.verifiedPoints - y.verifiedPoints || y.excuseCount - x.excuseCount).find((x) => x.verifiedPoints <= 10 && x.assigned >= 1);
        const cand = ceoCand || lowCand;
        if (cand) { unlocked = true; holder = cand.member; progress = 100; }
        else { progress = 30; }
      } else if (def.id === 'deadline-escaper') {
        const cand = [...a.memberStats].sort((x, y) => y.overdue - x.overdue || y.rejectedEvidence - x.rejectedEvidence)[0];
        if (cand) {
          progress = Math.min(100, Math.round((cand.overdue / 2) * 100));
          if (cand.overdue >= 2 || (cand.overdue >= 1 && chaosCount >= 2)) {
            unlocked = true; holder = cand.member; progress = 100;
          }
        }
      } else if (def.id === 'silent-deadly') {
        const cand = a.memberStats.find((x) => x.completed >= 2 && x.excuseCount === 0);
        if (cand) { unlocked = true; holder = cand.member; progress = 100; }
        else {
          const maxDone = Math.max(0, ...a.memberStats.map((x) => x.completed));
          progress = Math.min(90, Math.round((maxDone / 2) * 100));
        }
      } else if (def.id === 'ppt-picasso') {
        const ev = s.evidences.find((e) => e.type === 'Figma' || e.title.toLowerCase().includes('deck') || e.title.toLowerCase().includes('ui'));
        if (ev) { unlocked = true; holder = getMember(ev.memberId); progress = 100; }
      } else if (def.id === 'bug-slayer') {
        const cand = a.memberStats.find((x) => x.hasHardBossVerified);
        if (cand) { unlocked = true; holder = cand.member; progress = 100; }
      } else if (def.id === 'mvp') {
        if (mvp && mvp.netScore > 0) { unlocked = true; holder = mvp.member; progress = 100; }
      } else if (def.id === 'deadline-survivor') {
        const p1 = Math.min(1, a.totalCompleted / 3);
        const p2 = Math.min(1, chaosCount / 3);
        progress = Math.round(((p1 + p2) / 2) * 100);
        if (a.totalCompleted >= 3 && chaosCount >= 3) {
          unlocked = true;
          holder = mvp ? mvp.member : s.members[0];
        }
      }

      return { ...def, unlocked, holder, progress };
    });
  }

  function recordActivity(memberId, points) {
    const s = get();
    const dayLabel = `Day ${Math.min(7, Math.max(1, s.activityLog.length))}`;
    s.activityLog.push({ id: uid('act'), day: dayLabel, memberId, points });
    if (s.activityLog.length > 24) {
      s.activityLog.shift();
    }
  }

  App.State = {
    load,
    save,
    subscribe,
    emit,
    get,
    uid,
    resetToDemo,
    getMember,
    getActingMember,
    setActingMember,
    addXP,
    getLevelInfo,
    isTaskOverdue,
    computeMemberStats,
    computeTeamAnalytics,
    evaluateAchievements,
    recordActivity
  };
})(window.ImposterApp);

