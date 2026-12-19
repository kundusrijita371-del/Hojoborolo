/* =====================================================================
   THE IMPOSTER — Core Views: Home, Team Lobby, Mission Control, Evidence
   ===================================================================== */

window.ImposterApp = window.ImposterApp || {};

(function (App) {
  'use strict';

  const { esc, safeUrl, fmtDate, toLocalInputValue, toast, openModal, launchConfetti, avatarMarkup, openMemberProfile, copyText } = App.UI;

  // Local view UI filters
  const uiFilter = {
    missionLayout: 'kanban', // kanban | grid
    missionSearch: '',
    missionMember: 'all',
    missionStatus: 'all',
    evidenceStatus: 'all'
  };

  /* ===================================================================
     1. HOME — LANDING PAGE / MISSION START
     =================================================================== */
  function renderHome(container) {
    const s = App.State.get();
    const a = App.State.computeTeamAnalytics();

    container.innerHTML = `
      <section class="hero-overlay" aria-label="Mission Start">
        <div class="hero-kicker">🎮 VIRTUAL COLLEGE LAB • 2026 EDITION</div>
        <h1 class="hero-title">THE IMPOSTER <span aria-hidden="true">🎭</span></h1>
        <div class="hero-triad">
          <span class="text-cyan">FOUR MEMBERS.</span>
          <span class="text-purple">ONE PROJECT.</span>
          <span class="text-red">ZERO GUARANTEES.</span>
        </div>
        <p class="hero-quote">
          "Your mission: Complete the project before the deadline. But beware... someone may be contributing absolutely nothing."
        </p>
        <p class="hero-tagline">Four members. One deadline. Three excuses. One overworked human.</p>

        <div class="hero-cta-row">
          <button type="button" class="btn btn-primary btn-lg" id="hero-start-btn">▶ START MISSION</button>
          <button type="button" class="btn btn-cyan btn-lg" id="hero-story-btn">🎬 WATCH STORY</button>
          <button type="button" class="btn btn-ghost btn-lg" id="hero-howto-btn">? HOW TO PLAY</button>
          <button type="button" class="btn btn-purple btn-lg" id="hero-join-btn">＋ JOIN TEAM</button>
        </div>

        <div class="hero-press-start blink-anim">► PRESS START TO ENTER THE LAB ◄</div>

        <div class="hero-quick-stats">
          <span>SQUAD: <strong class="text-white">${esc(s.team.name)}</strong></span>
          <span>•</span>
          <span>CODE: <strong class="text-green">${esc(s.team.code)}</strong></span>
          <span>•</span>
          <span>TASKS: <strong class="text-cyan">${a.totalCompleted}/${a.totalTasks} VERIFIED</strong></span>
          <span>•</span>
          <span>TRY: <strong class="text-purple">Drag background or click a crew member!</strong></span>
        </div>
      </section>
    `;

    container.querySelector('#hero-start-btn').addEventListener('click', () => {
      if (!App.State.get().loggedInUser) {
        App.Audio.play('click');
        App.Router.setPendingRoute('lobby');
        toast('LOGIN REQUIRED', 'Please log in & choose your character first to enter the lobby!', 'cyan', '🔐');
        App.Router.go('login');
        return;
      }
      App.Audio.play('start');
      App.UI.flashScreen('green');
      App.Router.go('lobby');
    });
    container.querySelector('#hero-story-btn').addEventListener('click', () => {
      App.Router.enterStoryMode();
    });
    container.querySelector('#hero-howto-btn').addEventListener('click', () => {
      App.Audio.play('click');
      openHowToPlayModal();
    });
    container.querySelector('#hero-join-btn').addEventListener('click', () => {
      App.Audio.play('click');
      openJoinTeamModal();
    });
  }

  function openHowToPlayModal() {
    openModal({
      title: 'HOW TO PLAY — SURVIVAL GUIDE',
      wide: true,
      bodyHtml: `
        <p class="text-muted">We don't detect who is lazy. We reveal who is carrying the group project while everyone else is carrying excuses.</p>
        <div class="grid-2" style="gap:12px">
          <div class="stat-tile">
            <span class="stat-label text-cyan">01 • ASSEMBLE SQUAD</span>
            <p style="font-size:13px">Customize your 4 college crewmates in <strong>Team Lobby</strong>, pick personalities, or simulate each player using the top-right <strong>PLAYING AS</strong> switcher.</p>
          </div>
          <div class="stat-tile">
            <span class="stat-label text-green">02 • COMPLETE &amp; VERIFY</span>
            <p style="font-size:13px">Create tasks in <strong>Mission Control</strong> and submit GitHub/Figma/Doc/Screenshot proof in <strong>Proof of Work</strong>. Only <strong>verified</strong> work earns full points.</p>
          </div>
          <div class="stat-tile">
            <span class="stat-label text-red">03 • SURVIVE CHAOS</span>
            <p style="font-size:13px">Trigger random college disasters in <strong>Chaos Mode</strong> and generate sarcastic roasts with the <strong>Excuse Generator</strong>.</p>
          </div>
          <div class="stat-tile">
            <span class="stat-label text-purple">04 • EXPOSE GAPS</span>
            <p style="font-size:13px">Run the scanner in <strong>Investigation Room</strong>, vote, submit delay explanations, unlock <strong>Hall of Fame</strong> certificates &amp; view <strong>Project Wrapped</strong>.</p>
          </div>
        </div>
        <div class="notice-box">
          <strong>Scoring Formula (Zero Click-Farming):</strong> Easy = 10 pts, Medium = 20 pts, Hard = 35 pts, Boss = 50 pts. Verified evidence = 100% credit (+5 peer bonus). Submitted unverified = 30%. Overdue = -5 pts. Online time is NEVER counted.
        </div>
      `,
      footerHtml: `<button type="button" class="btn btn-primary btn-sm" id="htp-go">Enter Lab →</button>`,
      onOpen: (dlg, close) => {
        dlg.querySelector('#htp-go').addEventListener('click', () => {
          close();
          App.Audio.play('start');
          App.Router.go('lobby');
        });
      }
    });
  }

  function openJoinTeamModal() {
    const s = App.State.get();
    openModal({
      title: 'JOIN OR CREATE A SQUAD',
      bodyHtml: `
        <form id="join-team-form" class="form-grid">
          <div class="field">
            <label for="jt-code">Invitation Code (demo: ${esc(s.team.code)})</label>
            <input id="jt-code" class="input" value="${esc(s.team.code)}" placeholder="e.g. IMP-2026" required />
          </div>
          <div class="field">
            <label for="jt-name">Your Display Name (optional join as new/existing)</label>
            <input id="jt-name" class="input" placeholder="e.g. Alex" maxlength="20" />
          </div>
          <div class="field">
            <label for="jt-role">Preferred Personality</label>
            <select id="jt-role" class="select">
              ${Object.values(App.Data.PERSONALITIES).map((p) => `<option value="${p.id}">${p.badge} ${p.label} — "${esc(p.quote)}"</option>`).join('')}
            </select>
          </div>
          <div class="row" style="justify-content:flex-end;margin-top:4px">
            <button type="submit" class="btn btn-primary btn-sm">Join Squad</button>
          </div>
        </form>
      `,
      onOpen: (dlg, close) => {
        dlg.querySelector('#join-team-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const code = dlg.querySelector('#jt-code').value.trim().toUpperCase();
          const name = dlg.querySelector('#jt-name').value.trim();
          const pId = dlg.querySelector('#jt-role').value;
          const st = App.State.get();

          if (code && code !== st.team.code) {
            st.team.code = code;
          }
          if (name) {
            const pDef = App.Data.PERSONALITIES[pId];
            const existing = st.members.find((m) => m.name.toLowerCase() === name.toLowerCase());
            if (existing) {
              st.actingMemberId = existing.id;
            } else {
              const id = App.State.uid('mem');
              st.members.push({
                id,
                name,
                roleTitle: pDef.label.replace('THE ', ''),
                personality: pId,
                avatar: App.Data.AVATARS.find((a) => a.color === pDef.color)?.id || 'hoodie-cyan',
                color: pDef.color,
                status: 'Just joined',
                quote: pDef.quote,
                bio: 'Entered the lab via invite code.',
                deskIndex: st.members.length % 4
              });
              st.actingMemberId = id;
            }
          }
          App.State.save(true);
          App.Lab.syncActors();
          App.Audio.play('complete');
          toast('SQUAD JOINED', `Connected to ${st.team.name} (${st.team.code})`, 'green', '👾');
          close();
          App.Router.go('lobby');
        });
      }
    });
  }

  /* ===================================================================
     2. TEAM LOBBY — ASSEMBLE YOUR SQUAD
     =================================================================== */
  function renderLobby(container) {
    const s = App.State.get();
    const a = App.State.computeTeamAnalytics();

    const cardsHtml = s.members.map((m) => {
      const st = a.memberStats.find((x) => x.member.id === m.id);
      const pDef = App.Data.PERSONALITIES[m.personality] || App.Data.PERSONALITIES.developer;
      const isActing = s.actingMemberId === m.id;
      return `
        <article class="crew-card ${isActing ? 'is-acting' : ''}" data-member-id="${esc(m.id)}" style="--member-color:${esc(m.color)}" tabindex="0" role="button" aria-label="Open ${esc(m.name)} profile">
          <div class="row-between" style="align-items:flex-start">
            <div class="row" style="gap:12px">
              ${avatarMarkup(m)}
              <div>
                <h3 style="font-size:17px;font-weight:700">${esc(m.name)}</h3>
                <div class="chip chip-pixel" style="color:${esc(m.color)};border-color:${esc(m.color)};margin-top:4px">${pDef.badge} ${esc(pDef.label)}</div>
              </div>
            </div>
            ${isActing ? '<span class="chip chip-green">YOU</span>' : ''}
          </div>
          <div class="row" style="justify-content:space-between;font-size:12px">
            <span class="text-muted">${esc(m.roleTitle)}</span>
            <span class="chip chip-purple">${esc(m.status)}</span>
          </div>
          <p class="crew-quote">"${esc(m.quote)}"</p>
          <div class="crew-stats-mini">
            <div><strong class="text-green">${st ? st.netScore : 0}</strong><span>Points</span></div>
            <div><strong class="text-cyan">${st ? `${st.completed}/${st.assigned}` : '0/0'}</strong><span>Verified</span></div>
            <div><strong class="text-red">${st ? st.overdue : 0}</strong><span>Overdue</span></div>
          </div>
          <div class="row-between" style="gap:6px">
            <button type="button" class="btn btn-ghost btn-xs" data-edit-member="${esc(m.id)}">✎ Edit</button>
            <button type="button" class="btn btn-cyan btn-xs" data-play-as="${esc(m.id)}">Act as ${esc(m.name)}</button>
          </div>
        </article>
      `;
    }).join('');

    container.innerHTML = `
      <div class="view-header header-green">
        <div>
          <div class="view-kicker">ROOM 02 • VIRTUAL LAB</div>
          <h1 class="view-title">TEAM LOBBY</h1>
          <p class="view-subtitle">Assemble your squad, customize pixel avatars &amp; personalities, share your invite code, or click any teammate to inspect their record.</p>
        </div>
        <div class="view-actions">
          <button type="button" class="btn btn-ghost btn-sm" id="lobby-edit-team-btn">✎ Edit Team &amp; Project</button>
          <button type="button" class="btn btn-purple btn-sm" id="lobby-join-btn">Join Code</button>
          <button type="button" class="btn btn-primary btn-sm" id="lobby-add-member-btn">＋ Add Member</button>
        </div>
      </div>

      <div class="grid-sidebar" style="margin-bottom:16px">
        <div class="panel panel-glow-cyan">
          <div class="panel-head">
            <h2 class="panel-title">📁 ACTIVE PROJECT BRIEF</h2>
            <span class="chip chip-amber">Deadline: ${esc(fmtDate(s.project.deadline))}</span>
          </div>
          <h3 style="font-size:18px;color:var(--neon-green);margin-bottom:6px">${esc(s.project.name)}</h3>
          <p class="text-muted" style="font-size:13.5px">${esc(s.project.description)}</p>
        </div>

        <div class="panel">
          <div class="panel-head">
            <h2 class="panel-title">🔑 INVITE CODE</h2>
            <button type="button" class="btn btn-ghost btn-xs" id="lobby-regen-code">New Code</button>
          </div>
          <div class="invite-box">
            <span class="invite-code" id="lobby-code-val">${esc(s.team.code)}</span>
            <button type="button" class="btn btn-primary btn-xs" id="lobby-copy-code">Copy</button>
          </div>
          <p class="text-dim" style="font-size:12px;margin-top:10px">Squad: <strong class="text-white">${esc(s.team.name)}</strong> • ${s.members.length} members simulated locally on this device.</p>
        </div>
      </div>

      <div class="grid-4">${cardsHtml}</div>
    `;

    container.querySelector('#lobby-copy-code').addEventListener('click', () => copyText(s.team.code, `Invite code ${s.team.code} copied!`));
    container.querySelector('#lobby-regen-code').addEventListener('click', () => {
      const code = `IMP-${Math.floor(1000 + Math.random() * 8999)}`;
      s.team.code = code;
      App.State.save(true);
      App.Audio.play('click');
      toast('NEW CODE', `Squad invite code updated to ${code}`, 'cyan', '🔑');
    });
    container.querySelector('#lobby-join-btn').addEventListener('click', openJoinTeamModal);
    container.querySelector('#lobby-edit-team-btn').addEventListener('click', openEditTeamModal);
    container.querySelector('#lobby-add-member-btn').addEventListener('click', () => openMemberFormModal(null));

    container.querySelectorAll('.crew-card').forEach((card) => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        App.Audio.play('click');
        openMemberProfile(card.dataset.memberId);
      });
    });
    container.querySelectorAll('[data-edit-member]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        App.Audio.play('click');
        openMemberFormModal(btn.dataset.editMember);
      });
    });
    container.querySelectorAll('[data-play-as]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        App.State.setActingMember(btn.dataset.playAs);
        const m = App.State.getMember(btn.dataset.playAs);
        App.Audio.play('click');
        toast('ACTIVE PLAYER', `You are now playing as ${m.name}`, 'green', '🎮');
      });
    });
  }

  function openEditTeamModal() {
    const s = App.State.get();
    openModal({
      title: 'EDIT TEAM & PROJECT SETTINGS',
      bodyHtml: `
        <form id="edit-team-form" class="form-grid">
          <div class="form-row">
            <div class="field">
              <label for="et-name">Team Name</label>
              <input id="et-name" class="input" value="${esc(s.team.name)}" required />
            </div>
            <div class="field">
              <label for="et-quote">Most Iconic Team Quote</label>
              <input id="et-quote" class="input" value="${esc(s.team.mostIconicQuote)}" />
            </div>
          </div>
          <div class="field">
            <label for="et-proj">Project Name</label>
            <input id="et-proj" class="input" value="${esc(s.project.name)}" required />
          </div>
          <div class="field">
            <label for="et-desc">Project Description</label>
            <textarea id="et-desc" class="textarea">${esc(s.project.description)}</textarea>
          </div>
          <div class="field">
            <label for="et-deadline">Final Deadline</label>
            <input id="et-deadline" type="datetime-local" class="input" value="${esc(toLocalInputValue(s.project.deadline))}" required />
          </div>
          <div class="row" style="justify-content:flex-end">
            <button type="submit" class="btn btn-primary btn-sm">Save Changes</button>
          </div>
        </form>
      `,
      onOpen: (dlg, close) => {
        dlg.querySelector('#edit-team-form').addEventListener('submit', (e) => {
          e.preventDefault();
          s.team.name = dlg.querySelector('#et-name').value.trim() || s.team.name;
          s.team.mostIconicQuote = dlg.querySelector('#et-quote').value.trim() || s.team.mostIconicQuote;
          s.project.name = dlg.querySelector('#et-proj').value.trim() || s.project.name;
          s.project.description = dlg.querySelector('#et-desc').value.trim();
          const dl = dlg.querySelector('#et-deadline').value;
          if (dl) s.project.deadline = new Date(dl).toISOString();
          App.State.save(true);
          App.Audio.play('verify');
          toast('UPDATED', 'Team & project brief saved.', 'green', '💾');
          close();
        });
      }
    });
  }

  function openMemberFormModal(memberId) {
    const s = App.State.get();
    const existing = memberId ? App.State.getMember(memberId) : null;
    const pKey = existing ? existing.personality : 'developer';
    const avKey = existing ? existing.avatar : 'hoodie-cyan';

    openModal({
      title: existing ? `EDIT ${existing.name.toUpperCase()}` : 'ADD NEW TEAM MEMBER',
      bodyHtml: `
        <form id="member-form" class="form-grid">
          <div class="form-row">
            <div class="field">
              <label for="mf-name">Name</label>
              <input id="mf-name" class="input" value="${esc(existing ? existing.name : '')}" placeholder="e.g. Jordan" required maxlength="22" />
            </div>
            <div class="field">
              <label for="mf-role">Role Title</label>
              <input id="mf-role" class="input" value="${esc(existing ? existing.roleTitle : '')}" placeholder="e.g. Backend Wizard" />
            </div>
          </div>
          <div class="form-row">
            <div class="field">
              <label for="mf-personality">Character Personality</label>
              <select id="mf-personality" class="select">
                ${Object.values(App.Data.PERSONALITIES).map((p) => `<option value="${p.id}" ${p.id === pKey ? 'selected' : ''}>${p.badge} ${p.label}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="mf-avatar">Pixel Avatar</label>
              <select id="mf-avatar" class="select">
                ${App.Data.AVATARS.map((a) => `<option value="${a.id}" ${a.id === avKey ? 'selected' : ''}>${a.label}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="field">
            <label for="mf-status">Status Badge</label>
            <input id="mf-status" class="input" value="${esc(existing ? existing.status : 'Online')}" />
          </div>
          <div class="field">
            <label for="mf-quote">Catchphrase</label>
            <input id="mf-quote" class="input" value="${esc(existing ? existing.quote : App.Data.PERSONALITIES.developer.quote)}" />
          </div>
          <div class="field">
            <label for="mf-bio">Short Bio</label>
            <input id="mf-bio" class="input" value="${esc(existing ? existing.bio : '')}" placeholder="Powered by midnight chai." />
          </div>
          <div class="row-between" style="margin-top:6px">
            ${existing && s.members.length > 2 ? `<button type="button" class="btn btn-danger btn-xs" id="mf-delete">Remove Member</button>` : '<span></span>'}
            <button type="submit" class="btn btn-primary btn-sm">${existing ? 'Save Member' : 'Add to Squad'}</button>
          </div>
        </form>
      `,
      onOpen: (dlg, close) => {
        const pSel = dlg.querySelector('#mf-personality');
        const qInp = dlg.querySelector('#mf-quote');
        if (!existing) {
          pSel.addEventListener('change', () => {
            qInp.value = App.Data.PERSONALITIES[pSel.value].quote;
          });
        }
        const delBtn = dlg.querySelector('#mf-delete');
        if (delBtn) {
          delBtn.addEventListener('click', () => {
            s.members = s.members.filter((m) => m.id !== existing.id);
            const fallback = s.members[0].id;
            s.tasks.forEach((t) => { if (t.assigneeId === existing.id) t.assigneeId = fallback; });
            if (s.actingMemberId === existing.id) s.actingMemberId = fallback;
            App.State.save(true);
            App.Lab.syncActors();
            toast('REMOVED', `${existing.name} left the squad.`, 'red', '👋');
            close();
          });
        }
        dlg.querySelector('#member-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const name = dlg.querySelector('#mf-name').value.trim();
          const pId = pSel.value;
          const avId = dlg.querySelector('#mf-avatar').value;
          const avObj = App.Data.AVATARS.find((a) => a.id === avId) || App.Data.AVATARS[0];
          const data = {
            name,
            roleTitle: dlg.querySelector('#mf-role').value.trim() || App.Data.PERSONALITIES[pId].label,
            personality: pId,
            avatar: avId,
            color: avObj.color,
            status: dlg.querySelector('#mf-status').value.trim() || 'Online',
            quote: qInp.value.trim() || App.Data.PERSONALITIES[pId].quote,
            bio: dlg.querySelector('#mf-bio').value.trim() || 'Ready to ship (allegedly).'
          };
          if (existing) {
            Object.assign(existing, data);
          } else {
            s.members.push({ id: App.State.uid('mem'), ...data, deskIndex: s.members.length % 4 });
          }
          App.State.save(true);
          App.Lab.syncActors();
          App.Audio.play('complete');
          toast(existing ? 'SAVED' : 'RECRUITED', `${name} is ready in the lab!`, 'green', '👾');
          close();
        });
      }
    });
  }

  /* ===================================================================
     3. MISSION CONTROL — INTERACTIVE TASK BOARD
     =================================================================== */
  function renderMission(container) {
    const s = App.State.get();
    const filtered = s.tasks.filter((t) => {
      if (uiFilter.missionMember !== 'all' && t.assigneeId !== uiFilter.missionMember) return false;
      if (uiFilter.missionStatus !== 'all' && t.status !== uiFilter.missionStatus) return false;
      if (uiFilter.missionSearch) {
        const q = uiFilter.missionSearch.toLowerCase();
        if (!t.title.toLowerCase().includes(q) && !t.description.toLowerCase().includes(q)) return false;
      }
      return true;
    });

    const verifiedCount = s.tasks.filter((t) => t.status === 'Verified').length;
    const overdueCount = s.tasks.filter((t) => App.State.isTaskOverdue(t)).length;
    const pctDone = s.tasks.length ? Math.round((verifiedCount / s.tasks.length) * 100) : 0;

    function buildTaskCard(t) {
      const m = App.State.getMember(t.assigneeId);
      const sm = App.Data.STATUS_META[t.status] || App.Data.STATUS_META.Pending;
      const pm = App.Data.PRIORITY_META[t.priority] || App.Data.PRIORITY_META.Medium;
      const pts = App.Data.DIFFICULTY_POINTS[t.difficulty] || 15;
      const overdue = App.State.isTaskOverdue(t);

      return `
        <article class="task-card" style="--task-color:${esc(sm.color)}">
          <div class="row-between" style="align-items:flex-start;gap:6px">
            <h3 class="task-title">${esc(t.title)}</h3>
            <span class="chip ${pm.chip}" style="font-size:10px">${esc(t.priority)}</span>
          </div>
          <p class="task-desc">${esc(t.description)}</p>
          <div class="task-meta">
            <span class="chip chip-pixel" style="color:${esc(m ? m.color : '#fff')};border-color:${esc(m ? m.color : '#fff')}">${esc(m ? m.name : 'Unassigned')}</span>
            <span class="chip chip-purple">${esc(t.difficulty)} • ${pts}pt</span>
            ${overdue ? '<span class="chip chip-red">OVERDUE</span>' : ''}
          </div>
          <div>
            <div class="row-between" style="font-size:11px;color:var(--muted);margin-bottom:4px">
              <span>Progress: ${t.progress}%</span>
              <span>Due ${esc(fmtDate(t.deadline))}</span>
            </div>
            <div class="progress"><div class="progress-fill ${overdue ? 'is-red' : t.status === 'Submitted' ? 'is-amber' : ''}" style="width:${t.progress}%"></div></div>
          </div>
          <div class="task-card-actions">
            <select class="select" style="padding:4px 6px;font-size:11px;flex:1;min-width:105px" data-task-status="${esc(t.id)}" aria-label="Change status for ${esc(t.title)}">
              ${App.Data.STATUS_LIST.map((st) => `<option value="${st}" ${st === t.status ? 'selected' : ''}>${st}</option>`).join('')}
            </select>
            <button type="button" class="btn btn-ghost btn-xs" data-edit-task="${esc(t.id)}">✎</button>
            <button type="button" class="btn btn-cyan btn-xs" data-proof-task="${esc(t.id)}" title="Submit Proof of Work">Proof</button>
          </div>
        </article>
      `;
    }

    let boardHtml = '';
    if (uiFilter.missionLayout === 'kanban') {
      boardHtml = `<div class="kanban-board">${App.Data.STATUS_LIST.map((st) => {
        const colTasks = filtered.filter((t) => t.status === st);
        const colColor = App.Data.STATUS_META[st].color;
        return `
          <div class="kanban-col" style="--col-color:${colColor}">
            <div class="kanban-col-head">
              <span>${st.toUpperCase()}</span>
              <span class="chip" style="font-size:10px">${colTasks.length}</span>
            </div>
            ${colTasks.length ? colTasks.map(buildTaskCard).join('') : '<div class="text-dim" style="font-size:12px;text-align:center;padding:18px 6px">No tasks here</div>'}
          </div>
        `;
      }).join('')}</div>`;
    } else {
      boardHtml = filtered.length
        ? `<div class="grid-3">${filtered.map(buildTaskCard).join('')}</div>`
        : `<div class="empty-state">No tasks match your current filters.</div>`;
    }

    container.innerHTML = `
      <div class="view-header">
        <div>
          <div class="view-kicker">ROOM 03 • TASK OPERATIONS</div>
          <h1 class="view-title">MISSION CONTROL</h1>
          <p class="view-subtitle"><strong>${esc(s.project.name)}</strong> — Assign tasks, track progress, update deadlines, and reassign unfinished work.</p>
        </div>
        <div class="view-actions">
          <button type="button" class="btn btn-ghost btn-sm" id="mc-edit-proj-btn">Edit Project</button>
          <button type="button" class="btn btn-primary btn-sm" id="mc-add-task-btn">＋ New Mission</button>
        </div>
      </div>

      <div class="grid-4" style="margin-bottom:14px">
        <div class="stat-tile"><span class="stat-label">TOTAL TASKS</span><strong class="stat-value">${s.tasks.length}</strong><span class="stat-note">Active sprint</span></div>
        <div class="stat-tile"><span class="stat-label">VERIFIED</span><strong class="stat-value text-green">${verifiedCount}</strong><span class="stat-note">${pctDone}% mission cleared</span></div>
        <div class="stat-tile"><span class="stat-label">OVERDUE</span><strong class="stat-value text-red">${overdueCount}</strong><span class="stat-note">Needs reassignment?</span></div>
        <div class="stat-tile"><span class="stat-label">COMPLETION</span><div class="progress" style="margin-top:8px"><div class="progress-fill" style="width:${pctDone}%"></div></div><span class="stat-note">${pctDone}% of all tasks verified</span></div>
      </div>

      <div class="panel" style="margin-bottom:14px;padding:12px 14px">
        <div class="row-between">
          <div class="row" style="flex:1;min-width:220px">
            <input id="mc-search" class="input" style="max-width:240px" placeholder="Search tasks..." value="${esc(uiFilter.missionSearch)}" />
            <select id="mc-filter-member" class="select" style="max-width:170px" aria-label="Filter by member">
              <option value="all">All members</option>
              ${s.members.map((m) => `<option value="${esc(m.id)}" ${uiFilter.missionMember === m.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}
            </select>
            <select id="mc-filter-status" class="select" style="max-width:160px" aria-label="Filter by status">
              <option value="all">All statuses</option>
              ${App.Data.STATUS_LIST.map((st) => `<option value="${st}" ${uiFilter.missionStatus === st ? 'selected' : ''}>${st}</option>`).join('')}
            </select>
          </div>
          <div class="tab-group">
            <button type="button" class="tab-btn ${uiFilter.missionLayout === 'kanban' ? 'active' : ''}" data-layout="kanban">Board</button>
            <button type="button" class="tab-btn ${uiFilter.missionLayout === 'grid' ? 'active' : ''}" data-layout="grid">Grid</button>
          </div>
        </div>
      </div>

      ${boardHtml}
    `;

    container.querySelector('#mc-add-task-btn').addEventListener('click', () => openTaskModal(null));
    container.querySelector('#mc-edit-proj-btn').addEventListener('click', openEditTeamModal);
    container.querySelector('#mc-search').addEventListener('input', (e) => {
      uiFilter.missionSearch = e.target.value;
      renderMission(container);
      const inp = container.querySelector('#mc-search');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    });
    container.querySelector('#mc-filter-member').addEventListener('change', (e) => {
      uiFilter.missionMember = e.target.value;
      renderMission(container);
    });
    container.querySelector('#mc-filter-status').addEventListener('change', (e) => {
      uiFilter.missionStatus = e.target.value;
      renderMission(container);
    });
    container.querySelectorAll('[data-layout]').forEach((b) => {
      b.addEventListener('click', () => {
        uiFilter.missionLayout = b.dataset.layout;
        App.Audio.play('click');
        renderMission(container);
      });
    });

    container.querySelectorAll('[data-task-status]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const task = s.tasks.find((x) => x.id === sel.dataset.taskStatus);
        if (!task) return;
        const prev = task.status;
        task.status = sel.value;
        if (task.status === 'Verified') {
          task.progress = 100;
          task.completedAt = new Date().toISOString();
          task.peerConfirmed = true;
          if (prev !== 'Verified') {
            const pts = App.Data.DIFFICULTY_POINTS[task.difficulty] || 15;
            App.State.recordActivity(task.assigneeId, pts);
            App.State.addXP(pts + 15);
            App.Audio.play('complete');
            App.Lab.celebrateAll('DONE!');
            launchConfetti(85);
            toast('MISSION VERIFIED', `"${task.title}" cleared! +${pts + 15} Team XP`, 'green', '🎉');
          }
        } else if (task.status === 'Submitted') {
          task.progress = Math.max(task.progress, 90);
          App.Audio.play('verify');
        } else if (task.status === 'In Progress') {
          task.progress = Math.max(task.progress, 25);
          App.Audio.play('click');
        } else {
          App.Audio.play('click');
        }
        App.State.save(true);
      });
    });

    container.querySelectorAll('[data-edit-task]').forEach((b) => {
      b.addEventListener('click', () => openTaskModal(b.dataset.editTask));
    });
    container.querySelectorAll('[data-proof-task]').forEach((b) => {
      b.addEventListener('click', () => openSubmitEvidenceModal(b.dataset.proofTask));
    });
  }

  function openTaskModal(taskId) {
    const s = App.State.get();
    const existing = taskId ? s.tasks.find((t) => t.id === taskId) : null;
    openModal({
      title: existing ? 'EDIT / REASSIGN MISSION' : 'CREATE NEW MISSION',
      bodyHtml: `
        <form id="task-form" class="form-grid">
          <div class="field">
            <label for="tf-title">Mission Title</label>
            <input id="tf-title" class="input" value="${esc(existing ? existing.title : '')}" placeholder="e.g. Deploy backend & run smoke tests" required />
          </div>
          <div class="field">
            <label for="tf-desc">Description</label>
            <textarea id="tf-desc" class="textarea" placeholder="What counts as done?">${esc(existing ? existing.description : '')}</textarea>
          </div>
          <div class="form-row">
            <div class="field">
              <label for="tf-assignee">Assign To (or reassign)</label>
              <select id="tf-assignee" class="select">
                ${s.members.map((m) => `<option value="${esc(m.id)}" ${existing && existing.assigneeId === m.id ? 'selected' : ''}>${esc(m.name)} (${esc(m.roleTitle)})</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="tf-status">Status</label>
              <select id="tf-status" class="select">
                ${App.Data.STATUS_LIST.map((st) => `<option value="${st}" ${existing && existing.status === st ? 'selected' : ''}>${st}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="field">
              <label for="tf-diff">Difficulty (Weight)</label>
              <select id="tf-diff" class="select">
                ${Object.entries(App.Data.DIFFICULTY_POINTS).map(([d, pts]) => `<option value="${d}" ${existing && existing.difficulty === d ? 'selected' : ''}>${d} (${pts} pts)</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="tf-prio">Priority</label>
              <select id="tf-prio" class="select">
                ${['Low', 'Medium', 'High', 'Critical'].map((p) => `<option value="${p}" ${existing && existing.priority === p ? 'selected' : ''}>${p}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="field">
              <label for="tf-deadline">Deadline</label>
              <input id="tf-deadline" type="datetime-local" class="input" value="${esc(toLocalInputValue(existing ? existing.deadline : s.project.deadline))}" />
            </div>
            <div class="field">
              <label for="tf-progress">Progress: <span id="tf-prog-lbl">${existing ? existing.progress : 0}%</span></label>
              <input id="tf-progress" type="range" min="0" max="100" step="5" value="${existing ? existing.progress : 0}" />
            </div>
          </div>
          <div class="row-between" style="margin-top:6px">
            ${existing ? `<button type="button" class="btn btn-danger btn-xs" id="tf-delete">Delete Task</button>` : '<span></span>'}
            <button type="submit" class="btn btn-primary btn-sm">${existing ? 'Save Mission' : 'Create Mission'}</button>
          </div>
        </form>
      `,
      onOpen: (dlg, close) => {
        const range = dlg.querySelector('#tf-progress');
        const lbl = dlg.querySelector('#tf-prog-lbl');
        range.addEventListener('input', () => { lbl.textContent = `${range.value}%`; });

        const delBtn = dlg.querySelector('#tf-delete');
        if (delBtn) {
          delBtn.addEventListener('click', () => {
            s.tasks = s.tasks.filter((t) => t.id !== existing.id);
            App.State.save(true);
            toast('DELETED', `"${existing.title}" removed.`, 'red', '🗑️');
            close();
          });
        }

        dlg.querySelector('#task-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const dlVal = dlg.querySelector('#tf-deadline').value;
          const payload = {
            title: dlg.querySelector('#tf-title').value.trim(),
            description: dlg.querySelector('#tf-desc').value.trim(),
            assigneeId: dlg.querySelector('#tf-assignee').value,
            status: dlg.querySelector('#tf-status').value,
            difficulty: dlg.querySelector('#tf-diff').value,
            priority: dlg.querySelector('#tf-prio').value,
            deadline: dlVal ? new Date(dlVal).toISOString() : s.project.deadline,
            progress: Number(range.value)
          };
          if (existing) {
            const wasVerified = existing.status === 'Verified';
            Object.assign(existing, payload);
            if (payload.status === 'Verified' && !wasVerified) {
              existing.progress = 100;
              existing.completedAt = new Date().toISOString();
              existing.peerConfirmed = true;
              App.State.addXP(30);
              launchConfetti(60);
              App.Audio.play('complete');
            } else {
              App.Audio.play('click');
            }
            toast('UPDATED', `"${payload.title}" updated.`, 'cyan', '🎯');
          } else {
            s.tasks.unshift({
              id: App.State.uid('t'),
              ...payload,
              peerConfirmed: payload.status === 'Verified',
              createdAt: new Date().toISOString(),
              completedAt: payload.status === 'Verified' ? new Date().toISOString() : null
            });
            App.State.addXP(10);
            App.Audio.play('verify');
            toast('MISSION ADDED', `"${payload.title}" assigned! +10 XP`, 'green', '🚀');
          }
          App.State.save(true);
          close();
        });
      }
    });
  }

  /* ===================================================================
     4. PROOF OF WORK — EVIDENCE ROOM
     =================================================================== */
  function renderEvidence(container) {
    const s = App.State.get();
    const acting = App.State.getActingMember();
    const list = s.evidences.filter((e) => uiFilter.evidenceStatus === 'all' || e.status === uiFilter.evidenceStatus);

    const cards = list.length ? list.map((ev) => {
      const m = App.State.getMember(ev.memberId);
      const task = s.tasks.find((t) => t.id === ev.taskId);
      const chipClass = ev.status === 'Approved' ? 'chip-green' : ev.status === 'Rejected' ? 'chip-red' : 'chip-amber';
      const reviewsHtml = ev.reviews.map((r) => {
        const rev = App.State.getMember(r.reviewerId);
        return `<div class="review-note">
          <strong class="${r.decision === 'Approved' ? 'text-green' : 'text-red'}">${esc(r.decision)}</strong> by <strong>${esc(rev ? rev.name : 'Peer')}</strong>:
          "${esc(r.comment)}"
        </div>`;
      }).join('');

      return `
        <article class="evidence-card">
          <div class="row-between" style="align-items:flex-start">
            <div>
              <div class="row" style="gap:6px;margin-bottom:5px">
                <span class="chip chip-cyan">${esc(ev.type)}</span>
                <span class="chip ${chipClass}">${esc(ev.status)}</span>
              </div>
              <h3 style="font-size:15px;font-weight:700">${esc(ev.title)}</h3>
              <div class="text-dim" style="font-size:12px">By <strong style="color:${esc(m ? m.color : '#fff')}">${esc(m ? m.name : 'Unknown')}</strong> • Task: ${esc(task ? task.title : 'General')}</div>
            </div>
            <span class="text-dim" style="font-size:11px">${esc(fmtDate(ev.createdAt))}</span>
          </div>

          ${ev.previewDataUrl ? `<img class="evidence-thumb" src="${ev.previewDataUrl}" alt="Uploaded screenshot for ${esc(ev.title)}" />` : ''}
          ${ev.notes ? `<p class="text-muted" style="font-size:13px">${esc(ev.notes)}</p>` : ''}

          <div class="row" style="font-size:12.5px">
            ${ev.url ? `<a href="${esc(safeUrl(ev.url))}" target="_blank" rel="noopener noreferrer">↗ Open Link</a>` : ''}
            ${ev.fileName ? `<span class="chip chip-purple">📎 ${esc(ev.fileName)}</span>` : ''}
          </div>

          ${reviewsHtml}

          <div class="row-between" style="padding-top:8px;border-top:1px solid rgba(255,255,255,0.08)">
            <span class="text-dim" style="font-size:11px">Reviewing as <strong class="text-cyan">${esc(acting.name)}</strong></span>
            <div class="row" style="gap:6px">
              <button type="button" class="btn btn-primary btn-xs" data-review-ev="${esc(ev.id)}" data-decision="Approved">✓ Approve</button>
              <button type="button" class="btn btn-danger btn-xs" data-review-ev="${esc(ev.id)}" data-decision="Rejected">✕ Reject</button>
            </div>
          </div>
        </article>
      `;
    }).join('') : `<div class="empty-state">No evidence submissions match this filter. Submit your first proof!</div>`;

    container.innerHTML = `
      <div class="view-header header-purple">
        <div>
          <div class="view-kicker">ROOM 05 • VERIFICATION ARCHIVE</div>
          <h1 class="view-title">PROOF OF WORK</h1>
          <p class="view-subtitle">Submit files, screenshots, GitHub, Figma, or document links. Only peer-verified work awards full contribution points.</p>
        </div>
        <div class="view-actions">
          <button type="button" class="btn btn-primary btn-sm" id="ev-submit-btn">＋ Submit Evidence</button>
        </div>
      </div>

      <div class="row-between" style="margin-bottom:14px">
        <div class="tab-group">
          ${['all', 'Pending', 'Approved', 'Rejected'].map((st) => `
            <button type="button" class="tab-btn ${uiFilter.evidenceStatus === st ? 'active' : ''}" data-ev-filter="${st}">${st === 'all' ? 'All Proofs' : st}</button>
          `).join('')}
        </div>
        <span class="chip chip-green">Only Approved work receives 100% task credit</span>
      </div>

      <div class="grid-2">${cards}</div>
    `;

    container.querySelector('#ev-submit-btn').addEventListener('click', () => openSubmitEvidenceModal(null));
    container.querySelectorAll('[data-ev-filter]').forEach((b) => {
      b.addEventListener('click', () => {
        uiFilter.evidenceStatus = b.dataset.evFilter;
        App.Audio.play('click');
        renderEvidence(container);
      });
    });
    container.querySelectorAll('[data-review-ev]').forEach((b) => {
      b.addEventListener('click', () => openReviewModal(b.dataset.reviewEv, b.dataset.decision));
    });
  }

  function openSubmitEvidenceModal(defaultTaskId) {
    const s = App.State.get();
    const acting = App.State.getActingMember();
    let uploadedDataUrl = '';
    let uploadedFileName = '';

    openModal({
      title: 'SUBMIT PROOF OF WORK',
      bodyHtml: `
        <form id="ev-form" class="form-grid">
          <div class="form-row">
            <div class="field">
              <label for="ef-member">Submitted By</label>
              <select id="ef-member" class="select">
                ${s.members.map((m) => `<option value="${esc(m.id)}" ${m.id === acting.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="ef-type">Evidence Type</label>
              <select id="ef-type" class="select">
                <option value="GitHub">GitHub Repo / PR</option>
                <option value="Figma">Figma Design</option>
                <option value="Document">Document / Deck</option>
                <option value="Screenshot">Screenshot / Image</option>
                <option value="File">File Upload</option>
              </select>
            </div>
          </div>
          <div class="field">
            <label for="ef-task">Linked Task</label>
            <select id="ef-task" class="select">
              ${s.tasks.map((t) => `<option value="${esc(t.id)}" ${defaultTaskId === t.id ? 'selected' : ''}>${esc(t.title)} (${esc(t.status)})</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="ef-title">Submission Title</label>
            <input id="ef-title" class="input" placeholder="e.g. PR #21 — Fixed responsive nav & added tests" required />
          </div>
          <div class="field">
            <label for="ef-url">Link URL (GitHub, Figma, Google Doc...)</label>
            <input id="ef-url" class="input" placeholder="https://github.com/..." />
          </div>
          <div class="field">
            <label for="ef-file">Upload File or Screenshot (optional)</label>
            <input id="ef-file" type="file" class="input" />
            <div id="ef-file-preview" class="text-dim" style="font-size:12px"></div>
          </div>
          <div class="field">
            <label for="ef-notes">Summary Notes</label>
            <textarea id="ef-notes" class="textarea" placeholder="Explain what was built or tested..."></textarea>
          </div>
          <div class="row" style="justify-content:flex-end">
            <button type="submit" class="btn btn-primary btn-sm">Upload to Evidence Room</button>
          </div>
        </form>
      `,
      onOpen: (dlg, close) => {
        dlg.querySelector('#ef-file').addEventListener('change', (e) => {
          const file = e.target.files && e.target.files[0];
          const prevEl = dlg.querySelector('#ef-file-preview');
          if (!file) return;
          uploadedFileName = file.name;
          if (file.type.startsWith('image/') && file.size < 450000) {
            const reader = new FileReader();
            reader.onload = () => {
              uploadedDataUrl = reader.result;
              prevEl.innerHTML = `Attached image: <strong>${esc(file.name)}</strong>`;
            };
            reader.readAsDataURL(file);
          } else {
            prevEl.innerHTML = `Attached file metadata: <strong>${esc(file.name)}</strong> (${Math.round(file.size / 1024)} KB)`;
          }
        });

        dlg.querySelector('#ev-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const taskId = dlg.querySelector('#ef-task').value;
          const memberId = dlg.querySelector('#ef-member').value;
          s.evidences.unshift({
            id: App.State.uid('ev'),
            taskId,
            memberId,
            type: dlg.querySelector('#ef-type').value,
            title: dlg.querySelector('#ef-title').value.trim(),
            url: dlg.querySelector('#ef-url').value.trim(),
            fileName: uploadedFileName,
            previewDataUrl: uploadedDataUrl,
            notes: dlg.querySelector('#ef-notes').value.trim(),
            status: 'Pending',
            createdAt: new Date().toISOString(),
            reviews: []
          });
          const task = s.tasks.find((t) => t.id === taskId);
          if (task && task.status !== 'Verified') {
            task.status = 'Submitted';
            task.progress = Math.max(task.progress, 85);
          }
          App.State.addXP(15);
          App.State.save(true);
          App.Audio.play('verify');
          toast('EVIDENCE LOGGED', 'Submission awaits peer verification! +15 XP', 'cyan', '📁');
          close();
          App.Router.go('evidence');
        });
      }
    });
  }

  function openReviewModal(evId, decision) {
    const s = App.State.get();
    const ev = s.evidences.find((x) => x.id === evId);
    const acting = App.State.getActingMember();
    if (!ev) return;

    openModal({
      title: `${decision.toUpperCase()} SUBMISSION`,
      danger: decision === 'Rejected',
      bodyHtml: `
        <p style="font-size:13.5px">Reviewing <strong>${esc(ev.title)}</strong> as <strong class="text-cyan">${esc(acting.name)}</strong>.</p>
        <form id="rev-form" class="form-grid">
          <div class="field">
            <label for="rv-comment">Review Comment</label>
            <textarea id="rv-comment" class="textarea" placeholder="${decision === 'Approved' ? 'Looks solid, verified!' : 'Missing actual content / broken link...'}" required></textarea>
          </div>
          <div class="row" style="justify-content:flex-end">
            <button type="submit" class="btn ${decision === 'Approved' ? 'btn-primary' : 'btn-danger'} btn-sm">Confirm ${decision}</button>
          </div>
        </form>
      `,
      onOpen: (dlg, close) => {
        dlg.querySelector('#rev-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const comment = dlg.querySelector('#rv-comment').value.trim();
          ev.status = decision;
          ev.reviews.push({
            reviewerId: acting.id,
            decision,
            comment,
            at: new Date().toISOString()
          });
          const task = s.tasks.find((t) => t.id === ev.taskId);
          if (task) {
            if (decision === 'Approved') {
              task.status = 'Verified';
              task.progress = 100;
              task.peerConfirmed = true;
              task.completedAt = new Date().toISOString();
              const pts = App.Data.DIFFICULTY_POINTS[task.difficulty] || 15;
              App.State.recordActivity(ev.memberId, pts);
              App.State.addXP(pts + 20);
              App.Audio.play('complete');
              App.Lab.celebrateAll('VERIFIED!');
              launchConfetti(80);
              toast('WORK VERIFIED', `Full ${pts} pts + peer bonus awarded!`, 'green', '✅');
            } else {
              task.status = 'In Progress';
              task.peerConfirmed = false;
              App.Audio.play('reject');
              App.UI.shakeScreen();
              toast('PROOF REJECTED', 'Returned to creator for revision.', 'red', '❌');
            }
          }
          App.State.save(true);
          close();
        });
      }
    });
  }

  /* ===================================================================
     0. LOGIN & CHARACTER SELECTION
     =================================================================== */
  function renderLogin(container) {
    const s = App.State.get();
    const saved = s.loggedInUser || {};
    let selectedPersonality = saved.personality || 'developer';
    let selectedAvatar = saved.avatar || 'hoodie-cyan';

    const avatarChoices = [
      { avatarId: 'hoodie-cyan', personality: 'developer', label: 'Lead Coder', color: '#52E5FF' },
      { avatarId: 'beret-purple', personality: 'designer', label: 'UI Designer', color: '#A78BFA' },
      { avatarId: 'ghost-green', personality: 'ghost', label: 'Stealth Ghost', color: '#B7FF70' },
      { avatarId: 'ceo-red', personality: 'ceo', label: 'Squad CEO', color: '#FF5C70' },
      { avatarId: 'glasses-amber', personality: 'developer', label: 'Caffeine Nerd', color: '#FFD166' },
      { avatarId: 'beanie-pink', personality: 'designer', label: 'Night Owl', color: '#FF8AD8' }
    ];

    container.innerHTML = `
      <section class="login-card" aria-label="Player Login and Character Selection">
        <div class="row-between" style="margin-bottom:14px">
          <div>
            <div class="view-kicker" style="margin-bottom:4px">CAMPUS_LAB_OS • PLAYER LOGIN</div>
            <h1 class="view-title" style="font-size:clamp(16px,2.8vw,22px)">THE IMPOSTER 🎭 — LOGIN &amp; PICK CHARACTER</h1>
          </div>
          <div class="row" style="gap:6px">
            ${s.loggedInUser ? `<button type="button" class="btn btn-danger btn-xs" id="login-logout-btn">Logout (${esc(s.loggedInUser.name)})</button>` : ''}
            <button type="button" class="btn btn-ghost btn-xs" id="login-back-home">← Mission Start</button>
          </div>
        </div>

        <form id="login-form" class="grid-2" style="gap:20px;align-items:start">
          <div class="stack" style="gap:12px">
            <button type="button" id="google-login-btn" class="google-btn">
              <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="" aria-hidden="true" />
              <span>Continue with Google</span>
            </button>

            <div class="auth-divider">OR ENTER DETAILS</div>

            <div class="field">
              <label for="lg-name">Your Name *</label>
              <input id="lg-name" class="input" value="${esc(saved.name || '')}" placeholder="e.g. Alex" required maxlength="22" />
            </div>
            <div class="form-row">
              <div class="field">
                <label for="lg-email">College Email / ID</label>
                <input id="lg-email" class="input" value="${esc(saved.email || '')}" placeholder="alex@college.edu" />
              </div>
              <div class="field">
                <label for="lg-code">Squad Invite Code</label>
                <input id="lg-code" class="input" value="${esc(s.team.code)}" placeholder="IMP-2026" />
              </div>
            </div>
            <div class="form-row">
              <div class="field">
                <label for="lg-role">Role Title</label>
                <input id="lg-role" class="input" value="${esc(saved.roleTitle || 'Full-Stack Survivor')}" placeholder="e.g. Backend Dev" />
              </div>
              <div class="field">
                <label for="lg-personality">Personality Type</label>
                <select id="lg-personality" class="select">
                  ${Object.values(App.Data.PERSONALITIES).map((p) => `
                    <option value="${p.id}" ${p.id === selectedPersonality ? 'selected' : ''}>${p.badge} ${p.label}</option>
                  `).join('')}
                </select>
              </div>
            </div>
            <div class="field">
              <label for="lg-quote">Your Catchphrase</label>
              <input id="lg-quote" class="input" value="${esc(saved.quote || App.Data.PERSONALITIES[selectedPersonality].quote)}" />
            </div>
          </div>

          <div class="stack" style="gap:10px">
            <label style="font-family:var(--font-pixel);font-size:8px;color:var(--cyan);text-transform:uppercase">Choose Your Character</label>
            <div class="char-picker-grid" id="char-picker-grid">
              ${avatarChoices.map((ch) => `
                <button type="button" class="char-pick-item ${ch.avatarId === selectedAvatar ? 'is-selected' : ''}" data-pick-avatar="${ch.avatarId}" data-pick-pers="${ch.personality}" data-pick-color="${ch.color}">
                  <canvas width="72" height="72" data-preview-avatar="${ch.avatarId}" data-preview-pers="${ch.personality}" data-preview-color="${ch.color}"></canvas>
                  <span class="char-pick-name">${esc(ch.label)}</span>
                </button>
              `).join('')}
            </div>

            <div class="row-between" style="margin-top:6px;gap:10px">
              <span class="text-muted" style="font-size:12px">Or quick-login as:
                ${s.members.slice(0, 4).map((m) => `<button type="button" class="btn btn-ghost btn-xs" style="margin:2px;border-color:${esc(m.color)}" data-quick-login="${esc(m.id)}">${esc(m.name)}</button>`).join('')}
              </span>
            </div>

            <button type="submit" class="btn btn-primary btn-lg btn-block" style="margin-top:4px">▶ LOGIN &amp; ENTER LOBBY</button>
          </div>
        </form>
      </section>
    `;

    // Render live clay-3D cartoon previews on each character button
    const paintPreviews = () => {
      if (!App.Lab || !App.Lab.drawCharacterPreview) return;
      container.querySelectorAll('canvas[data-preview-avatar]').forEach((cv) => {
        App.Lab.drawCharacterPreview(cv, cv.dataset.previewPers, cv.dataset.previewAvatar, cv.dataset.previewColor);
      });
    };
    paintPreviews();

    const pSel = container.querySelector('#lg-personality');
    const qInp = container.querySelector('#lg-quote');

    container.querySelectorAll('[data-pick-avatar]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedAvatar = btn.dataset.pickAvatar;
        selectedPersonality = btn.dataset.pickPers;
        pSel.value = selectedPersonality;
        qInp.value = App.Data.PERSONALITIES[selectedPersonality].quote;
        container.querySelectorAll('[data-pick-avatar]').forEach((b) => b.classList.remove('is-selected'));
        btn.classList.add('is-selected');
        App.Audio.play('click');
      });
    });

    pSel.addEventListener('change', () => {
      selectedPersonality = pSel.value;
      qInp.value = App.Data.PERSONALITIES[selectedPersonality].quote;
    });

    container.querySelector('#login-back-home').addEventListener('click', () => {
      App.Audio.play('click');
      App.Router.go('home');
    });

    const logoutBtn = container.querySelector('#login-logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', async () => {
        s.loggedInUser = null;
        App.State.save(true);
        if (window.signOutSupabase) await window.signOutSupabase();
        App.Audio.play('click');
        toast('LOGGED OUT', 'Signed out of the lab.', 'cyan', '👋');
        renderLogin(container);
      });
    }

    // Google OAuth Sign-In button
    const googleBtn = container.querySelector('#google-login-btn');
    googleBtn.addEventListener('click', async () => {
      if (typeof window.signInWithGoogle !== 'function') {
        toast('AUTH ERROR', 'Supabase auth module is not loaded.', 'red', '⚠️');
        return;
      }
      googleBtn.disabled = true;
      googleBtn.querySelector('span').textContent = 'Connecting to Google...';
      App.Audio.play('click');

      const pendingPrefs = {
        personality: selectedPersonality,
        avatar: selectedAvatar,
        roleTitle: container.querySelector('#lg-role').value.trim(),
        quote: qInp.value.trim(),
        teamCode: container.querySelector('#lg-code').value.trim().toUpperCase(),
        nextRoute: App.Router.getPendingRoute() || 'lobby'
      };
      const { error } = await window.signInWithGoogle(pendingPrefs);
      if (error) {
        googleBtn.disabled = false;
        googleBtn.querySelector('span').textContent = 'Continue with Google';
        toast('GOOGLE SIGN-IN FAILED', error.message || 'Could not start Google login.', 'red', '⚠️');
      }
    });

    container.querySelectorAll('[data-quick-login]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const m = App.State.getMember(btn.dataset.quickLogin);
        if (!m) return;
        s.actingMemberId = m.id;
        s.loggedInUser = { name: m.name, memberId: m.id, personality: m.personality, avatar: m.avatar };
        App.State.save(true);
        App.Audio.play('start');
        App.UI.flashScreen('green');
        toast('WELCOME BACK', `Logged in as ${m.name}!`, 'green', '🎭');
        const dest = App.Router.consumePendingRoute() || 'lobby';
        App.Router.go(dest);
      });
    });

    container.querySelector('#login-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = container.querySelector('#lg-name').value.trim();
      if (!name) return;
      const email = container.querySelector('#lg-email').value.trim();
      const code = container.querySelector('#lg-code').value.trim().toUpperCase();
      const roleTitle = container.querySelector('#lg-role').value.trim() || App.Data.PERSONALITIES[selectedPersonality].label;
      const quote = qInp.value.trim() || App.Data.PERSONALITIES[selectedPersonality].quote;
      const avObj = App.Data.AVATARS.find((a) => a.id === selectedAvatar) || App.Data.AVATARS[0];

      if (code) s.team.code = code;

      let member = s.members.find((m) => m.name.toLowerCase() === name.toLowerCase());
      if (member) {
        member.roleTitle = roleTitle;
        member.personality = selectedPersonality;
        member.avatar = selectedAvatar;
        member.color = avObj.color;
        member.quote = quote;
        member.status = 'Logged in';
      } else {
        member = {
          id: App.State.uid('mem'),
          name,
          roleTitle,
          personality: selectedPersonality,
          avatar: selectedAvatar,
          color: avObj.color,
          status: 'Active now',
          quote,
          bio: email ? `${email} • Joined the survival sprint.` : 'Joined the survival sprint.',
          deskIndex: s.members.length % 4
        };
        s.members.unshift(member);
      }

      s.actingMemberId = member.id;
      s.loggedInUser = {
        memberId: member.id,
        name,
        email,
        roleTitle,
        personality: selectedPersonality,
        avatar: selectedAvatar,
        quote
      };

      App.State.save(true);
      App.Lab.syncActors();
      App.Audio.play('start');
      App.UI.flashScreen('green');
      toast('WELCOME TO THE LAB', `Logged in as ${name} (${roleTitle})!`, 'green', '🎭');
      const dest = App.Router.consumePendingRoute() || 'lobby';
      App.Router.go(dest);
    });
  }

  App.Views = App.Views || {};
  Object.assign(App.Views, {
    login: renderLogin,
    home: renderHome,
    lobby: renderLobby,
    mission: renderMission,
    evidence: renderEvidence,
    openHowToPlayModal,
    openJoinTeamModal,
    openTaskModal,
    openSubmitEvidenceModal
  });
})(window.ImposterApp);

