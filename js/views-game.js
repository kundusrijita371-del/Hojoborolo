/* =====================================================================
   THE IMPOSTER — Game & Analytics Views:
   Chaos Mode + Excuse Generator, Contribution Tracker,
   Investigation Room, Hall of Fame & Group Project Wrapped
   ===================================================================== */

window.ImposterApp = window.ImposterApp || {};

(function (App) {
  'use strict';

  const { esc, fmtDate, toast, openModal, shakeScreen, flashScreen, launchConfetti, avatarMarkup, renderCertificateCanvas, downloadCanvasPng, downloadWrappedPoster, copyText } = App.UI;

  let activeChaosEvent = null;
  let activeExcuse = App.Data.EXCUSES[1];
  let wrappedIdx = 0;
  let wrappedAutoTimer = null;
  let certMemberId = null;
  let certAwardIdx = 0;

  function stopWrappedTimer() {
    if (wrappedAutoTimer) {
      clearInterval(wrappedAutoTimer);
      wrappedAutoTimer = null;
    }
  }

  /* ===================================================================
     5. CHAOS MODE + INTERACTIVE EXCUSE GENERATOR
     =================================================================== */
  function renderChaos(container) {
    const s = App.State.get();
    const current = activeChaosEvent || App.Data.CHAOS_EVENTS[0];

    container.innerHTML = `
      <div class="view-header header-red">
        <div>
          <div class="view-kicker">ROOM 04 • RANDOM DISASTERS</div>
          <h1 class="view-title">CHAOS MODE &amp; EXCUSES</h1>
          <p class="view-subtitle">Trigger catastrophic college project events with sound effects, screen shake, penalties — or generate hilarious excuses with sarcastic system roasts.</p>
        </div>
        <div class="view-actions">
          <button type="button" class="btn btn-danger btn-sm" id="chaos-roll-btn">⚡ TRIGGER RANDOM CHAOS</button>
          <button type="button" class="btn btn-ghost btn-sm" id="chaos-mute-btn">${App.Audio.isMuted() ? '🔇 Unmute SFX' : '🔊 SFX On'}</button>
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:16px">
        <!-- Chaos Event Stage -->
        <div class="chaos-stage">
          <div class="chip chip-red">${current.isBoss ? '⚠️ BOSS EVENT' : 'ACTIVE EVENT'}</div>
          <div class="chaos-icon-big" id="chaos-ico">${esc(current.icon)}</div>
          <h2 class="chaos-event-title">${esc(current.title)}</h2>
          <p class="chaos-event-desc">"${esc(current.message)}"</p>
          <div class="chip chip-amber">Penalty: ${esc(current.penalty)}</div>
          <div class="row" style="justify-content:center;margin-top:6px">
            <button type="button" class="btn btn-danger" id="chaos-stage-roll">🎲 SPIN CHAOS WHEEL</button>
            <button type="button" class="btn btn-ghost btn-sm" id="chaos-open-popup">Inspect Challenge</button>
          </div>
          <div class="row" style="justify-content:center;margin-top:8px">
            ${App.Data.CHAOS_EVENTS.map((ev) => `
              <button type="button" class="btn btn-ghost btn-xs" data-pick-chaos="${esc(ev.id)}" title="${esc(ev.title)}">${ev.icon} ${esc(ev.title.split(' ')[0])}</button>
            `).join('')}
          </div>
        </div>

        <!-- Excuse Generator -->
        <div class="excuse-box">
          <div class="row-between">
            <h2 class="panel-title text-purple">🗣️ EXCUSE GENERATOR</h2>
            <select id="excuse-member-sel" class="select" style="max-width:140px;padding:4px 8px;font-size:12px" aria-label="Attribute excuse to member">
              ${s.members.map((m) => `<option value="${esc(m.id)}" ${m.id === s.actingMemberId ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}
            </select>
          </div>
          <div class="chip chip-purple" style="align-self:flex-start">EXCUSE</div>
          <div class="excuse-quote" id="excuse-text">"${esc(activeExcuse.excuse)}"</div>
          <div class="excuse-roast" id="excuse-roast">
            <strong class="text-green">SYSTEM RESPONSE:</strong><br/>
            "${esc(activeExcuse.response)}"
          </div>
          <div class="row-between" style="margin-top:auto">
            <button type="button" class="btn btn-ghost btn-sm" id="excuse-copy-btn">📋 Copy Excuse</button>
            <button type="button" class="btn btn-purple btn-sm" id="excuse-gen-btn">GENERATE ANOTHER EXCUSE</button>
          </div>
        </div>
      </div>

      <div class="grid-2">
        <div class="panel">
          <div class="panel-head">
            <h2 class="panel-title">📜 CHAOS EVENT HISTORY</h2>
            <span class="chip chip-red">${s.chaosHistory.length} survived</span>
          </div>
          <div class="history-list">
            ${s.chaosHistory.length ? s.chaosHistory.map((h) => `
              <div class="history-item">
                <div>
                  <strong>${esc(h.icon)} ${esc(h.title)}</strong>
                  <div class="text-muted" style="font-size:12px">${esc(h.resolution || h.penalty)}</div>
                </div>
                <span class="text-dim" style="font-size:11px;white-space:nowrap">${esc(fmtDate(h.at))}</span>
              </div>
            `).join('') : '<div class="empty-state">No disasters yet. Famous last words.</div>'}
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <h2 class="panel-title">😂 RECENT EXCUSE LOG</h2>
            <span class="chip chip-purple">${s.excuseHistory.length} logged</span>
          </div>
          <div class="history-list">
            ${s.excuseHistory.slice().reverse().map((x) => {
              const m = App.State.getMember(x.memberId);
              return `
                <div class="history-item">
                  <div>
                    <strong style="color:${esc(m ? m.color : '#fff')}">${esc(m ? m.name : 'Crew')}:</strong> "${esc(x.excuse)}"
                    <div class="text-cyan" style="font-size:11.5px;margin-top:2px">↳ ${esc(x.response)}</div>
                  </div>
                  <span class="text-dim" style="font-size:10px;white-space:nowrap">${esc(fmtDate(x.at))}</span>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    function triggerChaos(ev) {
      activeChaosEvent = ev || App.Data.CHAOS_EVENTS[Math.floor(Math.random() * App.Data.CHAOS_EVENTS.length)];
      App.Lab.triggerMood('chaos');
      shakeScreen();
      flashScreen('red');
      App.Audio.play(activeChaosEvent.isBoss ? 'boss' : 'chaos');
      openChaosPopup(activeChaosEvent);
      renderChaos(container);
    }

    container.querySelector('#chaos-roll-btn').addEventListener('click', () => triggerChaos(null));
    container.querySelector('#chaos-stage-roll').addEventListener('click', () => triggerChaos(null));
    container.querySelector('#chaos-open-popup').addEventListener('click', () => openChaosPopup(current));
    container.querySelectorAll('[data-pick-chaos]').forEach((b) => {
      b.addEventListener('click', () => {
        const found = App.Data.CHAOS_EVENTS.find((ev) => ev.id === b.dataset.pickChaos);
        if (found) triggerChaos(found);
      });
    });
    container.querySelector('#chaos-mute-btn').addEventListener('click', () => {
      App.Router.toggleMute();
      renderChaos(container);
    });

    container.querySelector('#excuse-gen-btn').addEventListener('click', () => {
      const pool = App.Data.EXCUSES.filter((e) => e.excuse !== activeExcuse.excuse);
      activeExcuse = pool[Math.floor(Math.random() * pool.length)];
      const memberId = container.querySelector('#excuse-member-sel').value;
      s.excuseHistory.push({
        id: App.State.uid('ex'),
        memberId,
        excuse: activeExcuse.excuse,
        response: activeExcuse.response,
        at: new Date().toISOString()
      });
      App.State.save(true);
      App.Audio.play('excuse');
      toast('EXCUSE LOGGED', 'Added to the Investigation Room evidence pile.', 'purple', '🗣️');
      renderChaos(container);
    });

    container.querySelector('#excuse-copy-btn').addEventListener('click', () => {
      copyText(`EXCUSE: "${activeExcuse.excuse}"\nSYSTEM RESPONSE: "${activeExcuse.response}"`, 'Excuse + roast copied!');
    });
  }

  function openChaosPopup(ev) {
    openModal({
      title: `${ev.icon} ${ev.title}`,
      danger: true,
      bodyHtml: `
        <div style="text-align:center;padding:8px 0">
          <div style="font-size:48px;margin-bottom:8px">${esc(ev.icon)}</div>
          <p style="font-size:17px;font-weight:700;margin-bottom:8px">"${esc(ev.message)}"</p>
          <span class="chip chip-amber">SIMULATED PENALTY: ${esc(ev.penalty)}</span>
        </div>
        <p class="text-muted" style="font-size:13px;text-align:center">Pick your survival response to log this disaster &amp; earn +${ev.xpBonus} Team XP:</p>
        <div class="stack" style="gap:8px">
          ${ev.actions.map((act, i) => `
            <button type="button" class="btn btn-ghost btn-block" data-chaos-act="${i}">${esc(act.label)}</button>
          `).join('')}
        </div>
      `,
      onOpen: (dlg, close) => {
        dlg.querySelectorAll('[data-chaos-act]').forEach((b) => {
          b.addEventListener('click', () => {
            const act = ev.actions[Number(b.dataset.chaosAct)];
            const s = App.State.get();
            s.chaosHistory.unshift({
              id: App.State.uid('ch'),
              eventId: ev.id,
              icon: ev.icon,
              title: ev.title,
              penalty: ev.penalty,
              resolution: `${act.label} — ${act.response}`,
              at: new Date().toISOString()
            });
            // Simulate slight deadline pressure message without breaking user date
            s.team.xp = (s.team.xp || 0) + ev.xpBonus;
            App.State.save(true);
            App.Audio.play('verify');
            toast(ev.title, `${act.response} (+${ev.xpBonus} XP)`, 'amber', ev.icon, 4800);
            close();
          });
        });
      }
    });
  }

  /* ===================================================================
     6. CONTRIBUTION TRACKER — HONEST ANALYTICAL DASHBOARD
     =================================================================== */
  function renderContributions(container) {
    const a = App.State.computeTeamAnalytics();
    const s = App.State.get();

    const rowsHtml = a.leaderboard.map((x, idx) => `
      <tr>
        <td><strong>#${idx + 1}</strong></td>
        <td>
          <div class="row" style="gap:8px;flex-wrap:nowrap">
            ${avatarMarkup(x.member, 'avatar-sm')}
            <div>
              <strong style="color:${esc(x.member.color)}">${esc(x.member.name)}</strong>
              <div class="text-dim" style="font-size:11px">${esc(x.member.roleTitle)}</div>
            </div>
          </div>
        </td>
        <td class="mono-font text-green"><strong>${x.netScore}</strong></td>
        <td class="mono-font">${x.assigned}</td>
        <td class="mono-font text-cyan">${x.completed}</td>
        <td class="mono-font text-purple">${x.pending + x.inProgress + x.submitted}</td>
        <td class="mono-font text-red">${x.overdue}</td>
        <td class="mono-font">+${x.peerBonus} / -${x.penaltyPoints}</td>
        <td style="min-width:120px">
          <div class="row-between" style="font-size:11px;margin-bottom:2px"><span>${x.sharePct}% share</span></div>
          <div class="progress"><div class="progress-fill ${x.sharePct < 15 ? 'is-red' : ''}" style="width:${x.sharePct}%"></div></div>
        </td>
      </tr>
    `).join('');

    container.innerHTML = `
      <div class="view-header header-green">
        <div>
          <div class="view-kicker">ROOM 06 • TRANSPARENT METRICS</div>
          <h1 class="view-title">CONTRIBUTION TRACKER</h1>
          <p class="view-subtitle">Calculated strictly from task completion, difficulty weight, verified proof, peer confirmation, and missed deadlines. Zero credit for clicks or online time.</p>
        </div>
        <div class="view-actions">
          <button type="button" class="btn btn-cyan btn-sm" id="ct-formula-btn">ℹ Scoring Formula</button>
        </div>
      </div>

      <div class="grid-4" style="margin-bottom:16px">
        <div class="stat-tile"><span class="stat-label">TOTAL VERIFIED PTS</span><strong class="stat-value text-green">${a.totalVerified}</strong><span class="stat-note">of ${a.totalPossible} possible</span></div>
        <div class="stat-tile"><span class="stat-label">PRODUCTIVITY</span><strong class="stat-value text-cyan">${a.productivityScore}%</strong><span class="stat-note">Verified-weighted rate</span></div>
        <div class="stat-tile"><span class="stat-label">TOP CONTRIBUTOR</span><strong class="stat-value text-purple" style="font-size:20px">${esc(a.mvp ? a.mvp.member.name : '—')}</strong><span class="stat-note">${a.mvp ? `${a.mvp.sharePct}% of team score` : ''}</span></div>
        <div class="stat-tile"><span class="stat-label">OVERDUE PENALTIES</span><strong class="stat-value text-red">-${a.totalOverdue * 5}</strong><span class="stat-note">${a.totalOverdue} missed deadlines</span></div>
      </div>

      <div class="grid-2" style="margin-bottom:16px">
        <div class="panel">
          <div class="panel-head"><h2 class="panel-title">📊 CONTRIBUTION POINTS</h2></div>
          <div class="chart-wrap"><canvas id="chart-points"></canvas></div>
        </div>
        <div class="panel">
          <div class="panel-head"><h2 class="panel-title">🍩 WORKLOAD DISTRIBUTION</h2></div>
          <div class="chart-wrap"><canvas id="chart-donut"></canvas></div>
          <div class="chart-legend">
            ${a.memberStats.map((x) => `<span><i class="legend-dot" style="background:${esc(x.member.color)}"></i>${esc(x.member.name)} (${x.sharePct}%)</span>`).join('')}
          </div>
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:16px">
        <div class="panel">
          <div class="panel-head"><h2 class="panel-title">📈 CONTRIBUTION HISTORY</h2></div>
          <div class="chart-wrap chart-sm"><canvas id="chart-history"></canvas></div>
        </div>
        <div class="panel">
          <div class="panel-head"><h2 class="panel-title">🗂️ TASK STATUS BREAKDOWN</h2></div>
          <div class="chart-wrap chart-sm"><canvas id="chart-stacked"></canvas></div>
          <div class="chart-legend">
            <span><i class="legend-dot" style="background:#B7FF70"></i>Verified</span>
            <span><i class="legend-dot" style="background:#FFD166"></i>Submitted</span>
            <span><i class="legend-dot" style="background:#52E5FF"></i>In Progress</span>
            <span><i class="legend-dot" style="background:#A78BFA"></i>Pending</span>
            <span><i class="legend-dot" style="background:#FF5C70"></i>Overdue</span>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head"><h2 class="panel-title">📋 MEMBER BREAKDOWN TABLE</h2></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Rank</th><th>Member</th><th>Net Pts</th><th>Assigned</th><th>Done</th><th>Open</th><th>Overdue</th><th>Bonus/Pen</th><th>Share</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;

    // Render Canvas charts cleanly after layout
    requestAnimationFrame(() => {
      App.Charts.drawBarChart(
        container.querySelector('#chart-points'),
        a.memberStats.map((x) => ({ label: x.member.name, sub: `${x.completed}/${x.assigned} done`, value: x.netScore, color: x.member.color }))
      );
      App.Charts.drawDonutChart(
        container.querySelector('#chart-donut'),
        a.memberStats.map((x) => ({ label: x.member.name, value: x.netScore, color: x.member.color })),
        String(a.totalNet),
        'TEAM PTS'
      );

      const days = ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6', 'Today'];
      const series = s.members.map((m) => {
        let running = 0;
        const values = days.map((d, di) => {
          s.activityLog.forEach((entry) => {
            if (entry.memberId === m.id && (entry.day === d || (di === 6 && entry.day === 'Day 7'))) {
              running += entry.points;
            }
          });
          return running;
        });
        return { label: m.name, color: m.color, values };
      });
      App.Charts.drawLineChart(container.querySelector('#chart-history'), days, series);

      App.Charts.drawStackedTaskBars(
        container.querySelector('#chart-stacked'),
        a.memberStats.map((x) => ({
          label: x.member.name,
          total: x.assigned,
          completed: x.completed,
          submitted: x.submitted,
          inProgress: x.inProgress,
          pending: x.pending,
          overdue: x.overdue
        }))
      );
    });

    container.querySelector('#ct-formula-btn').addEventListener('click', () => {
      openModal({
        title: 'TRANSPARENT SCORING FORMULA',
        bodyHtml: `
          <ul style="padding-left:18px;display:flex;flex-direction:column;gap:8px;font-size:13.5px">
            <li><strong>Task Weight:</strong> Easy = 10 pts, Medium = 20 pts, Hard = 35 pts, Boss = 50 pts.</li>
            <li><strong>Verified Evidence:</strong> Awards 100% of task weight (+85% if marked verified without attached proof).</li>
            <li><strong>Peer Confirmation Bonus:</strong> +5 pts per verified peer-approved task.</li>
            <li><strong>Submitted (Unverified):</strong> 30% provisional credit until approved by a teammate.</li>
            <li><strong>In Progress:</strong> Small partial credit up to 15% based on progress slider.</li>
            <li><strong>Missed Deadline Penalty:</strong> -5 pts per overdue unverified task.</li>
            <li><strong>Not Tracked:</strong> Online time, mouse movement, and button clicks earn <strong>0 points</strong>.</li>
          </ul>
        `
      });
    });
  }

  /* ===================================================================
     7. INVESTIGATION ROOM — DETECTIVE SCANNER, VOTING & REVEAL
     =================================================================== */
  function renderInvestigation(container) {
    const s = App.State.get();
    const a = App.State.computeTeamAnalytics();
    const acting = App.State.getActingMember();
    const flagged = a.mostFlagged;

    // Tally peer votes
    const voteCounts = {};
    s.members.forEach((m) => { voteCounts[m.id] = 0; });
    s.investigation.votes.forEach((v) => {
      voteCounts[v.suspectId] = (voteCounts[v.suspectId] || 0) + 1;
    });
    const maxVotes = Math.max(1, ...Object.values(voteCounts));

    const suspectCards = a.memberStats.map((x) => {
      const isTop = flagged && flagged.member.id === x.member.id;
      const votes = voteCounts[x.member.id] || 0;
      const defense = s.investigation.defenses.filter((d) => d.memberId === x.member.id).slice(-1)[0];
      return `
        <article class="suspect-card ${isTop ? 'is-flagged' : ''}">
          <div class="row-between">
            <div class="row" style="gap:10px">
              ${avatarMarkup(x.member, 'avatar-sm')}
              <div>
                <h3 style="font-size:15px">${esc(x.member.name)}</h3>
                <div class="text-dim" style="font-size:11px">${esc(x.member.roleTitle)}</div>
              </div>
            </div>
            <span class="chip ${x.suspicionScore >= 60 ? 'chip-red' : x.suspicionScore >= 35 ? 'chip-amber' : 'chip-green'}">${x.suspicionScore}% GAP</span>
          </div>
          <div class="progress"><div class="progress-fill ${x.suspicionScore >= 60 ? 'is-red' : x.suspicionScore >= 35 ? 'is-amber' : ''}" style="width:${x.suspicionScore}%"></div></div>
          <div class="row-between" style="font-size:12px;color:var(--muted)">
            <span>Verified: <strong class="text-white">${x.verifiedPoints}/${x.possiblePoints || 0} pts</strong></span>
            <span>Overdue: <strong class="text-red">${x.overdue}</strong></span>
          </div>
          <div style="font-size:12px">
            <div class="row-between"><span>Peer votes</span><strong class="text-amber">${votes}</strong></div>
            <div class="progress" style="height:6px;margin-top:3px"><div class="progress-fill is-purple" style="width:${Math.round((votes / maxVotes) * 100)}%"></div></div>
          </div>
          ${defense ? `<div class="review-note"><strong>Explanation:</strong> "${esc(defense.text)}"</div>` : ''}
          <button type="button" class="btn ${isTop ? 'btn-danger' : 'btn-ghost'} btn-xs btn-block" data-vote-for="${esc(x.member.id)}">Vote as ${esc(acting.name)} →</button>
        </article>
      `;
    }).join('');

    const revealHtml = s.investigation.revealed && flagged ? `
      <div class="reveal-stage" style="margin-bottom:16px">
        <div class="reveal-stamp">THE IMPOSTER HAS BEEN EXPOSED!</div>
        <div class="row" style="gap:16px;justify-content:center;margin-top:6px">
          ${avatarMarkup(flagged.member, 'avatar-lg')}
          <div style="text-align:left">
            <h2 class="pixel-font" style="font-size:16px;color:var(--warning-red)">${esc(flagged.member.name.toUpperCase())} — ${esc(flagged.member.roleTitle.toUpperCase())}</h2>
            <p class="mono-font" style="font-size:14px;margin-top:6px">Task completion: <strong>${flagged.verifiedPoints}/${flagged.possiblePoints || 0} points</strong> • Overdue: ${flagged.overdue} • Rejected proofs: ${flagged.rejectedEvidence}</p>
            <p class="text-muted" style="font-size:12px;margin-top:4px">"${esc(flagged.member.quote)}"</p>
          </div>
        </div>
        <p class="notice-box" style="max-width:640px">
          <strong>Evidence Disclaimer:</strong> This highlight reflects <strong>recorded task evidence gaps only</strong>, not assumptions about personal effort or character. Teammates can add explanations below!
        </p>
      </div>
    ` : '';

    container.innerHTML = `
      <div class="view-header header-red">
        <div>
          <div class="view-kicker">ROOM 07 • DETECTIVE MODE</div>
          <h1 class="view-title">INVESTIGATION ROOM</h1>
          <p class="view-subtitle">We don't detect who is lazy — we highlight unverified work and contribution gaps based strictly on recorded task evidence.</p>
        </div>
        <div class="view-actions">
          <button type="button" class="btn btn-ghost btn-sm" id="inv-report-btn">📄 Final Report</button>
          <button type="button" class="btn btn-danger btn-sm" id="inv-reveal-btn">🚨 DRAMATIC REVEAL</button>
        </div>
      </div>

      <div class="scanner-banner" style="margin-bottom:16px">
        <div class="scanner-title" id="inv-scan-label">${s.investigation.lastScannedAt ? `SCAN COMPLETE — ${esc(fmtDate(s.investigation.lastScannedAt))}` : 'INVESTIGATION STARTED...'}</div>
        <div class="scanner-bar"><div class="scanner-fill" id="inv-scan-fill" style="width:${s.investigation.lastScannedAt ? 100 : 12}%"></div></div>
        <p class="text-muted" style="font-size:13px">Run the contribution scanner to inspect task evidence, overdue penalties, and rejected submissions across all crew members.</p>
        <button type="button" class="btn btn-cyan btn-sm" id="inv-scan-btn">📡 RUN CONTRIBUTION SCANNER</button>
      </div>

      ${revealHtml}

      <div class="grid-4" style="margin-bottom:16px">${suspectCards}</div>

      <div class="grid-2">
        <div class="panel">
          <div class="panel-head"><h2 class="panel-title">🛡️ EXPLAIN DELAYED WORK</h2></div>
          <form id="inv-defense-form" class="form-grid">
            <div class="field">
              <label for="def-member">Speaking as</label>
              <select id="def-member" class="select">
                ${s.members.map((m) => `<option value="${esc(m.id)}" ${m.id === acting.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="def-text">Formal Explanation (included in final report)</label>
              <textarea id="def-text" class="textarea" placeholder="Explain blockers, illness, exams, or offline work..." required></textarea>
            </div>
            <button type="submit" class="btn btn-primary btn-sm">Submit Explanation</button>
          </form>
        </div>

        <div class="panel">
          <div class="panel-head"><h2 class="panel-title">🗳️ VOTE LOG &amp; COMPARISON</h2></div>
          <div class="history-list">
            ${s.investigation.votes.slice().reverse().map((v) => {
              const voter = App.State.getMember(v.voterId);
              const sus = App.State.getMember(v.suspectId);
              return `<div class="history-item">
                <div><strong>${esc(voter ? voter.name : '?')}</strong> flagged <strong class="text-red">${esc(sus ? sus.name : '?')}</strong><div class="text-muted" style="font-size:11.5px">${esc(v.reason || 'Evidence gap review')}</div></div>
              </div>`;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    container.querySelector('#inv-scan-btn').addEventListener('click', () => {
      const fill = container.querySelector('#inv-scan-fill');
      const lbl = container.querySelector('#inv-scan-label');
      App.Audio.play('scan');
      lbl.textContent = 'SCANNING EVIDENCE ARCHIVES...';
      let pct = 0;
      const step = setInterval(() => {
        pct += 14;
        fill.style.width = `${Math.min(100, pct)}%`;
        if (pct >= 100) {
          clearInterval(step);
          s.investigation.lastScannedAt = new Date().toISOString();
          App.State.save(true);
          toast('SCAN COMPLETE', `Largest recorded evidence gap: ${flagged ? flagged.member.name : 'None'} (${flagged ? flagged.suspicionScore : 0}%).`, 'amber', '🔍');
          renderInvestigation(container);
        }
      }, 90);
    });

    container.querySelector('#inv-reveal-btn').addEventListener('click', () => {
      s.investigation.revealed = true;
      App.State.save(false);
      App.Audio.play('reveal');
      shakeScreen();
      flashScreen('red');
      renderInvestigation(container);
      if (flagged) {
        openModal({
          title: '🚨 THE IMPOSTER HAS BEEN EXPOSED!',
          danger: true,
          bodyHtml: `
            <div class="reveal-stage" style="border:0;padding:12px">
              ${avatarMarkup(flagged.member, 'avatar-lg')}
              <h2 class="pixel-font" style="color:var(--warning-red);font-size:16px">${esc(flagged.member.name.toUpperCase())}</h2>
              <div class="chip chip-red">${esc(flagged.member.roleTitle)}</div>
              <p class="mono-font" style="font-size:15px">Task completion: <strong>${flagged.verifiedPoints}/${flagged.possiblePoints || 0} points</strong></p>
              <p class="notice-box">Based strictly on recorded task evidence, unverified items, and overdue counts — not assumptions about real effort.</p>
            </div>
          `
        });
      }
    });

    container.querySelectorAll('[data-vote-for]').forEach((b) => {
      b.addEventListener('click', () => {
        const suspectId = b.dataset.voteFor;
        const sus = App.State.getMember(suspectId);
        // Replace existing vote by acting member
        s.investigation.votes = s.investigation.votes.filter((v) => v.voterId !== acting.id);
        s.investigation.votes.push({
          voterId: acting.id,
          suspectId,
          reason: `Submitted by ${acting.name} during evidence review.`
        });
        App.State.save(true);
        App.Audio.play('click');
        toast('VOTE CAST', `${acting.name} flagged ${sus ? sus.name : 'member'} for review.`, 'purple', '🗳️');
      });
    });

    container.querySelector('#inv-defense-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const memberId = container.querySelector('#def-member').value;
      const text = container.querySelector('#def-text').value.trim();
      s.investigation.defenses.push({ memberId, text, at: new Date().toISOString() });
      App.State.save(true);
      App.Audio.play('verify');
      toast('DEFENSE RECORDED', 'Explanation added to the final contribution report.', 'green', '🛡️');
    });

    container.querySelector('#inv-report-btn').addEventListener('click', () => {
      const lines = [
        `THE IMPOSTER — FINAL CONTRIBUTION REPORT`,
        `Team: ${s.team.name} (${s.team.code})`,
        `Project: ${s.project.name}`,
        `Generated: ${new Date().toLocaleString()}`,
        `----------------------------------------`,
        ...a.leaderboard.map((x, i) => `#${i + 1} ${x.member.name} (${x.member.roleTitle}): ${x.netScore} pts | Verified ${x.completed}/${x.assigned} | Overdue ${x.overdue} | Gap ${x.suspicionScore}%`),
        `----------------------------------------`,
        `Note: Scores reflect recorded task evidence & peer verification only.`
      ].join('\n');

      openModal({
        title: 'FINAL CONTRIBUTION REPORT',
        wide: true,
        bodyHtml: `<pre class="mono-font" style="background:#060812;padding:14px;border-radius:8px;overflow:auto;font-size:12px;color:var(--neon-green);white-space:pre-wrap">${esc(lines)}</pre>`,
        footerHtml: `<button type="button" class="btn btn-primary btn-sm" id="rep-copy">Copy Report Text</button>`,
        onOpen: (dlg) => {
          dlg.querySelector('#rep-copy').addEventListener('click', () => copyText(lines, 'Contribution report copied!'));
        }
      });
    });
  }

  /* ===================================================================
     8. HALL OF FAME — ACHIEVEMENTS, LEADERBOARD & CERTIFICATES
     =================================================================== */
  function renderHall(container) {
    const s = App.State.get();
    const a = App.State.computeTeamAnalytics();
    const lvl = App.State.getLevelInfo();
    const badges = App.State.evaluateAchievements();
    if (!certMemberId && s.members[0]) certMemberId = s.members[0].id;
    const selectedMember = App.State.getMember(certMemberId) || s.members[0];
    const selectedBadge = badges[certAwardIdx] || badges[0];

    container.innerHTML = `
      <div class="view-header header-purple">
        <div>
          <div class="view-kicker">ROOM 08 • REWARDS &amp; RECOGNITION</div>
          <h1 class="view-title">HALL OF FAME</h1>
          <p class="view-subtitle">Retro arcade achievements, team XP &amp; level progression, leaderboard, and downloadable PNG certificates for your group survivors.</p>
        </div>
        <div class="view-actions">
          <span class="chip chip-green">LVL ${lvl.level} • ${lvl.xp} XP</span>
        </div>
      </div>

      <div class="panel panel-glow-green" style="margin-bottom:16px">
        <div class="row-between" style="margin-bottom:8px">
          <strong class="pixel-font text-green" style="font-size:11px">TEAM LEVEL ${lvl.level}</strong>
          <span class="mono-font text-cyan">${lvl.current} / ${lvl.next} XP to Level ${lvl.level + 1}</span>
        </div>
        <div class="progress" style="height:14px"><div class="progress-fill" style="width:${lvl.pct}%"></div></div>
      </div>

      <div class="grid-4" style="margin-bottom:16px">
        ${badges.map((b) => `
          <article class="badge-card ${b.unlocked ? 'is-unlocked' : 'is-locked'}">
            <div class="row-between">
              <span class="badge-ico">${b.icon}</span>
              <span class="chip ${b.unlocked ? 'chip-green' : 'chip-purple'}">${b.unlocked ? 'UNLOCKED' : b.progress + '%'}</span>
            </div>
            <h3 class="badge-name">${esc(b.title)}</h3>
            <p class="text-muted" style="font-size:12px">${esc(b.desc)}</p>
            <div class="progress" style="height:6px"><div class="progress-fill ${b.unlocked ? '' : 'is-purple'}" style="width:${b.unlocked ? 100 : b.progress}%"></div></div>
            ${b.holder ? `<div style="font-size:11.5px;color:var(--cyan)">Awarded to: <strong>${esc(b.holder.name)}</strong></div>` : `<div class="text-dim" style="font-size:11px">Target: ${esc(b.target)}</div>`}
          </article>
        `).join('')}
      </div>

      <div class="grid-sidebar">
        <div class="panel">
          <div class="panel-head">
            <h2 class="panel-title">📜 SHAREABLE CERTIFICATE GENERATOR</h2>
            <button type="button" class="btn btn-primary btn-xs" id="cert-dl-btn">⬇ Download PNG</button>
          </div>
          <div class="form-row" style="margin-bottom:12px">
            <div class="field">
              <label for="cert-mem-sel">Recipient</label>
              <select id="cert-mem-sel" class="select">
                ${s.members.map((m) => `<option value="${esc(m.id)}" ${m.id === selectedMember.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="cert-award-sel">Achievement Title</label>
              <select id="cert-award-sel" class="select">
                ${badges.map((b, i) => `<option value="${i}" ${i === certAwardIdx ? 'selected' : ''}>${b.icon} ${esc(b.title)}</option>`).join('')}
              </select>
            </div>
          </div>
          <canvas id="cert-canvas" class="cert-preview" width="840" height="500"></canvas>
        </div>

        <div class="panel">
          <div class="panel-head"><h2 class="panel-title">🥇 TEAM LEADERBOARD</h2></div>
          <div class="stack" style="gap:10px">
            ${a.leaderboard.map((x, i) => `
              <div class="history-item" style="align-items:center">
                <div class="row" style="gap:10px">
                  <strong class="pixel-font ${i === 0 ? 'text-green' : i === 1 ? 'text-cyan' : 'text-muted'}" style="font-size:11px">#${i + 1}</strong>
                  ${avatarMarkup(x.member, 'avatar-sm')}
                  <div>
                    <strong style="color:${esc(x.member.color)}">${esc(x.member.name)}</strong>
                    <div class="text-dim" style="font-size:11px">${x.completed}/${x.assigned} verified</div>
                  </div>
                </div>
                <strong class="mono-font text-green">${x.netScore} pts</strong>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    const certCanvas = container.querySelector('#cert-canvas');
    const drawCert = () => {
      const m = App.State.getMember(certMemberId) || s.members[0];
      const b = badges[certAwardIdx] || badges[0];
      renderCertificateCanvas(certCanvas, m, b.title, b.desc);
    };
    drawCert();

    container.querySelector('#cert-mem-sel').addEventListener('change', (e) => {
      certMemberId = e.target.value;
      App.Audio.play('click');
      drawCert();
    });
    container.querySelector('#cert-award-sel').addEventListener('change', (e) => {
      certAwardIdx = Number(e.target.value);
      App.Audio.play('click');
      drawCert();
    });
    container.querySelector('#cert-dl-btn').addEventListener('click', () => {
      const m = App.State.getMember(certMemberId) || s.members[0];
      const b = badges[certAwardIdx] || badges[0];
      downloadCanvasPng(certCanvas, `imposter-certificate-${m.name.toLowerCase()}-${b.id}.png`);
      App.Audio.play('complete');
      launchConfetti(50);
      toast('CERTIFICATE SAVED', `Downloaded ${m.name}'s ${b.title} certificate!`, 'green', '🏆');
    });
  }

  /* ===================================================================
     9. GROUP PROJECT WRAPPED — SPOTIFY-STYLE 9-SLIDE STORY
     =================================================================== */
  function renderWrapped(container) {
    const s = App.State.get();
    const a = App.State.computeTeamAnalytics();
    const mvp = a.mvp;

    const slides = [
      {
        theme: 0,
        kicker: '2026 EDITION',
        big: '🎧',
        headline: 'YOUR GROUP PROJECT WRAPPED',
        sub: `Squad "${s.team.name}" survived chaos, deadlines, and group chats. Ready for the receipts?`
      },
      {
        theme: 1,
        kicker: 'TOTAL TASKS COMPLETED',
        big: `${a.totalCompleted}/${a.totalTasks}`,
        headline: 'MISSIONS VERIFIED',
        sub: `Out of ${a.totalPossible} possible weighted points, your squad verified ${a.totalVerified} points.`
      },
      {
        theme: 2,
        kicker: 'MOST ACTIVE CONTRIBUTOR',
        big: mvp ? mvp.member.name.toUpperCase() : 'NO ONE',
        headline: mvp ? `${mvp.netScore} PTS • ${mvp.sharePct}% SHARE` : '—',
        sub: mvp ? `Verified ${mvp.completed} task(s). Back pain level: Legendary.` : 'Complete a task to crown your MVP!'
      },
      {
        theme: 3,
        kicker: 'MOST COMMON EXCUSE',
        big: '🗣️',
        headline: `"${a.topExcuse}"`,
        sub: `Logged ${a.totalExcuses} total excuse(s) across the sprint. Our sarcasm engine worked overtime.`
      },
      {
        theme: 4,
        kicker: 'TOTAL MISSED DEADLINES',
        big: String(a.totalOverdue),
        headline: a.totalOverdue === 0 ? 'IMPOSSIBLE. ZERO MISSED!' : 'DEADLINES DODGED',
        sub: `Plus ${a.totalChaos} Chaos Mode disaster(s) survived together.`
      },
      {
        theme: 5,
        kicker: 'MOST LEGENDARY TEAM MESSAGE',
        big: '💬',
        headline: `"${s.team.mostIconicQuote}"`,
        sub: 'Sent at 11:58 PM in the group chat. Frame it and hang it in the computer lab.'
      },
      {
        theme: 1,
        kicker: 'TEAM PRODUCTIVITY SCORE',
        big: `${a.productivityScore}%`,
        headline: a.productivityScore >= 70 ? 'SOLID SHIPPING ENERGY' : 'RUNNING ON VIBES & CAFFEINE',
        sub: 'Weighted strictly by verified deliverables and peer approvals.'
      },
      {
        theme: 2,
        kicker: 'OVERALL WORKLOAD DISTRIBUTION',
        big: '',
        headline: 'WHO ACTUALLY CARRIED?',
        sub: '',
        customHtml: `
          <div class="wrapped-bars">
            ${a.leaderboard.map((x) => `
              <div class="wrapped-bar-row">
                <span class="wrapped-bar-name" style="color:${esc(x.member.color)}">${esc(x.member.name)}</span>
                <div class="wrapped-bar-track"><div class="wrapped-bar-fill" style="width:${Math.max(4, x.sharePct)}%;background:${esc(x.member.color)}"></div></div>
                <span class="wrapped-bar-pct">${x.sharePct}%</span>
              </div>
            `).join('')}
          </div>
        `
      },
      {
        theme: 0,
        kicker: 'TEAM PERSONALITY',
        big: '🎭',
        headline: a.teamPersonality,
        sub: a.personalityDesc,
        isFinal: true
      }
    ];

    wrappedIdx = Math.max(0, Math.min(slides.length - 1, wrappedIdx));
    const slide = slides[wrappedIdx];

    container.innerHTML = `
      <div class="wrapped-shell">
        <div class="row-between">
          <div class="view-kicker" style="margin:0">ROOM 09 • ${wrappedIdx + 1} / ${slides.length}</div>
          <div class="row" style="gap:6px">
            <button type="button" class="btn btn-ghost btn-xs" id="wr-auto-btn">${wrappedAutoTimer ? '⏸ Pause' : '▶ Auto-Play'}</button>
            <button type="button" class="btn btn-primary btn-xs" id="wr-dl-btn">⬇ Save PNG Poster</button>
          </div>
        </div>

        <div class="wrapped-progress" role="tablist" aria-label="Wrapped slides">
          ${slides.map((_, i) => `
            <div class="wrapped-seg ${i < wrappedIdx ? 'is-done' : i === wrappedIdx ? 'is-active' : ''}" data-wr-jump="${i}" role="tab" tabindex="0" aria-label="Slide ${i + 1}">
              <div class="wrapped-seg-fill"></div>
            </div>
          `).join('')}
        </div>

        <article class="wrapped-card wrapped-theme-${slide.theme}">
          <span class="chip chip-cyan">${esc(slide.kicker)}</span>
          ${slide.big ? `<div class="wrapped-big-num">${esc(slide.big)}</div>` : ''}
          <h2 class="wrapped-headline">${esc(slide.headline)}</h2>
          ${slide.customHtml || ''}
          ${slide.sub ? `<p class="wrapped-sub">${esc(slide.sub)}</p>` : ''}
          ${slide.isFinal ? `
            <div class="row" style="justify-content:center;margin-top:8px">
              <button type="button" class="btn btn-primary btn-sm" id="wr-share-txt">📋 Copy Summary</button>
              <button type="button" class="btn btn-cyan btn-sm" id="wr-share-png">⬇ Download Poster</button>
            </div>
          ` : ''}
        </article>

        <div class="wrapped-controls">
          <button type="button" class="btn btn-ghost btn-sm" id="wr-prev" ${wrappedIdx === 0 ? 'disabled' : ''}>◀ Previous</button>
          <span class="text-dim" style="font-size:12px">Click segments or use ← → keys</span>
          <button type="button" class="btn btn-primary btn-sm" id="wr-next">${wrappedIdx === slides.length - 1 ? 'Replay ↺' : 'Next ▶'}</button>
        </div>
      </div>
    `;

    const goSlide = (idx) => {
      wrappedIdx = idx;
      App.Audio.play('click');
      if (wrappedIdx === slides.length - 1) launchConfetti(60);
      renderWrapped(container);
    };

    container.querySelector('#wr-prev').addEventListener('click', () => goSlide(Math.max(0, wrappedIdx - 1)));
    container.querySelector('#wr-next').addEventListener('click', () => goSlide(wrappedIdx === slides.length - 1 ? 0 : wrappedIdx + 1));
    container.querySelectorAll('[data-wr-jump]').forEach((seg) => {
      seg.addEventListener('click', () => goSlide(Number(seg.dataset.wrJump)));
    });
    container.querySelector('#wr-auto-btn').addEventListener('click', () => {
      if (wrappedAutoTimer) {
        stopWrappedTimer();
        renderWrapped(container);
      } else {
        wrappedAutoTimer = setInterval(() => {
          if (App.Router.current() !== 'wrapped') { stopWrappedTimer(); return; }
          wrappedIdx = (wrappedIdx + 1) % slides.length;
          renderWrapped(container);
        }, 4200);
        renderWrapped(container);
      }
    });
    container.querySelector('#wr-dl-btn').addEventListener('click', downloadWrappedPoster);
    const pngBtn = container.querySelector('#wr-share-png');
    if (pngBtn) pngBtn.addEventListener('click', downloadWrappedPoster);
    const txtBtn = container.querySelector('#wr-share-txt');
    if (txtBtn) {
      txtBtn.addEventListener('click', () => {
        copyText(
          `🎭 ${s.team.name} — GROUP PROJECT WRAPPED 2026\nPersonality: ${a.teamPersonality}\nTasks Verified: ${a.totalCompleted}/${a.totalTasks}\nMVP: ${mvp ? `${mvp.member.name} (${mvp.sharePct}%)` : 'N/A'}\nProductivity: ${a.productivityScore}%\nMost Common Excuse: "${a.topExcuse}"\nIconic Quote: "${s.team.mostIconicQuote}"`,
          'Wrapped summary copied to share!'
        );
      });
    }
  }

  App.Views = App.Views || {};
  Object.assign(App.Views, {
    chaos: renderChaos,
    contributions: renderContributions,
    investigation: renderInvestigation,
    hall: renderHall,
    wrapped: renderWrapped,
    stopWrappedTimer
  });
})(window.ImposterApp);

