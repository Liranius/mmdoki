/* global window */
// Local art and display helpers shared by the review boards and interaction prototype.
window.MmdokiDesign = (() => {
  const glyphs = {
    heart:
      '<path d="M20 5.5C17.7 3.2 14 3.6 12 6.6 10 3.6 6.3 3.2 4 5.5 0 9.9 3.2 14.5 12 21 20.8 14.5 24 9.9 20 5.5Z"/>',
    joints:
      '<path d="m6.5 15.6 2.7-5.9m3.7-2.3 3.8 2.7"/><circle cx="5" cy="18" r="3"/><circle cx="10" cy="6.5" r="3.5"/><circle cx="19" cy="12" r="3"/>',
    undo: '<path d="M8 5 3 10l5 5M3 10h11a6 6 0 0 1 0 12" transform="translate(0 -1)"/>',
    move: '<path d="m9 5 3-3 3 3M12 3v18m-3-2 3 3 3-3M5 9l-3 3 3 3m-2-3h18m-2-3 3 3-3 3"/>',
    minus: '<path d="M5 12h14"/>',
    save: '<path d="M4 4h13l4 4v13H3V4zM8 4v6h8V4m-9 17v-7h10v7"/>',
    play: '<path fill="currentColor" d="m7 4 13 8-13 8z"/>',
    pause: '<path d="M8 5v14m8-14v14" stroke-width="4.4"/>',
    start: '<path d="M5 5v14M19 5 9 12l10 7z" fill="currentColor"/>',
    grid: '<path d="M6 5h12l4 14H2L6 5zm-2 6h16M12 5v14"/>',
    pulse: '<path d="M2 13h5l3-9 4 16 3-10 2 3h3"/>',
    book: '<path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1Zm0 0v14"/>',
    fast: '<path d="m9 6 7 6-7 6M3 8h3m-5 4h5m-3 4h3m12-11 5 7-5 7"/>',
    pinch: '<path d="M5 12V5h7m7 7v7h-7M5 5l14 14"/>',
    shield: '<path d="m12 2 8 3v7q0 6-8 10-8-4-8-10V5zM8.5 12l2.5 2.5 5-5"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M3 16v4h18v-4"/>',
    home: '<path d="M3 10.4 12 3l9 7.4V20a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
    back: '<path d="m14.5 5-7 7 7 7"/>',
    next: '<path d="m9 5 7 7-7 7"/>',
    arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
    down: '<path d="m5 9 7 7 7-7"/>',
    moon: '<path d="M20.7 13.6A9 9 0 0 1 10.4 3.3a9 9 0 1 0 10.3 10.3Z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
    settings:
      '<path d="m9 4 1-2h4l1 2 2.3 1.4 2.2.1 2 3.5-1.2 2v2l1.2 2-2 3.5-2.2.1L15 20l-1 2h-4l-1-2-2.3-1.4-2.2-.1-2-3.5 1.2-2v-2L2.5 9l2-3.5 2.2-.1z"/><circle cx="12" cy="12" r="3.5"/>',
    expand:
      '<path d="M3 9V5a2 2 0 0 1 2-2h4m6 0h4a2 2 0 0 1 2 2v4m0 6v4a2 2 0 0 1-2 2h-4m-6 0H5a2 2 0 0 1-2-2v-4"/>',
    collapse: '<path d="M9 3v6H3m12-6v6h6M3 15h6v6m12-6h-6v6"/>',
    center:
      '<circle cx="12" cy="12" r="7.7"/><circle cx="12" cy="12" r="2.6"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>',
    plus: '<path d="M12 4v16M4 12h16"/>',
    search: '<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
    history: '<path d="M3 4v6h6M3 10a9 9 0 1 1 1.1 7m7.9-10v5l3.5 2"/>',
    sort: '<path d="M4 7h10M4 12h7M4 17h4m10-13v16m-3.3-3.3L18 20l3.3-3.3"/>',
    more: '<g fill="currentColor" stroke="none"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></g>',
    cube: '<path d="M12 2 21 7v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10"/>',
    wire: '<path d="M12 2 21 7v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10M3 17l9-5 9 5M12 2v10"/>',
    pose: '<circle cx="12" cy="4" r="2" fill="currentColor" stroke="none"/><path d="M3 7.3 12 10l9-2.7M12 10v4l-5 7m5-7 5 7" stroke-width="2.5"/>',
    film: '<path d="m2.4 6.1 18-3.5.8 4-18 3.5zM3.2 10v9.3A1.7 1.7 0 0 0 5 21h14a1.7 1.7 0 0 0 1.7-1.7V10zM6.5 5.3l3 3.5M13 4l3 3.6"/>',
    paint:
      '<path d="M12 21.4a9.4 9.4 0 1 1 9.4-9.4 3 3 0 0 1-3.3 3.1h-2.5a2 2 0 0 0-1.6 3c1.2 2.1.1 3.3-2 3.3Z"/><g fill="currentColor" stroke="none"><circle cx="7" cy="12" r="1.5"/><circle cx="10" cy="7.5" r="1.5"/><circle cx="15.8" cy="8" r="1.5"/></g>',
    layers: '<path d="m12 2 10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5"/>',
    spin: '<path d="M6 7a8 8 0 1 1-1.5 8M2 4v6h6"/><path d="m10.5 9 5 3-5 3Z" fill="currentColor" stroke-width="1.1"/>',
    tick: '<path d="m5 12 4.8 4.8L19 7" stroke-width="2.6"/>',
    folder:
      '<path d="M2.4 7a2 2 0 0 1 2-2h5l2.3 2.5h7.9a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H4.4a2 2 0 0 1-2-2z"/><path d="M9 14h6m-3-3v6"/>',
    files: '<path d="M8 3h9l4 4v10H8zM4 7v14h13M16 3v5h5"/>',
    zip: '<path d="M5 2h10l4 4v16H5zM10 2v2h2v2h-2v2h2v2h-2v2m0 3h3v3h-3z"/>',
    eye: '<path d="M2 12q10-16 20 0-10 16-20 0Z"/><circle cx="12" cy="12" r="3"/>',
    hide: '<path d="m3 3 18 18M9 5q7-2 13 7l-3 4M6 7l-4 5q6 9 13 7"/>',
    alert:
      '<path d="M10.4 4a1.8 1.8 0 0 1 3.2 0L22 19a1 1 0 0 1-.9 1.5H2.9A1 1 0 0 1 2 19zM12 9v4m0 3v.2"/>',
    refresh: '<path d="M21 4v6h-6m6 0a9 9 0 1 0-.7 6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.2"/>',
    remove: '<path d="M3 6h18M9 6V3h6v3M5 7l1 14h12l1-14M10 10v7m4-7v7"/>',
    sparkle:
      '<path fill="#fec204" stroke="#241148" stroke-width="1.5" d="M10 2c1.5 6 2 7 8 8-6 1.4-6.8 2-8 8-1.4-6-2-6.6-8-8 6-1 6.6-2 8-8Z"/><path d="M19 14v7m-3.5-3.5h7" stroke-width="1.8"/>',
  };
  function icon(name, size = 22) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyphs[name]}</svg>`;
  }
  const art = '<img class="rin" alt="" src="rin.png">';
  const brand = '<img class="wordmark" alt="MMDoki" src="../../../public/mmdoki-wordmark.svg">';
  const avatar = (i, badge = '') =>
    `<span class="avatar face-${i}">${i === 0 ? art : ''}${badge}</span>`;
  const chevron = icon('next', 16);
  const check = `<span class="check">${icon('tick', 14)}</span>`;
  function stars() {
    return `<div class="sky">
    <i class="orbit"></i><i class="orbit cross"></i>
    <svg viewBox="0 0 390 420" preserveAspectRatio="none" fill="white" aria-hidden="true">
      <path d="M63 58Q65 70 76 72Q65 74 63 86Q61 74 50 72Q61 70 63 58" fill="#ffd02f" stroke="#6032c2" stroke-width="2.3"/>
      <path d="M327 108Q329 123 342 125Q329 127 327 142Q324 127 312 125Q324 123 327 108M37 247Q38 256 47 258Q38 260 37 269Q35 260 27 258Q35 256 37 247"/>
      <path d="M314 289Q315 299 324 300Q315 302 314 312Q312 302 304 300Q312 299 314 289" fill="#ffcf26" stroke="#6b3fd0" stroke-width="2"/>
      <g stroke="#fff" stroke-width="2"><circle cx="45" cy="135" r="4.5" fill="#02dfcd"/><circle cx="306" cy="63" r="3.5" fill="#af65ff"/><circle cx="352" cy="238" r="4" fill="#ff60ac"/></g>
    </svg></div>`;
  }
  const platform = '<div class="platform"></div>';
  function jewel() {
    return `<svg class="jewel" viewBox="0 0 200 190" aria-hidden="true">
  <path d="m100 171-78-76-7-36 20-29 40-5 25 19 25-19 40 5 20 29-7 36z" fill="#9576ff"/>
  <path d="M100 171 22 95 70 99Z" fill="#473bdc"/><path d="M100 171 70 99 138 99Z" fill="#8563ff"/>
  <path d="M100 171 138 99 178 95Z" fill="#329dfd"/>
  <path d="M15 59 22 95 70 99 47 58Z" fill="#9772ff"/><path d="M15 59 35 30 75 25 47 58Z" fill="#d4adff"/>
  <path d="M47 58 75 25 100 44 70 99Z" fill="#ef97ed"/><path d="M70 99 100 44 138 99Z" fill="#af91ff"/>
  <path d="m100 44 25-19 27 31-14 43Z" fill="#cda2ff"/><path d="M125 25 165 30 185 59 152 56Z" fill="#f7c1ff"/>
  <path d="M152 56 185 59 178 95 138 99Z" fill="#75deff"/>
  <path d="m29 60 11-20 26-8" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
  <path d="M139 60q2 17 18 19-16 2-18 18-2-16-18-18 16-2 18-19" fill="white"/></svg>`;
  }
  function toggle(on) {
    return `<i class="toggle ${on ? 'on' : ''}">${on ? icon('tick', 13) : ''}</i>`;
  }

  // Each still uses the same character and the same baseline at the feet.
  function still(id) {
    return id === 'peace' ? art : `<span class="still ${id}"></span>`;
  }

  function timeRuler() {
    const labels = Array.from(
      { length: 10 },
      (_, i) =>
        `<small style="left:${(i / 9) * 100}%">00:${String(i * 5).padStart(2, '0')}</small>`,
    ).join('');
    return `<span class="time-ruler">${labels}</span>`;
  }
  function scenery(id) {
    if (id === 'studio') return '';
    if (id === 'soda') return stars() + platform;
    return `<div class="sunset"><div class="halo"></div>
    <svg viewBox="0 0 390 510" preserveAspectRatio="xMidYMid slice" fill="white">
      <path opacity=".34" d="M-20 273Q4 223 52 249Q84 197 125 244Q148 205 189 241Q243 196 280 262Q315 210 363 238Q393 187 420 213V313H-20Z"/>
      <path opacity=".7" d="M-20 276Q27 247 66 273Q98 242 132 266Q173 243 205 276Q232 246 260 268Q310 226 351 264Q383 238 410 248V308H-20Z"/>
      <path opacity=".8" d="M0 303h390v2H0zm52 12h153v2H52zm184 0h115v3H236zm-208 14h85v3H28zm259 16h101v3H287zm-201 9h80v2H86z"/>
      <path d="M75 128q1 14 13 15-12 1-13 15-1-14-13-15 12-1 13-15m248 69q1 9 9 10-8 1-9 10-1-9-9-10 8-1 9-10M38 363q2 11 11 12-9 1-11 12-2-11-11-12 9-1 11-12"/>
      <circle cx="278" cy="97" r="3"/><circle cx="116" cy="187" r="2"/><circle cx="332" cy="371" r="3"/>
    </svg></div>${platform}`;
  }
  function floorGrid() {
    const rays = Array.from(
      { length: 33 },
      (_, i) => `M${200 + (i - 16) * 13} 0l${(i - 16) * 58} 110`,
    ).join('');
    const rows = [2, 6, 11, 17, 25, 36, 51, 72, 100].map((y) => `M0 ${y}h400`).join('');
    return `<svg class="floor" viewBox="0 0 400 110" preserveAspectRatio="none"><path d="${rays + rows}" fill="none" stroke="currentColor" vector-effect="non-scaling-stroke"/></svg>`;
  }
  function settingRow(symbol, title, hint, control = chevron) {
    return `<div class="setting-row">
    <span class="setting-icon ${symbol}">${icon(symbol, 21)}</span>
    <div class="setting-copy"><strong>${title}</strong>${hint ? `<small>${hint}</small>` : ''}</div>${control}
  </div>`;
  }
  return {
    icon,
    art,
    brand,
    avatar,
    chevron,
    check,
    stars,
    platform,
    jewel,
    toggle,
    still,
    timeRuler,
    scenery,
    floorGrid,
    settingRow,
  };
})();
