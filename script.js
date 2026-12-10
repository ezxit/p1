'use strict';
(() => {
  const stage = document.querySelector('#stage');
  const slides = [...document.querySelectorAll('.slide')];
  const notes = window.PRESENTATION_NOTES || [];
  const notesPanel = document.querySelector('#notesPanel');
  const backdrop = document.querySelector('#dialogBackdrop');
  const dialogBody = document.querySelector('#dialogBody');
  let index = Math.max(0, Math.min(slides.length - 1, (parseInt(location.hash.slice(1), 10) || 1) - 1));
  let returnFocus = null;

  function resize() {
    const scale = Math.min(window.innerWidth / 1600, window.innerHeight / 900);
    stage.style.transform = `scale(${scale})`;
  }
  function updateNotes() {
    const note = notes[index];
    document.querySelector('#notesWho').textContent = note ? `${note.speaker}　／　第${index + 1}頁` : `第${index + 1}頁`;
    document.querySelector('#notesTime').textContent = note ? `建議時間 ${note.start} 至 ${note.end}，約 ${note.seconds} 秒` : '';
    document.querySelector('#notesText').textContent = note?.text || '';
  }
  function show(target, updateHash = true) {
    index = Math.max(0, Math.min(slides.length - 1, target));
    slides.forEach((slide, i) => {
      slide.hidden = i !== index;
      slide.classList.toggle('active', i === index);
      slide.setAttribute('aria-hidden', String(i !== index));
    });
    stage.classList.toggle('light-ui', slides[index].classList.contains('light'));
    stage.classList.toggle('conclusion-ui', slides[index].classList.contains('conclusion'));
    document.querySelector('#pageCounter').textContent = `${index + 1} / ${slides.length}`;
    document.querySelector('#progress').style.width = `${(index + 1) / slides.length * 100}%`;
    document.querySelector('#prevBtn').disabled = index === 0;
    document.querySelector('#nextBtn').disabled = index === slides.length - 1;
    updateNotes();
    if (updateHash) history.replaceState(null, '', `#${index + 1}`);
  }
  function toggleNotes(force) {
    notesPanel.hidden = force === undefined ? !notesPanel.hidden : !force;
    if (!notesPanel.hidden) updateNotes();
  }
  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch (_) {
      openDialog('全螢幕', '<p>瀏覽器暫時無法開啟全螢幕，可按鍵盤 F11 進入。</p>');
    }
  }
  function openDialog(title, content) {
    returnFocus = document.activeElement;
    document.querySelector('#dialogTitle').textContent = title;
    dialogBody.innerHTML = content;
    backdrop.hidden = false;
    document.querySelector('#slides').inert = true;
    document.querySelector('.toolbar').inert = true;
    notesPanel.inert = true;
    document.querySelector('#closeDialog').focus();
  }
  function closeDialog() {
    backdrop.hidden = true;
    document.querySelector('#slides').inert = false;
    document.querySelector('.toolbar').inert = false;
    notesPanel.inert = false;
    returnFocus?.focus();
  }
  function showOverview() {
    openDialog('頁面總覽', `<ol class="overview-list">${slides.map((s, i) => `<li><button data-slide="${i}" class="${i === index ? 'current' : ''}"><span>${i + 1}</span>${s.dataset.title}</button></li>`).join('')}</ol><p class="source-detail">方向鍵換頁，F 全螢幕，N 講稿。</p>`);
    dialogBody.querySelectorAll('[data-slide]').forEach(button => button.addEventListener('click', () => { show(Number(button.dataset.slide)); closeDialog(); }));
  }
  document.querySelector('#prevBtn').addEventListener('click', () => show(index - 1));
  document.querySelector('#nextBtn').addEventListener('click', () => show(index + 1));
  document.querySelector('#overviewBtn').addEventListener('click', showOverview);
  document.querySelector('#closeNotes').addEventListener('click', () => toggleNotes(false));
  document.querySelector('#fullscreenBtn').addEventListener('click', toggleFullscreen);
  document.querySelector('#closeDialog').addEventListener('click', closeDialog);
  backdrop.addEventListener('click', event => { if (event.target === backdrop) closeDialog(); });
  document.addEventListener('fullscreenchange', () => {
    document.querySelector('#fullscreenBtn').setAttribute('aria-label', document.fullscreenElement ? '離開全螢幕' : '進入全螢幕');
    resize();
  });
  document.addEventListener('keydown', event => {
    if (!backdrop.hidden) {
      if (event.key === 'Escape') { event.preventDefault(); closeDialog(); }
      if (event.key === 'Tab') {
        const focusable = [...document.querySelector('#dialog').querySelectorAll('button,a[href]')];
        const first = focusable[0], last = focusable.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) return;
    const key = event.key.toLowerCase();
    if ((key === ' ' || key === 'enter') && event.target.closest('button,a')) return;
    if (['arrowright','arrowdown','pagedown',' '].includes(key)) { event.preventDefault(); show(index + 1); }
    else if (['arrowleft','arrowup','pageup'].includes(key)) { event.preventDefault(); show(index - 1); }
    else if (key === 'home') { event.preventDefault(); show(0); }
    else if (key === 'end') { event.preventDefault(); show(slides.length - 1); }
    else if (/^[1-8]$/.test(key)) show(Number(key) - 1);
    else if (key === 'f') toggleFullscreen();
    else if (key === 'n') toggleNotes();
    else if (key === 'o') showOverview();
    else if (key === 'escape') toggleNotes(false);
  });
  window.addEventListener('resize', resize);
  window.addEventListener('hashchange', () => show((parseInt(location.hash.slice(1), 10) || 1) - 1, false));
  show(index, false);
  resize();
})();
