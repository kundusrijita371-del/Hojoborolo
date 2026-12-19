/* =====================================================================
   THE IMPOSTER — Shared UI Helpers (Modals, Toasts, Confetti, Exporters)
   ===================================================================== */

window.ImposterApp = window.ImposterApp || {};

(function (App) {
  'use strict';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeUrl(url) {
    if (!url) return '';
    const trimmed = String(url).trim();
    if (/^(https?:\/\/|mailto:)/i.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
  }

  function fmtDate(iso) {
    if (!iso) return 'No date';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return 'Invalid';
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function toLocalInputValue(iso) {
    const d = iso ? new Date(iso) : new Date(Date.now() + 86400000 * 2);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  /* -------------------------------------------------------------------
     Toasts
     ------------------------------------------------------------------- */
  function toast(title, msg, variant = 'cyan', icon = '⚡', duration = 3800) {
    const stack = document.getElementById('toast-stack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = `toast toast-${variant}`;
    el.innerHTML = `
      <div class="toast-ico" aria-hidden="true">${icon}</div>
      <div>
        <div class="toast-title">${esc(title)}</div>
        <div class="toast-msg">${esc(msg)}</div>
      </div>
    `;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateX(18px)';
      el.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, duration);
  }

  /* -------------------------------------------------------------------
     Accessible Modal Manager
     ------------------------------------------------------------------- */
  let modalOnClose = null;

  function openModal({ title, bodyHtml, footerHtml = '', wide = false, danger = false, onOpen = null, onClose = null }) {
    const root = document.getElementById('modal-root');
    const dialog = document.getElementById('modal-dialog');
    const titleEl = document.getElementById('modal-title');
    const bodyEl = document.getElementById('modal-body');
    const footerEl = document.getElementById('modal-footer');
    if (!root || !dialog) return;

    dialog.classList.toggle('modal-wide', !!wide);
    dialog.classList.toggle('modal-danger', !!danger);
    titleEl.textContent = title || 'Info';
    bodyEl.innerHTML = bodyHtml || '';
    if (footerHtml) {
      footerEl.innerHTML = footerHtml;
      footerEl.hidden = false;
    } else {
      footerEl.innerHTML = '';
      footerEl.hidden = true;
    }

    modalOnClose = onClose;
    root.hidden = false;
    paintAvatars(dialog);
    if (onOpen) onOpen(dialog, closeModal);
  }

  function closeModal() {
    const root = document.getElementById('modal-root');
    if (!root || root.hidden) return;
    root.hidden = true;
    if (modalOnClose) {
      const cb = modalOnClose;
      modalOnClose = null;
      cb();
    }
  }

  /* -------------------------------------------------------------------
     Screen Shake & Dramatic Flash
     ------------------------------------------------------------------- */
  function shakeScreen() {
    if (App.State.get().settings.reduceMotion) return;
    const shell = document.getElementById('app-shell');
    if (!shell) return;
    shell.classList.remove('screen-shake');
    void shell.offsetWidth;
    shell.classList.add('screen-shake');
    setTimeout(() => shell.classList.remove('screen-shake'), 500);
  }

  function flashScreen(variant = 'red') {
    if (App.State.get().settings.reduceMotion) return;
    const fl = document.getElementById('screen-flash');
    if (!fl) return;
    fl.className = `screen-flash is-active ${variant === 'green' ? 'is-green' : ''}`;
    setTimeout(() => fl.classList.remove('is-active'), 260);
  }

  /* -------------------------------------------------------------------
     Confetti Burst Engine
     ------------------------------------------------------------------- */
  let confettiPieces = [];
  let confettiRaf = null;

  function launchConfetti(count = 75) {
    if (App.State && App.State.get().settings.reduceMotion) return;
    const c = document.getElementById('confetti-canvas');
    if (!c) return;
    const ctx = c.getContext('2d');
    c.width = window.innerWidth;
    c.height = window.innerHeight;
    const colors = ['#B7FF70', '#52E5FF', '#A78BFA', '#FF5C70', '#FFD166', '#F5F5FA'];
    for (let i = 0; i < count; i++) {
      confettiPieces.push({
        x: c.width * (0.25 + Math.random() * 0.5),
        y: c.height * 0.3,
        vx: (Math.random() - 0.5) * 14,
        vy: -Math.random() * 11 - 4,
        g: 0.32,
        size: 6 + Math.random() * 6,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.25,
        life: 110 + Math.random() * 50
      });
    }
    if (!confettiRaf) {
      const step = () => {
        ctx.clearRect(0, 0, c.width, c.height);
        confettiPieces = confettiPieces.filter((p) => {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += p.g;
          p.rot += p.vrot;
          p.life -= 1;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 45));
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
          ctx.restore();
          return p.life > 0 && p.y < c.height + 40;
        });
        if (confettiPieces.length > 0) {
          confettiRaf = requestAnimationFrame(step);
        } else {
          confettiRaf = null;
          ctx.clearRect(0, 0, c.width, c.height);
        }
      };
      confettiRaf = requestAnimationFrame(step);
    }
  }

  /* -------------------------------------------------------------------
     Hydrate pixel avatar <canvas data-avatar-member="..."> elements
     ------------------------------------------------------------------- */
  function paintAvatars(root = document) {
    if (!App.Lab || !App.State) return;
    root.querySelectorAll('canvas[data-avatar-member]').forEach((cv) => {
      const id = cv.getAttribute('data-avatar-member');
      const m = App.State.getMember(id);
      if (m) App.Lab.drawAvatarPortrait(cv, m);
    });
  }

  function avatarMarkup(member, sizeClass = '') {
    const px = sizeClass === 'avatar-lg' ? 84 : sizeClass === 'avatar-sm' ? 36 : 56;
    return `<div class="avatar-box ${sizeClass}" style="border-color:${esc(member.color)}">
      <canvas width="${px}" height="${px}" data-avatar-member="${esc(member.id)}"></canvas>
    </div>`;
  }

  /* -------------------------------------------------------------------
     Member Profile & Contribution Inspector Modal
     ------------------------------------------------------------------- */
  function openMemberProfile(memberId) {
    const m = App.State.getMember(memberId);
    if (!m) return;
    const stats = App.State.computeMemberStats(memberId);
    const pDef = App.Data.PERSONALITIES[m.personality] || App.Data.PERSONALITIES.developer;
    const tasks = App.State.get().tasks.filter((t) => t.assigneeId === memberId);

    const taskRows = tasks.length === 0
      ? '<p class="text-muted">No tasks assigned yet.</p>'
      : tasks.map((t) => {
        const sm = App.Data.STATUS_META[t.status] || { chip: 'chip-purple' };
        return `<div class="history-item">
          <div>
            <strong>${esc(t.title)}</strong>
            <div class="text-dim" style="font-size:11px">${esc(t.difficulty)} • ${esc(t.progress)}% complete</div>
          </div>
          <span class="chip ${sm.chip}">${esc(t.status)}</span>
        </div>`;
      }).join('');

    openModal({
      title: `${m.name.toUpperCase()} — ${pDef.label}`,
      bodyHtml: `
        <div class="row" style="gap:16px;align-items:flex-start">
          ${avatarMarkup(m, 'avatar-lg')}
          <div style="flex:1;min-width:200px">
            <div class="row" style="margin-bottom:6px">
              <span class="chip chip-cyan">${pDef.badge} ${esc(m.roleTitle)}</span>
              <span class="chip chip-purple">${esc(m.status)}</span>
            </div>
            <p class="crew-quote" style="--member-color:${esc(m.color)}">"${esc(m.quote)}"</p>
            <p class="text-muted" style="font-size:12.5px;margin-top:8px">${esc(m.bio)}</p>
          </div>
        </div>
        <div class="grid-4" style="gap:10px">
          <div class="stat-tile"><span class="stat-label">NET PTS</span><strong class="stat-value text-green" style="font-size:20px">${stats.netScore}</strong></div>
          <div class="stat-tile"><span class="stat-label">VERIFIED</span><strong class="stat-value text-cyan" style="font-size:20px">${stats.completed}/${stats.assigned}</strong></div>
          <div class="stat-tile"><span class="stat-label">OVERDUE</span><strong class="stat-value text-red" style="font-size:20px">${stats.overdue}</strong></div>
          <div class="stat-tile"><span class="stat-label">EVIDENCE GAP</span><strong class="stat-value text-amber" style="font-size:20px">${stats.suspicionScore}%</strong></div>
        </div>
        <div>
          <h4 class="panel-title" style="margin-bottom:8px">Assigned Missions</h4>
          <div class="stack" style="gap:6px">${taskRows}</div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-ghost btn-sm" id="prof-switch-btn">Play as ${esc(m.name)}</button>
        <button type="button" class="btn btn-primary btn-sm" id="prof-close-btn">Done</button>
      `,
      onOpen: (dlg, close) => {
        dlg.querySelector('#prof-switch-btn').addEventListener('click', () => {
          App.State.setActingMember(m.id);
          App.Audio.play('click');
          toast('IDENTITY SWITCHED', `Now simulating ${m.name}.`, 'green', '🎮');
          close();
        });
        dlg.querySelector('#prof-close-btn').addEventListener('click', close);
      }
    });
  }

  /* -------------------------------------------------------------------
     High-Res Shareable Certificate Canvas Renderer & PNG Downloader
     ------------------------------------------------------------------- */
  function renderCertificateCanvas(canvas, member, awardTitle, awardDesc) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const team = App.State.get().team;
    const stats = App.State.computeMemberStats(member.id);

    // Background
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#090B18');
    g.addColorStop(0.55, '#17152A');
    g.addColorStop(1, '#0F1B2B');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Double neon frame
    ctx.strokeStyle = '#B7FF70';
    ctx.lineWidth = 6;
    ctx.strokeRect(20, 20, w - 40, h - 40);
    ctx.strokeStyle = '#52E5FF';
    ctx.lineWidth = 2;
    ctx.strokeRect(32, 32, w - 64, h - 64);

    // Corner pixels
    ctx.fillStyle = '#A78BFA';
    [[20, 20], [w - 36, 20], [20, h - 36], [w - 36, h - 36]].forEach(([x, y]) => {
      ctx.fillRect(x, y, 16, 16);
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = '#52E5FF';
    ctx.font = 'bold 16px "Press Start 2P", monospace';
    ctx.fillText('THE IMPOSTER  •  OFFICIAL CERTIFICATE', w / 2, 88);

    ctx.fillStyle = '#A6A9C8';
    ctx.font = '18px "Space Grotesk", sans-serif';
    ctx.fillText(`Awarded by Squad "${team.name}" (${team.code}) to`, w / 2, 134);

    ctx.fillStyle = member.color;
    ctx.font = 'bold 48px "Space Grotesk", sans-serif';
    ctx.fillText(member.name.toUpperCase(), w / 2, 200);

    ctx.fillStyle = '#B7FF70';
    ctx.font = 'bold 26px "Press Start 2P", monospace';
    ctx.fillText(awardTitle.toUpperCase(), w / 2, 266);

    ctx.fillStyle = '#F5F5FA';
    ctx.font = '18px "Space Grotesk", sans-serif';
    ctx.fillText(awardDesc, w / 2, 314);

    ctx.fillStyle = '#A78BFA';
    ctx.font = 'bold 16px "JetBrains Mono", monospace';
    ctx.fillText(
      `VERIFIED TASKS: ${stats.completed}/${stats.assigned}   •   CONTRIBUTION SCORE: ${stats.netScore} PTS`,
      w / 2,
      374
    );

    ctx.fillStyle = '#7E82A8';
    ctx.font = '13px "JetBrains Mono", monospace';
    ctx.fillText(`PROJECT: ${App.State.get().project.name}`, w / 2, 422);
    ctx.fillText(`ISSUED: ${new Date().toLocaleDateString()}   •   BASED ON RECORDED EVIDENCE`, w / 2, 452);
  }

  function downloadCanvasPng(canvas, filename) {
    const link = document.createElement('a');
    link.download = filename;
    link.href = canvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  function downloadWrappedPoster() {
    const a = App.State.computeTeamAnalytics();
    const s = App.State.get();
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 960;
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 720, 960);
    grad.addColorStop(0, '#1B1140');
    grad.addColorStop(0.55, '#090B18');
    grad.addColorStop(1, '#0E353D');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 720, 960);

    ctx.strokeStyle = '#B7FF70';
    ctx.lineWidth = 8;
    ctx.strokeRect(24, 24, 672, 912);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#52E5FF';
    ctx.font = 'bold 18px "Press Start 2P", monospace';
    ctx.fillText('GROUP PROJECT WRAPPED', 360, 96);
    ctx.fillStyle = '#B7FF70';
    ctx.font = 'bold 14px "JetBrains Mono", monospace';
    ctx.fillText('2026 EDITION  •  THE IMPOSTER', 360, 128);

    ctx.fillStyle = '#F5F5FA';
    ctx.font = 'bold 30px "Space Grotesk", sans-serif';
    ctx.fillText(s.team.name, 360, 190);

    ctx.fillStyle = '#A78BFA';
    ctx.font = 'bold 18px "Press Start 2P", monospace';
    ctx.fillText(a.teamPersonality, 360, 250);

    const blocks = [
      ['TASKS COMPLETED', `${a.totalCompleted} / ${a.totalTasks}`, '#B7FF70'],
      ['PRODUCTIVITY SCORE', `${a.productivityScore}%`, '#52E5FF'],
      ['MOST ACTIVE', a.mvp ? `${a.mvp.member.name} (${a.mvp.netScore} pts)` : 'N/A', '#A78BFA'],
      ['MISSED DEADLINES', String(a.totalOverdue), '#FF5C70'],
      ['CHAOS SURVIVED', String(a.totalChaos), '#FFD166']
    ];
    blocks.forEach(([lbl, val, col], i) => {
      const y = 320 + i * 86;
      ctx.fillStyle = 'rgba(23,21,42,0.88)';
      ctx.fillRect(72, y - 34, 576, 68);
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.strokeRect(72, y - 34, 576, 68);
      ctx.fillStyle = '#9EA2C9';
      ctx.font = 'bold 11px "Press Start 2P", monospace';
      ctx.fillText(lbl, 360, y - 10);
      ctx.fillStyle = col;
      ctx.font = 'bold 24px "JetBrains Mono", monospace';
      ctx.fillText(val, 360, y + 22);
    });

    ctx.fillStyle = '#F5F5FA';
    ctx.font = 'italic 20px "Space Grotesk", sans-serif';
    ctx.fillText(`"${s.team.mostIconicQuote}"`, 360, 795);

    ctx.fillStyle = '#7E82A8';
    ctx.font = '14px "JetBrains Mono", monospace';
    ctx.fillText('Revealed by recorded task evidence, not excuses.', 360, 880);

    downloadCanvasPng(c, `the-imposter-wrapped-${s.team.code}.png`);
    toast('POSTER SAVED', 'Your Wrapped PNG has been downloaded!', 'green', '🎧');
  }

  function copyText(text, label = 'Copied to clipboard!') {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        toast('COPIED', label, 'green', '📋');
      }).catch(() => fallbackCopy(text, label));
    } else {
      fallbackCopy(text, label);
    }
  }

  function fallbackCopy(text, label) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (_) {}
    ta.remove();
    toast('COPIED', label, 'green', '📋');
  }

  App.UI = {
    esc,
    safeUrl,
    fmtDate,
    toLocalInputValue,
    toast,
    openModal,
    closeModal,
    shakeScreen,
    flashScreen,
    launchConfetti,
    paintAvatars,
    avatarMarkup,
    openMemberProfile,
    renderCertificateCanvas,
    downloadCanvasPng,
    downloadWrappedPoster,
    copyText
  };
})(window.ImposterApp);

