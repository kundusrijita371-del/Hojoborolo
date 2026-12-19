/* =====================================================================
   THE IMPOSTER — Main App Bootstrap, Router, HUD & Canvas Interaction Wiring
   ===================================================================== */

window.ImposterApp = window.ImposterApp || {};

(function (App) {
  'use strict';

  const VIEW_CAMERA = {
    login: { cam: 'center', mood: 'normal' },
    home: { cam: 'center', mood: 'normal' },
    lobby: { cam: 'center', mood: 'normal' },
    mission: { cam: 'left', mood: 'normal' },
    chaos: { cam: 'server', mood: 'chaos' },
    evidence: { cam: 'server', mood: 'normal' },
    contributions: { cam: 'board', mood: 'normal' },
    investigation: { cam: 'center', mood: 'investigation' },
    hall: { cam: 'right', mood: 'normal' },
    wrapped: { cam: 'center', mood: 'wrapped' }
  };

  const VIEW_KEYS = ['home', 'lobby', 'mission', 'chaos', 'evidence', 'contributions', 'investigation', 'hall', 'wrapped'];

  let currentView = 'home';
  let countdownTimer = null;
  let pendingRoute = null;

  function setPendingRoute(route) {
    pendingRoute = route;
  }
  function getPendingRoute() {
    return pendingRoute;
  }
  function consumePendingRoute() {
    const r = pendingRoute;
    pendingRoute = null;
    return r;
  }

  /* -------------------------------------------------------------------
     Router (gates all rooms behind login except 'home' and 'login')
     ------------------------------------------------------------------- */
  function go(viewName, playSound = false) {
    if (!App.Views || !App.Views[viewName]) viewName = 'home';

    // Require login before entering the Lobby or any inner room
    const isPublic = viewName === 'home' || viewName === 'login';
    if (!isPublic && !App.State.get().loggedInUser) {
      pendingRoute = viewName;
      viewName = 'login';
      App.UI.toast('LOGIN REQUIRED', 'Log in & pick your character first to enter!', 'cyan', '🔐');
    }

    if (viewName !== 'wrapped' && App.Views.stopWrappedTimer) {
      App.Views.stopWrappedTimer();
    }
    currentView = viewName;

    const shell = document.getElementById('app-shell');
    const container = document.getElementById('view-container');
    const viewport = document.getElementById('view-viewport');
    if (shell) shell.dataset.view = viewName;

    // Update active nav states
    document.querySelectorAll('[data-nav]').forEach((el) => {
      el.classList.toggle('active', el.getAttribute('data-nav') === viewName);
    });

    // Close mobile sidebar if open
    closeMobileSidebar();

    // Exit story mode if navigating
    exitStoryMode(false);

    // Render view
    if (container) {
      container.style.animation = 'none';
      void container.offsetWidth;
      container.style.animation = '';
      App.Views[viewName](container);
      App.UI.paintAvatars(container);
    }
    if (viewport) viewport.scrollTop = 0;

    // Smoothly transition virtual pixel lab camera & lighting mood
    const cfg = VIEW_CAMERA[viewName] || VIEW_CAMERA.home;
    if (App.Lab) {
      App.Lab.focusRoom(cfg.cam);
      App.Lab.triggerMood(cfg.mood);
      updateCamChipActive(cfg.cam);
    }

    if (playSound) App.Audio.play('click');
  }

  function current() {
    return currentView;
  }

  function updateCamChipActive(name) {
    document.querySelectorAll('.cam-chip').forEach((chip) => {
      chip.classList.toggle('active', chip.getAttribute('data-cam') === name);
    });
  }

  /* -------------------------------------------------------------------
     HUD & Persistent Chrome Sync
     ------------------------------------------------------------------- */
  function updateHUD() {
    const s = App.State.get();
    const lvl = App.State.getLevelInfo();

    const teamCode = document.getElementById('sidebar-team-code');
    const teamName = document.getElementById('sidebar-team-name');
    const teamSub = document.getElementById('sidebar-team-sub');
    if (teamCode) teamCode.textContent = s.team.code;
    if (teamName) teamName.textContent = s.team.name;
    if (teamSub) teamSub.textContent = `${s.members.length} crew • Active`;

    const lvlEl = document.getElementById('hud-level');
    const xpFill = document.getElementById('hud-xp-fill');
    const xpText = document.getElementById('hud-xp-text');
    if (lvlEl) lvlEl.textContent = `LVL ${lvl.level}`;
    if (xpFill) xpFill.style.width = `${lvl.pct}%`;
    if (xpText) xpText.textContent = `${lvl.xp} XP`;

    const taskBadge = document.getElementById('nav-badge-tasks');
    const proofBadge = document.getElementById('nav-badge-proofs');
    if (taskBadge) taskBadge.textContent = s.tasks.filter((t) => t.status !== 'Verified').length;
    if (proofBadge) proofBadge.textContent = s.evidences.filter((e) => e.status === 'Pending').length;

    const cafFill = document.getElementById('caffeine-fill');
    const cafNum = document.getElementById('caffeine-num');
    const caf = Math.max(0, Math.min(100, s.settings.caffeine || 65));
    if (cafFill) cafFill.style.width = `${caf}%`;
    if (cafNum) cafNum.textContent = `${caf}%`;

    // Sync acting member switcher
    const sel = document.getElementById('acting-member-select');
    if (sel) {
      sel.innerHTML = s.members.map((m) => `<option value="${App.UI.esc(m.id)}" ${m.id === s.actingMemberId ? 'selected' : ''}>${App.UI.esc(m.name)}</option>`).join('');
    }

    // Sync audio & motion button states
    const muted = !!s.settings.muted;
    App.Audio.setMuted(muted);
    const muteBtn = document.getElementById('toggle-mute');
    const iconOn = document.getElementById('mute-icon-on');
    const iconOff = document.getElementById('mute-icon-off');
    if (muteBtn) muteBtn.setAttribute('aria-pressed', String(muted));
    if (iconOn) iconOn.hidden = muted;
    if (iconOff) iconOff.hidden = !muted;

    const rm = !!s.settings.reduceMotion;
    document.body.classList.toggle('reduce-motion', rm);
    const rmBtn = document.getElementById('toggle-motion');
    if (rmBtn) rmBtn.setAttribute('aria-pressed', String(rm));
    if (App.Lab) App.Lab.setReduceMotion(rm);
  }

  function tickCountdown() {
    const el = document.getElementById('hud-countdown');
    if (!el) return;
    const diff = new Date(App.State.get().project.deadline).getTime() - Date.now();
    if (diff <= 0) {
      el.textContent = '00D 00:00:00';
      return;
    }
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const sec = Math.floor((diff % 60000) / 1000);
    const pad = (n) => String(n).padStart(2, '0');
    el.textContent = `${pad(d)}D ${pad(h)}:${pad(m)}:${pad(sec)}`;
  }

  function toggleMute() {
    const s = App.State.get();
    s.settings.muted = !s.settings.muted;
    App.State.save(true);
    if (!s.settings.muted) App.Audio.play('click');
    App.UI.toast(s.settings.muted ? 'SOUND MUTED' : 'SOUND ON', s.settings.muted ? 'Retro SFX paused.' : 'Arcade sound effects enabled.', 'cyan', s.settings.muted ? '🔇' : '🔊');
  }

  function toggleReduceMotion() {
    const s = App.State.get();
    s.settings.reduceMotion = !s.settings.reduceMotion;
    App.State.save(true);
    App.UI.toast('MOTION PREF', s.settings.reduceMotion ? 'Reduced motion enabled.' : 'Full lab animations restored.', 'purple', '✨');
  }

  const STORY_SCENES = [
    { cam: 'center', tag: 'LAB FLOOR', caption: 'Four teammates. One midnight deadline. Zero guarantees.' },
    { cam: 'left', tag: 'WHITEBOARD', caption: 'System architecture drawn at 1 AM... half the sticky notes just say "SLEEP".' },
    { cam: 'board', tag: 'DEADLINE BOARD', caption: 'The giant countdown board ticks closer while the crew debates font sizes.' },
    { cam: 'server', tag: 'WORKSTATIONS', caption: 'Maya ships real code, Riya refines pixels, Kabir phases out, Sam watches "TODO: 4%".' },
    { cam: 'right', tag: 'COFFEE CORNER', caption: 'The coffee brewer & snack machine keep the entire semester from collapsing.' }
  ];

  let storyTourActive = true;
  let storySceneIdx = 0;
  let storyTourTimer = null;
  let storyNarrationTimer = null;

  function updateStoryNarration(customText) {
    const tagEl = document.getElementById('story-scene-tag');
    const txtEl = document.getElementById('story-narration-text');
    const scene = STORY_SCENES[storySceneIdx % STORY_SCENES.length];
    if (tagEl) tagEl.textContent = scene.tag;
    if (txtEl) {
      txtEl.textContent = customText || (App.Lab && App.Lab.getLiveStory ? App.Lab.getLiveStory() : scene.caption);
    }
  }

  function advanceStoryScene() {
    storySceneIdx = (storySceneIdx + 1) % STORY_SCENES.length;
    const scene = STORY_SCENES[storySceneIdx];
    if (App.Lab) App.Lab.focusRoom(scene.cam);
    updateCamChipActive(scene.cam);
    updateStoryNarration(scene.caption);
  }

  function startStoryTimers() {
    stopStoryTimers();
    if (storyTourActive) {
      storyTourTimer = setInterval(advanceStoryScene, 5500);
    }
    storyNarrationTimer = setInterval(() => {
      if (document.body.classList.contains('lab-peek')) {
        updateStoryNarration();
      }
    }, 3600);
  }

  function stopStoryTimers() {
    if (storyTourTimer) { clearInterval(storyTourTimer); storyTourTimer = null; }
    if (storyNarrationTimer) { clearInterval(storyNarrationTimer); storyNarrationTimer = null; }
  }

  function enterStoryMode() {
    document.body.classList.add('lab-peek');
    const peekBtn = document.getElementById('toggle-lab-peek');
    const pill = document.getElementById('story-narration-pill');
    const bar = document.getElementById('story-mode-bar');
    const tourBtn = document.getElementById('story-tour-btn');
    if (peekBtn) peekBtn.setAttribute('aria-pressed', 'true');
    if (pill) pill.hidden = false;
    if (bar) bar.hidden = false;
    storyTourActive = true;
    storySceneIdx = 0;
    if (tourBtn) {
      tourBtn.setAttribute('aria-pressed', 'true');
      tourBtn.textContent = '⏸ PAUSE TOUR';
    }
    if (App.Lab) App.Lab.focusRoom(STORY_SCENES[0].cam);
    updateStoryNarration(STORY_SCENES[0].caption);
    startStoryTimers();
    App.Audio.play('start');
  }

  function exitStoryMode(playSound = true) {
    document.body.classList.remove('lab-peek');
    stopStoryTimers();
    const peekBtn = document.getElementById('toggle-lab-peek');
    const pill = document.getElementById('story-narration-pill');
    const bar = document.getElementById('story-mode-bar');
    if (peekBtn) peekBtn.setAttribute('aria-pressed', 'false');
    if (pill) pill.hidden = true;
    if (bar) bar.hidden = true;
    if (playSound) App.Audio.play('click');
  }

  function toggleLabPeek() {
    if (document.body.classList.contains('lab-peek')) {
      exitStoryMode(true);
    } else {
      enterStoryMode();
    }
  }

  function closeMobileSidebar() {
    const sb = document.getElementById('sidebar');
    const bd = document.getElementById('sidebar-backdrop');
    const btn = document.getElementById('mobile-menu-btn');
    if (sb) sb.classList.remove('is-open');
    if (bd) bd.hidden = true;
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }

  /* -------------------------------------------------------------------
     Interactive Virtual Lab Object Click Handler
     ------------------------------------------------------------------- */
  function handleLabInteraction(hit) {
    if (!hit) return;
    if (hit.type === 'character' || hit.type === 'monitor') {
      if (hit.memberId) {
        App.Audio.play('click');
        App.UI.openMemberProfile(hit.memberId);
      }
      return;
    }

    switch (hit.id) {
      case 'coffee-station': {
        const s = App.State.get();
        s.settings.caffeine = Math.min(100, (s.settings.caffeine || 50) + 12);
        App.State.save(true);
        App.Audio.play('coffee');
        App.Lab.celebrateAll('☕');
        App.UI.toast('COFFEE BREWED!', `Team caffeine boosted to ${s.settings.caffeine}%. Typing speed +100% (emotionally).`, 'green', '☕');
        break;
      }
      case 'vending-machine': {
        const snacks = ['Spicy Ramen Cup', 'Neon Energy Drink', 'Mystery Blue Chips', 'Midnight Cookies', 'Chai Packet x4'];
        const pick = snacks[Math.floor(Math.random() * snacks.length)];
        App.Audio.play('coffee');
        App.UI.toast('SNACK DISPENSED', `Dropped: ${pick}. Share with the person carrying the repo!`, 'cyan', '🍿');
        break;
      }
      case 'scattered-papers': {
        const ex = App.Data.EXCUSES[Math.floor(Math.random() * App.Data.EXCUSES.length)];
        App.Audio.play('excuse');
        App.UI.toast('CRUMPLED NOTE FOUND', `"${ex.excuse}" — ${ex.response}`, 'purple', '📄', 5000);
        break;
      }
      case 'server-rack': {
        App.Audio.play('scan');
        const pending = App.State.get().evidences.filter((e) => e.status === 'Pending').length;
        App.UI.toast('SERVER HEALTH: 99.4%', `Coffee API online. Pending evidence reviews: ${pending}.`, 'cyan', '🖥️');
        break;
      }
      case 'wall-clock': {
        App.Audio.play('click');
        App.UI.toast('TIME CHECK', 'Relax! You still have time... unless someone forgot to start.', 'amber', '⏰');
        break;
      }
      case 'deadline-board':
      case 'whiteboard':
        App.Audio.play('click');
        go('mission');
        break;
      case 'evidence-table':
        App.Audio.play('scan');
        go('investigation');
        break;
      default:
        break;
    }
  }

  /* -------------------------------------------------------------------
     Settings & Demo Data Modal
     ------------------------------------------------------------------- */
  function openSettingsModal() {
    const s = App.State.get();
    App.UI.openModal({
      title: 'SETTINGS & DEMO DATA',
      bodyHtml: `
        <div class="stack" style="gap:12px">
          <div class="history-item" style="align-items:center">
            <div><strong>Arcade Sound Effects</strong><div class="text-dim" style="font-size:12px">Synthesized Web Audio retro SFX</div></div>
            <button type="button" class="btn btn-ghost btn-xs" id="st-mute">${s.settings.muted ? 'Unmute' : 'Mute'}</button>
          </div>
          <div class="history-item" style="align-items:center">
            <div><strong>Reduce Motion</strong><div class="text-dim" style="font-size:12px">Minimize parallax, dust &amp; screen shake</div></div>
            <button type="button" class="btn btn-ghost btn-xs" id="st-motion">${s.settings.reduceMotion ? 'Disable' : 'Enable'}</button>
          </div>
          <div class="history-item" style="align-items:center">
            <div><strong>Reset to Fresh Demo Data</strong><div class="text-dim" style="font-size:12px">Restores the College Event Website demo sprint</div></div>
            <button type="button" class="btn btn-danger btn-xs" id="st-reset">Reset Data</button>
          </div>
        </div>
      `,
      onOpen: (dlg, close) => {
        dlg.querySelector('#st-mute').addEventListener('click', () => { toggleMute(); close(); });
        dlg.querySelector('#st-motion').addEventListener('click', () => { toggleReduceMotion(); close(); });
        dlg.querySelector('#st-reset').addEventListener('click', () => {
          App.State.resetToDemo();
          App.Lab.syncActors();
          App.Audio.play('start');
          App.UI.toast('DEMO RESET', 'Fresh College Event Website sprint restored!', 'green', '🔄');
          close();
          go(currentView);
        });
      }
    });
  }

  /* -------------------------------------------------------------------
     Animated Arcade Boot Sequence
     ------------------------------------------------------------------- */
  function runBootScreen() {
    const screen = document.getElementById('boot-screen');
    const cons = document.getElementById('boot-console');
    const bar = document.getElementById('boot-bar');
    const skip = document.getElementById('boot-skip-btn');
    if (!screen) return;

    const lines = [
      { txt: '> LOADING CAMPUS_LAB_ENV.PIXEL ... OK', cls: 'ok', pct: 25 },
      { txt: '> MOUNTING EXCUSES.DAT (12 roasts) ... OK', cls: 'ok', pct: 52 },
      { txt: '> CHECKING GROUPMATE ONLINE STATUS ... 1/4 FOUND', cls: 'warn', pct: 78 },
      { txt: '> CALIBRATING SUSPICION RADAR ... READY!', cls: 'ok', pct: 100 }
    ];

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      screen.classList.add('is-done');
      setTimeout(() => { screen.hidden = true; }, 480);
    };

    skip.addEventListener('click', finish);
    lines.forEach((l, i) => {
      setTimeout(() => {
        if (finished) return;
        const div = document.createElement('div');
        div.className = `boot-line ${l.cls}`;
        div.textContent = l.txt;
        cons.appendChild(div);
        bar.style.width = `${l.pct}%`;
        if (i === lines.length - 1) {
          setTimeout(finish, 320);
        }
      }, 220 * (i + 1));
    });
  }

  /* -------------------------------------------------------------------
     Bootstrap
     ------------------------------------------------------------------- */
  function init() {
    App.State.load();
    const s = App.State.get();

    // Respect system prefers-reduced-motion on first load
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      s.settings.reduceMotion = true;
    }

    // Initialize interactive 2D pixel-art college lab canvas
    App.Lab.init({
      reduceMotion: s.settings.reduceMotion,
      onInteract: handleLabInteraction
    });

    // Subscribe to state changes to keep HUD & active view fresh
    App.State.subscribe(() => {
      updateHUD();
      App.Lab.syncActors();
      const container = document.getElementById('view-container');
      if (container && currentView !== 'home' && currentView !== 'wrapped' && App.Views[currentView]) {
        // Avoid losing text focus when typing in search boxes
        const activeTag = document.activeElement ? document.activeElement.tagName : '';
        if (activeTag !== 'INPUT' && activeTag !== 'TEXTAREA') {
          App.Views[currentView](container);
          App.UI.paintAvatars(container);
        }
      }
    });

    // Navigation click delegation
    document.addEventListener('click', (e) => {
      const navTarget = e.target.closest('[data-nav]');
      if (navTarget) {
        go(navTarget.getAttribute('data-nav'), true);
      }
    });

    // Top HUD controls
    document.getElementById('acting-member-select').addEventListener('change', (e) => {
      App.State.setActingMember(e.target.value);
      const m = App.State.getMember(e.target.value);
      App.Audio.play('click');
      App.UI.toast('IDENTITY SWITCHED', `Now playing as ${m ? m.name : 'Crewmate'}.`, 'green', '🎮');
    });
    document.getElementById('open-login-btn').addEventListener('click', () => go('login', true));
    document.getElementById('toggle-mute').addEventListener('click', toggleMute);
    document.getElementById('toggle-motion').addEventListener('click', toggleReduceMotion);
    document.getElementById('toggle-lab-peek').addEventListener('click', toggleLabPeek);
    document.getElementById('exit-peek-btn').addEventListener('click', () => exitStoryMode(true));
    document.getElementById('story-next-scene-btn').addEventListener('click', () => {
      advanceStoryScene();
      App.Audio.play('click');
    });
    document.getElementById('story-tour-btn').addEventListener('click', (e) => {
      storyTourActive = !storyTourActive;
      e.currentTarget.setAttribute('aria-pressed', String(storyTourActive));
      e.currentTarget.textContent = storyTourActive ? '⏸ PAUSE TOUR' : '▶ AUTO TOUR';
      if (storyTourActive) startStoryTimers();
      else if (storyTourTimer) { clearInterval(storyTourTimer); storyTourTimer = null; }
      App.Audio.play('click');
    });
    document.getElementById('open-settings-btn').addEventListener('click', openSettingsModal);

    // Mobile drawer
    const mobileBtn = document.getElementById('mobile-menu-btn');
    const sb = document.getElementById('sidebar');
    const bd = document.getElementById('sidebar-backdrop');
    mobileBtn.addEventListener('click', () => {
      const open = sb.classList.toggle('is-open');
      bd.hidden = !open;
      mobileBtn.setAttribute('aria-expanded', String(open));
    });
    bd.addEventListener('click', closeMobileSidebar);

    // Camera dock controls
    document.querySelectorAll('.cam-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const z = chip.dataset.cam;
        App.Lab.focusRoom(z);
        updateCamChipActive(z);
        App.Audio.play('click');
      });
    });

    // Live Glassmorphism Transparency Slider
    const glassSlider = document.getElementById('glass-alpha-slider');
    if (glassSlider) {
      const applyGlass = (pct) => {
        const alpha = Math.max(0.08, Math.min(0.78, Number(pct) / 100));
        document.documentElement.style.setProperty('--glass-alpha', alpha.toFixed(2));
        document.documentElement.style.setProperty('--glass-card-alpha', Math.min(0.84, alpha + 0.03).toFixed(2));
        const blurPx = alpha < 0.2 ? 0.5 : alpha < 0.4 ? 2.5 : 5;
        document.documentElement.style.setProperty('--glass-blur', `${blurPx}px`);
      };
      applyGlass(glassSlider.value);
      glassSlider.addEventListener('input', (e) => applyGlass(e.target.value));
    }
    document.querySelectorAll('.cam-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dir = btn.dataset.pan;
        if (btn.dataset.cam === 'reset') {
          App.Lab.focusRoom('center');
          updateCamChipActive('center');
        } else if (dir === 'left') App.Lab.panBy(-220, 0);
        else if (dir === 'right') App.Lab.panBy(220, 0);
        else if (dir === 'up') App.Lab.panBy(0, -140);
        else if (dir === 'down') App.Lab.panBy(0, 140);
        App.Audio.play('click');
      });
    });

    // Modal close handlers
    document.getElementById('modal-close-btn').addEventListener('click', App.UI.closeModal);
    document.getElementById('modal-backdrop').addEventListener('click', App.UI.closeModal);

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const boot = document.getElementById('boot-screen');
        if (boot && !boot.hidden) {
          document.getElementById('boot-skip-btn').click();
          return;
        }
        if (document.body.classList.contains('lab-peek')) {
          exitStoryMode(true);
          return;
        }
        App.UI.closeModal();
        closeMobileSidebar();
        return;
      }
      const tag = document.activeElement ? document.activeElement.tagName : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key.toLowerCase() === 'h') {
        toggleLabPeek();
        return;
      }
      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= 9 && !e.metaKey && !e.ctrlKey) {
        go(VIEW_KEYS[num - 1], true);
      }
      if (currentView === 'wrapped') {
        if (e.key === 'ArrowRight') document.getElementById('wr-next')?.click();
        if (e.key === 'ArrowLeft') document.getElementById('wr-prev')?.click();
      }
    });

    // Initial render — land on Mission Start (START MISSION gates Lobby via Login)
    updateHUD();
    tickCountdown();
    countdownTimer = setInterval(tickCountdown, 1000);
    go('home', false);
    runBootScreen();

    // Handle Google OAuth return session automatically
    if (typeof window.syncSupabaseSession === 'function') {
      window.syncSupabaseSession((user) => {
        const st = App.State.get();
        const email = user.email || '';
        const meta = user.user_metadata || {};
        const name = (meta.full_name || meta.name || email.split('@')[0] || 'Google Player').slice(0, 22);
        const prefs = window.consumePendingOAuthPrefs ? window.consumePendingOAuthPrefs() : null;
        const alreadyGoogle = st.loggedInUser && st.loggedInUser.email === email && st.loggedInUser.provider === 'google';
        if (alreadyGoogle) return;

        const personality = (prefs && prefs.personality) || 'developer';
        const avatar = (prefs && prefs.avatar) || 'hoodie-cyan';
        const roleTitle = (prefs && prefs.roleTitle) || App.Data.PERSONALITIES[personality].label;
        const quote = (prefs && prefs.quote) || App.Data.PERSONALITIES[personality].quote;
        const avObj = App.Data.AVATARS.find((a) => a.id === avatar) || App.Data.AVATARS[0];
        if (prefs && prefs.teamCode) st.team.code = prefs.teamCode;

        let member = st.members.find((m) => m.name.toLowerCase() === name.toLowerCase());
        if (!member) {
          member = {
            id: App.State.uid('mem'),
            name,
            roleTitle,
            personality,
            avatar,
            color: avObj.color,
            status: 'Google Verified',
            quote,
            bio: `${email} • Signed in with Google.`,
            deskIndex: st.members.length % 4
          };
          st.members.unshift(member);
        } else {
          member.status = 'Google Verified';
        }

        st.actingMemberId = member.id;
        st.loggedInUser = {
          memberId: member.id,
          name,
          email,
          roleTitle,
          personality,
          avatar,
          quote,
          provider: 'google'
        };
        App.State.save(true);
        App.Lab.syncActors();
        App.Audio.play('start');
        App.UI.flashScreen('green');
        App.UI.toast('GOOGLE SIGN-IN', `Welcome ${name}! Entering the lobby...`, 'green', '✅');
        const dest = (prefs && prefs.nextRoute) || consumePendingRoute() || 'lobby';
        go(dest, false);
      });
    }
  }

  App.Router = {
    go,
    current,
    toggleMute,
    updateHUD,
    enterStoryMode,
    exitStoryMode,
    setPendingRoute,
    getPendingRoute,
    consumePendingRoute
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window.ImposterApp);

