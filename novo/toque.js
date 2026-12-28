/* Interações de toque da prévia. O motor do Funil e as ações já cadastradas permanecem no app. */
window.PDToque = (() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const mobile = matchMedia('(max-width:790px)');
  const clamp = (n, min, max) => Math.max(min, Math.min(n, max));

  function viewport() {
    const body = document.body;
    const vv = window.visualViewport;
    if (!vv) return;
    let frame;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const active = document.activeElement;
        const input = active?.matches('input, textarea, [contenteditable="true"]');
        const typing = mobile.matches && input && vv.scale < 1.02 &&
          (window.innerHeight - vv.height > 100 || vv.height < 480);
        body.classList.toggle('pdTyping', !!typing);
        if (typing) {
          body.style.setProperty('--pd-height', Math.round(vv.height) + 'px');
          body.style.setProperty('--pd-offset', Math.round(vv.offsetTop) + 'px');
        } else {
          body.style.removeProperty('--pd-height');
          body.style.removeProperty('--pd-offset');
        }
      });
    };
    vv.addEventListener('resize', schedule);
    vv.addEventListener('scroll', schedule);
    document.addEventListener('focusin', schedule);
    document.addEventListener('focusout', schedule);
    mobile.addEventListener('change', schedule);
  }

  function composer() {
    const talk = document.createElement('button');
    talk.id = 'pdTalk';
    talk.type = 'button';
    talk.dataset.cmd = 'chat';
    talk.setAttribute('aria-label', 'Abrir conversa');
    talk.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linejoin="round"><path d="M21 11.5a9 9 0 0 1-9 9 9.3 9.3 0 0 1-4.2-1L3 21l1.5-4.9a9 9 0 1 1 16.5-4.6Z"/></svg>';
    document.body.append(talk);
    const start = document.createElement('button');
    start.id = 'pdStartNew';
    start.type = 'button';
    start.innerHTML = talk.innerHTML + 'Escrever pedido';
    start.setAttribute('aria-controls', 'chat');
    start.addEventListener('click', () => $('prompt').focus({preventScroll:true}));
    $('chat').after(start);
  }

  function drawer(command) {
    const modal = $('folha');
    const top = modal.querySelector('.dialogTop');
    let track;
    const reset = () => {
      track = null;
      modal.classList.remove('pdPull');
      modal.style.removeProperty('--pd-slide');
    };
    new MutationObserver(() => {
      if (!document.activeElement?.closest('#pane .pf-sheet')) $('pane').scrollTop = 0;
      reset();
    })
      .observe($('pane'), {childList:true});
    modal.addEventListener('close', reset);
    top.addEventListener('pointerdown', e => {
      if (!mobile.matches || !e.isPrimary || e.button !== 0 || e.target.closest('button,a,input')) return;
      top.setPointerCapture(e.pointerId);
      track = {id:e.pointerId, y:e.clientY, start:e.timeStamp};
    });
    top.addEventListener('pointermove', e => {
      if (track?.id !== e.pointerId) return;
      const distance = Math.max(0, e.clientY - track.y);
      modal.classList.add('pdPull');
      modal.style.setProperty('--pd-slide', Math.round(distance * .8) + 'px');
    });
    top.addEventListener('pointerup', e => {
      if (track?.id !== e.pointerId) return;
      const distance = e.clientY - track.y;
      const close = distance > Math.min(100,modal.clientHeight*.17) ||
        (distance > 45 && e.timeStamp - track.start < 240);
      reset();
      if (close && modal.open) command('close');
    });
    top.addEventListener('pointercancel', reset);
    top.addEventListener('lostpointercapture', reset);
  }

  /* O primeiro movimento de uma rolagem comum é sempre do navegador.
     Depois de segurar o cartão, o arraste usa a mesma função move do mouse. */
  function boardDrag({move,getState,getScreen}) {
    const view = $('view');
    let drag;
    function end(commit = false) {
      if (!drag) return;
      const d = drag;
      drag = null;
      clearTimeout(d.timer);
      cancelAnimationFrame(d.frame);
      if (!d.ghost) return;
      d.ghost.remove();
      d.tile.classList.remove('pdOrigin');
      d.board.classList.remove('moving','pdDragging');
      d.target?.classList.remove('over');
      if (!d.board.isConnected || getScreen() !== 'list') return;
      const to = d.target?.dataset.lane;
      const task = getState().work.find(item => item.id === d.tile.dataset.task);
      if (!commit || !task || !to || to === d.from.dataset.lane) {
        d.board.scrollLeft = d.left;
        return;
      }
      move(task, to);
      const next = $('board');
      const lane = next && Array.from(next.querySelectorAll('[data-lane]')).find(el => el.dataset.lane === to);
      if (lane) next.scrollLeft += lane.getBoundingClientRect().left - next.getBoundingClientRect().left;
    }
    function draw() {
      const d = drag;
      if (!d?.ghost) return;
      if (!d.board.isConnected || !mobile.matches || $('folha').open) return end();
      const bounds = d.board.getBoundingClientRect();
      const visible = $('scroll').getBoundingClientRect();
      const {x,y} = d;
      const inside = x >= bounds.left-16 && x <= bounds.right+16 &&
        y >= Math.max(visible.top,bounds.top) && y <= Math.min(bounds.bottom,visible.bottom);
      const edge = 48;
      const dx = x < bounds.left+edge ? x-bounds.left-edge : Math.max(0,x-bounds.right+edge);
      if (inside && d.moved && dx) d.board.scrollLeft += clamp(dx/4,-12,12);
      const hit = inside && document.elementFromPoint(clamp(x,bounds.left+2,bounds.right-2), y);
      const lane = hit ? hit.closest('[data-lane]') : null;
      if (d.target !== lane) {
        d.target?.classList.remove('over');
        d.target = lane;
        if (lane && lane !== d.from) lane.classList.add('over');
      }
      const title = lane?.querySelector('.laneHead')?.textContent.replace(/\d+$/, '').trim();
      const message = !inside ? 'Solte para cancelar' :
        !title || lane === d.from ? 'Leve para outra etapa' : 'Mover para ' + title;
      if (d.text.textContent !== message) d.text.textContent = message;
      const half = d.ghost.offsetWidth / 2 + 5;
      d.ghost.style.left = clamp(x,half,window.innerWidth-half) + 'px';
      d.ghost.style.top = Math.max(d.ghost.offsetHeight+4,y-26) + 'px';
      if (dx && inside && d.moved && (dx < 0 ? d.board.scrollLeft > 0 : d.board.scrollLeft < d.board.scrollWidth - d.board.clientWidth - 1)) d.frame = requestAnimationFrame(draw);
    }
    function begin() {
      const d = drag;
      if (!d || !d.tile.isConnected || $('folha').open || getScreen() !== 'list') return end();
      const left = d.from.getBoundingClientRect().left;
      d.left = d.board.scrollLeft;
      d.board.classList.add('moving','pdDragging');
      d.board.scrollLeft += d.from.getBoundingClientRect().left - left;
      d.tile.classList.add('pdOrigin');
      d.ghost = document.createElement('div');
      d.ghost.className = 'pdCarry';
      d.ghost.setAttribute('aria-hidden','true');
      const name = document.createElement('small');
      name.textContent = d.tile.querySelector('strong')?.textContent;
      d.text = document.createElement('strong');
      d.ghost.append(name,d.text);
      document.body.append(d.ghost);
      draw();
    }
    view.addEventListener('touchstart', e => {
      end();
      if (!mobile.matches || e.touches.length !== 1 || !e.target.closest('.tileBody')) return;
      const tile = e.target.closest('[data-task]');
      const t = e.touches[0];
      drag = {tile, board:$('board'), from:tile.closest('[data-lane]'),
        x:t.clientX, y:t.clientY, x0:t.clientX, y0:t.clientY, timer:setTimeout(begin,420)};
    }, {passive:true});
    view.addEventListener('touchmove', e => {
      if (!drag) return;
      if (e.touches.length !== 1 || !e.cancelable) return end();
      const t = e.touches[0];
      drag.x = t.clientX;
      drag.y = t.clientY;
      drag.moved ||= Math.hypot(drag.x-drag.x0,drag.y-drag.y0) > 7;
      if (!drag.ghost) { if (drag.moved) end(); return; }
      e.preventDefault();
      cancelAnimationFrame(drag.frame);
      drag.frame = requestAnimationFrame(draw);
    }, {passive:false});
    view.addEventListener('touchend', e => {
      if (!drag?.ghost) return end();
      if (e.cancelable) e.preventDefault();
      cancelAnimationFrame(drag.frame);
      draw();
      end(!!drag?.moved);
    }, {passive:false});
    view.addEventListener('touchcancel', () => end(), {passive:true});
    view.addEventListener('contextmenu', e => {
      if (mobile.matches && e.target.closest('.tileBody')) e.preventDefault();
    });
    view.addEventListener('dragstart', e => { if (drag) {e.preventDefault(); e.stopPropagation();} }, true);
    window.addEventListener('blur', () => end());
    document.addEventListener('visibilitychange', () => end());
    document.addEventListener('keydown', e => { if (e.key === 'Escape') end(); });
  }
  function init(api) {
    if (document.body.classList.contains('pdTouch')) return;
    composer();
    viewport();
    boardDrag(api);
    document.body.classList.add('pdTouch');
  }
  return {init};
})();
