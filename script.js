'use strict';
(() => {
  const stage = document.querySelector('#stage');
  const slides = [...document.querySelectorAll('.slide')];
  const notes = window.PRESENTATION_NOTES || [];
  const notesPanel = document.querySelector('#notesPanel');
  const backdrop = document.querySelector('#dialogBackdrop');
  const dialogBody = document.querySelector('#dialogBody');
  const timerButton = document.querySelector('#timerBtn');
  let index = Math.max(0, Math.min(slides.length - 1, (parseInt(location.hash.slice(1), 10) || 1) - 1));
  let returnFocus = null;
  let elapsed = 0;
  let startedAt = null;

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
  function formatTime(ms) {
    const seconds = Math.floor(ms / 1000);
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  }
  function updateTimer() {
    const current = elapsed + (startedAt === null ? 0 : performance.now() - startedAt);
    document.querySelector('#timer').textContent = formatTime(current);
    stage.classList.toggle('timer-over', current >= 210000);
  }
  function toggleTimer() {
    if (startedAt === null) startedAt = performance.now();
    else { elapsed += performance.now() - startedAt; startedAt = null; }
    const running = startedAt !== null;
    stage.classList.toggle('timer-running', running);
    timerButton.setAttribute('aria-label', running ? '暫停排練計時' : '開始排練計時');
    timerButton.setAttribute('aria-pressed', String(running));
    updateTimer();
  }
  function resetTimer() {
    elapsed = 0; startedAt = null;
    stage.classList.remove('timer-running', 'timer-over');
    timerButton.setAttribute('aria-label', '開始排練計時');
    timerButton.setAttribute('aria-pressed', 'false');
    updateTimer();
  }
  function toggleNotes(force) {
    notesPanel.hidden = force === undefined ? !notesPanel.hidden : !force;
    document.querySelector('#notesBtn').setAttribute('aria-expanded', String(!notesPanel.hidden));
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
    openDialog('頁面總覽', `<ol class="overview-list">${slides.map((s, i) => `<li><button data-slide="${i}" class="${i === index ? 'current' : ''}"><span>${i + 1}</span>${s.dataset.title}</button></li>`).join('')}</ol><p class="source-detail">方向鍵換頁，F 全螢幕，N 講稿，T 開始或暫停計時。雙擊時間可歸零。</p>`);
    dialogBody.querySelectorAll('[data-slide]').forEach(button => button.addEventListener('click', () => { show(Number(button.dataset.slide)); closeDialog(); }));
  }
  function sourceLink(url, title, text) {
    return `<li><a href="${url}" target="_blank" rel="noopener noreferrer">${title}</a><span class="source-detail">${text}</span></li>`;
  }
  function showSources() {
    const sources = [
      ['https://www.energy.gov/science/doe-explainsnuclear-fission', '美國能源部：核裂變', '第2頁：原子核分裂並釋放能量的科學概念。'],
      ['https://www.eia.gov/energyexplained/nuclear/', '美國能源資訊署：核能說明', '第2頁：裂變釋出能量和中子，可能引發連鎖反應。'],
      ['https://www.icrc.org/en/document/nuclear-weapons', '紅十字國際委員會：核武器', '第3至4頁：熱、衝擊波、輻射及對人道救援和長期健康的影響。'],
      ['https://www.nature.com/articles/s43016-022-00573-0', 'Xia等人，Nature Food（2022）', '第5頁：核戰煙塵對氣候、農業與糧食供應的情境模型。DOI：10.1038/s43016-022-00573-0。'],
      ['https://www.rutgers.edu/news/nuclear-war-would-cause-global-famine-and-kill-billions-rutgers-led-study-finds', '羅格斯大學：核戰與全球糧食研究說明', '第5頁：研究作者所屬大學對模擬方法與限制的說明。'],
      ['https://home.nps.gov/articles/endingthearmsrace-start.htm', '美國國家公園管理局：結束軍備競賽與START', '第4及6頁：報復威脅、核威懾、相互保證毀滅，以及遇襲後仍有報復能力的概念。'],
      ['https://www.gov.uk/guidance/the-uks-nuclear-deterrent-the-facts', '英國政府：核威懾事實說明', '第7頁：以英國為例，核武使用須由首相授權。'],
      ['https://www.icrc.org/en/document/nuclear-weapons-icrc-statement-unidir-2017', '紅十字國際委員會：2017年UNIDIR發言', '第4及7頁：錯誤警報、溝通失敗、誤判及升級風險。未引用其當年庫存數字。']
    ];
    const images = [
      ['https://npgallery.nps.gov/AssetDetail/c212b977-b0e2-4736-9759-8ed40caf0405', '封面：三位一體核試歷史照片', '美國國家公園管理局／洛斯阿拉莫斯國家實驗室。來源標示為公有領域。'],
      ['https://www.hiroshimacvb.jp/download/photo/', '第4頁：今日廣島的原爆圓頂', '照片提供：公益財團法人廣島觀光會議局。依提供方要求保留原文署名：写真提供：公益財団法人広島観光コンベンションビューロー。'],
      ['https://fonts.google.com/noto/specimen/Noto+Sans+TC', '字型：Noto Sans TC', '依SIL Open Font License使用，授權文字隨網站保存。']
    ];
    openDialog('資料與圖片來源', `<p>第7頁為小組觀點。科學影響以條件與研究假設表述，未把一次核爆等同全球毀滅。</p><h3>內容依據</h3><ol>${sources.map(s => sourceLink(...s)).join('')}</ol><h3>圖片與字型</h3><ul>${images.map(s => sourceLink(...s)).join('')}</ul><p class="source-detail">核裂變、核威懾、核爆與氣候圖為概念示意，沒有表示實際爆炸範圍或預測特定戰爭結果。資料查核日期：2026年12月10日。</p>`);
  }

  document.querySelector('#prevBtn').addEventListener('click', () => show(index - 1));
  document.querySelector('#nextBtn').addEventListener('click', () => show(index + 1));
  document.querySelector('#overviewBtn').addEventListener('click', showOverview);
  document.querySelector('#notesBtn').addEventListener('click', () => toggleNotes());
  document.querySelector('#closeNotes').addEventListener('click', () => toggleNotes(false));
  document.querySelector('#sourcesBtn').addEventListener('click', showSources);
  document.querySelector('#fullscreenBtn').addEventListener('click', toggleFullscreen);
  document.querySelector('#closeDialog').addEventListener('click', closeDialog);
  backdrop.addEventListener('click', event => { if (event.target === backdrop) closeDialog(); });
  timerButton.addEventListener('click', toggleTimer);
  timerButton.addEventListener('dblclick', resetTimer);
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
    else if (key === 't') toggleTimer();
    else if (key === 'escape') toggleNotes(false);
  });
  window.addEventListener('resize', resize);
  window.addEventListener('hashchange', () => show((parseInt(location.hash.slice(1), 10) || 1) - 1, false));
  setInterval(updateTimer, 200);
  show(index, false);
  resize();
})();
