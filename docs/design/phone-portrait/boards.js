/* global document */
// Static artboards only. No runtime imports, model files or persistent storage.
const glyphs = {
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
const models = [
  ['星野铃', '28.6', '刚刚'],
  ['樱庭桃', '42.1', '昨天'],
  ['水岛律', '35.8', '昨天'],
  ['薄荷海音', '31.5', '2 天前'],
  ['橘子夏', '18.3', '3 天前'],
  ['白夜凛', '46.2', '上周'],
  ['夕川枫', '25.4', '上周'],
];
const art = '<img class="rin" alt="" src="rin.png">';
const brand = '<img class="wordmark" alt="MMDoki" src="../../../public/mmdoki-wordmark.svg">';
const avatar = (i, badge = '') =>
  `<span class="avatar face-${i}">${i === 0 ? art : ''}${badge}</span>`;
const bubble = (name) => `<span class="mdk-btn mdk-btn-float">${icon(name)}</span>`;
const action = (label, name, main = false) =>
  `<span class="mdk-btn ${main ? 'mdk-btn-main' : ''}">${name ? icon(name, 19) : ''}${label}</span>`;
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
function row(i) {
  const [name, size, when] = models[i];
  return `<div class="line-item">${avatar(i)}<div class="item-label"><strong>${name}</strong><small>PMX　·　${size} MB</small></div><small>${when}</small>${chevron}</div>`;
}
function header(dark, viewer = false) {
  return `<div class="top">${viewer ? bubble('home') : ''}${brand}<span class="space"></span>${bubble(dark ? 'sun' : 'moon')}${bubble(viewer ? 'expand' : 'settings')}</div>`;
}
function sheet(title, content) {
  return `<div class="veil"><div class="mdk-sheet pop"><div class="sheet-title"><h3>${title}</h3>${icon('close')}</div>${content}</div></div>`;
}
function option(symbol, label, hint = '') {
  return `<div class="option">${icon(symbol)}<div class="item-label"><strong>${label}</strong>${hint ? `<small>${hint}</small>` : ''}</div>${chevron}</div>`;
}
function home(state, dark) {
  const first = state === 'start' || state === 'import';
  const recent = state === 'recent';
  const label = recent ? '上次打开' : state === 'temp' ? '仅本次' : '当前模型';
  let modal = '';
  if (state === 'import')
    modal = sheet(
      '导入模型',
      option('zip', '选择 ZIP', '直接打开本地模型包') +
        option('folder', '选择文件夹', '保留 PMX 和贴图的相对路径') +
        option('files', '选择文件', '可同时选取 PMX 和贴图'),
    );
  if (state === 'motion')
    modal = sheet(
      '这是动作文件',
      `<p>可为「星野铃」载入「春日舞步.vmd」，或重新选择 PMX 模型。</p><div class="pair">${action('重新选择')}${action('前往动作', 'film', true)}</div>`,
    );
  return `<div class="home mdk-stage ${first ? 'first' : ''}">
    ${header(dark)}<div class="billboard">${stars()}
      ${
        first
          ? platform + jewel()
          : art +
            `<div class="intro">
      <span class="eyebrow">${icon(recent ? 'history' : 'cube', 17)}${label}</span>
      <h2>星野铃</h2><span class="mdk-btn mdk-btn-main">${recent ? '重新打开' : '返回舞台'} ${icon('arrow', 18)}</span>
    </div>`
      }
    </div>
    <div class="landing mdk-sheet">
    ${
      first
        ? `<h2>打开你的第一个模型</h2><p>选择 ZIP 模型包，或导入 PMX 和贴图。<br>所有文件仅在本机处理。</p>
      ${action('导入模型', 'folder', true)}${action('模型库', 'layers')}`
        : `
      <div class="shortcuts">
        <div>${icon('folder', 27)}<span>导入模型</span>${chevron}</div>
        <div>${icon('layers', 27)}<span>模型库</span>${chevron}</div>
      </div>
      <div class="section-title">${icon('history', 21)}<h3>最近使用</h3><span class="space"></span><small>查看全部 ${chevron}</small></div>
      ${[1, 2, 3].map(row).join('')}`
    }
    </div>
    ${modal}
  </div>`;
}

function card(i) {
  const [name, size] = models[i];
  const badge = i === 0 ? `<span class="tag">${icon('tick', 14)}当前</span>` : '';
  return `<div class="tile ${i === 0 ? 'picked' : ''}">${avatar(i, badge)}
    <div class="tile-name"><div class="item-label"><strong>${name}</strong><small><span>PMX · </span>${size} MB</small></div>${icon('more', 20)}</div>
  </div>`;
}
function library(state) {
  const empty = state === 'empty';
  const none = state === 'none';
  let modal = '';
  if (state === 'menu')
    modal = sheet('樱庭桃', option('info', '查看详情') + option('remove', '从模型库移除'));
  if (state === 'info')
    modal = sheet(
      '模型详情',
      `${row(1)}<p>春日演出.zip / 模型 / 演出服 / 樱庭桃.pmx</p>${action('打开模型', 'cube', true)}`,
    );
  if (state === 'swap')
    modal = sheet(
      '切换到「樱庭桃」？',
      `<p>切换后，「星野铃」未暂存的姿势调整将丢失。取消后可以返回舞台，先暂存姿势。</p><div class="pair">${action('取消')}${action('继续切换', null, true)}</div>`,
    );
  if (state === 'remove')
    modal = sheet(
      '从模型库移除「樱庭桃」？',
      `<p>将清除库内的模型和贴图副本。原文件不受影响。</p><div class="pair">${action('取消')}<span class="mdk-btn danger">移除</span></div>`,
    );
  if (state === 'choose')
    modal = sheet(
      '选择模型',
      `<p>春日演出.zip</p>${option('cube', '樱庭桃.pmx', '模型 / 演出服') + option('cube', '樱庭桃.pmx', '模型 / 常服') + option('zip', '其他造型.zip', '模型 / 配件')}`,
    );
  if (state === 'loading' || state === 'error') {
    const error = state === 'error';
    modal = `<div class="veil centered"><div class="prompt">
    ${error ? icon('alert', 36) : '<span class="spinner"></span>'}
    <h3>${error ? '无法打开模型' : '正在读取模型…'}</h3>
    <p>${error ? '「樱庭桃.pmx」读取失败。<br>当前模型「星野铃」已保留。' : '樱庭桃.pmx'}</p>
    ${error ? `<div class="pair">${action('返回') + action('重试', 'refresh', true)}</div>` : action('取消')}
    </div></div>`;
  }
  return `<div class="library" data-state="${state}">
    <div class="top">${bubble('back')}<h2>模型库</h2><span class="space"></span>${empty ? '' : action('导入', 'plus', true)}</div>
    ${
      empty
        ? `<div class="empty">${jewel()}<h3>模型库还是空的</h3><p>导入模型后，选择「加入模型库」，<br>下次就能从这里打开。</p>${action('导入模型', 'folder', true)}</div>`
        : `
      <div class="lookup">${icon('search', 20)}${none ? '雪山' : '搜索模型名称'}<span class="space"></span>${none ? icon('close', 18) : ''}</div>
      ${
        none
          ? `<div class="empty">${icon('search', 40)}<h3>没有找到「雪山」</h3>${action('清除搜索')}</div>`
          : `
        <div class="section-title"><strong>全部模型</strong><small>${models.length}</small><span class="space"></span><small>${icon('sort', 17)}最近使用</small></div>
        <div class="catalog"><div class="tiles">${models.map((_, i) => card(i)).join('')}</div></div>`
      }
    `
    }
    ${modal}
  </div>`;
}
function tools(state) {
  if (state === 'materials')
    return `<div class="mdk-sheet tools materials"><div class="grip"></div>
    <div class="sheet-title">${icon('back')}<h3>材质与配件</h3><span class="space"></span><span class="text-button">全部恢复</span></div>
    <div class="filter"><div class="lookup">${icon('search', 18)}搜索材质</div><span class="text-button">${icon('hide', 18)}只看已隐藏</span></div>
    ${['耳饰', '外套', '发饰'].map((v, i) => `<div class="material"><span>${v}</span><span class="space"></span>${icon(i === 0 ? 'hide' : 'eye', 18)}${i === 0 ? '已隐藏' : '显示中'}</div>`).join('')}
    </div>`;
  return `<div class="mdk-sheet tools ${state === 'fold' ? 'fold' : ''}">
    <div class="grip"></div>
    <div class="sheet-title">${icon('sparkle', 23)}<h3>取景</h3>${icon('down', 16)}<span class="space"></span>${state === 'fold' ? '' : `<span class="text-button">${icon('layers', 18)}材质与配件 ${chevron}</span>`}</div>
    ${
      state === 'fold'
        ? ''
        : `<div class="cameras">
    ${['全身', '半身', '特写']
      .map((label, i) => {
        const chosen = i === (state === 'closeup' ? 2 : state === 'half' ? 1 : 0);
        return `<div class="mdk-choice" aria-pressed="${chosen}"><span class="crop crop-${i}">${art}</span>${chosen ? check : ''}${label}</div>`;
      })
      .join('')}
    </div>
    <div class="switches"><div>${icon('spin', 19)}自转<span></span></div><i></i><div>${icon('wire', 19)}线框<span></span></div></div>`
    }
    </div>`;
}
function viewer(state, dark) {
  const focus = state === 'focus';
  const missing = state === 'missing';
  let modal = '';
  const saved = state === 'saved';
  if (state === 'details' || saved || missing)
    modal = sheet(
      '星野铃.pmx',
      `<p>PMX · 28.6 MB · 物理已开启</p>${
        missing
          ? `<div class="warning">${icon('alert', 20)}<div><strong>有 2 张贴图未找到</strong><p>textures/jacket.png<br>textures/star.png</p></div></div>${action('重新选择文件', 'folder', true)}`
          : option('refresh', '重置物理') +
            (saved
              ? `<div class="saved">${icon('tick', 18)}已加入模型库</div>`
              : option('layers', '加入模型库', '当前仅本次打开'))
      }
    ${option('cube', '切换模型') + option('folder', '导入模型') + option('close', '关闭模型')}`,
    );
  return `<div class="viewer mdk-stage" data-view="${state}">
    <div class="stage">${stars()}${platform}<div class="framing">${art}</div>
    ${focus ? `<div class="top"><span class="space"></span>${bubble('collapse')}</div>` : header(dark, true)}
    <div class="stage-bottom">${focus ? '' : `<div class="nameplate"><div class="item-label"><strong>星野铃</strong><small>${missing ? '缺少 2 张贴图' : state === 'details' ? '仅本次' : 'PMX'}</small></div>${icon('down', 16)}</div>`}
    <span class="space"></span>${bubble('center')}</div>
    </div>
    ${
      focus
        ? ''
        : tools(state) +
          `<div class="mdk-nav">
    ${['鉴赏', '姿势', '动作', '舞台'].map((t, i) => `<div class="mdk-nav-item" ${i === 0 ? 'aria-current="page"' : ''}><span>${icon(['cube', 'pose', 'film', 'paint'][i], 21)}</span>${t}</div>`).join('')}
    </div>`
    }
    ${modal}
  </div>`;
}

const views = [
  [
    '首页',
    home,
    {
      current: '继续使用',
      start: '首次打开',
      import: '导入来源',
      temp: '仅本次打开',
      recent: '上次打开',
      motion: '误选 VMD',
    },
  ],
  [
    '模型库',
    library,
    {
      all: '全部模型',
      empty: '空模型库',
      none: '搜索无匹配',
      choose: '选择主体',
      swap: '切换确认',
      loading: '读取中',
      error: '打开失败',
      menu: '更多操作',
      info: '模型详情',
      remove: '确认移除',
    },
  ],
  [
    '鉴赏',
    viewer,
    {
      full: '全身',
      half: '半身',
      closeup: '特写',
      fold: '面板收起',
      focus: '专注模式',
      materials: '材质与配件',
      details: '当前模型 · 仅本次',
      saved: '当前模型 · 已入库',
      missing: '缺少贴图',
    },
  ],
];
const boards = document.querySelector('.boards');
const size = document.querySelector('#size');
const appearance = document.querySelector('#appearance');
const panels = views.map(([name, render, states], i) => {
  const panel = document.createElement('section');
  panel.innerHTML = `<label><b>0${i + 1}　${name}</b>
  <select aria-label="${name}状态">${Object.entries(states)
    .map(([key, value]) => `<option value="${key}">${value}</option>`)
    .join('')}</select></label>
  <div class="phone mmdoki" role="img"></div>`;
  boards.append(panel);
  const select = panel.querySelector('select');
  const phone = panel.querySelector('.phone');
  function draw() {
    phone.setAttribute('aria-label', name + ' · ' + states[select.value]);
    phone.dataset.theme = appearance.value;
    phone.innerHTML = render(select.value, appearance.value === 'dark');
  }
  select.addEventListener('change', draw);
  return { draw, select };
});
function refresh() {
  const [w, h] = size.value.split(' × ');
  boards.style.setProperty('--width', w + 'px');
  boards.style.setProperty('--height', h + 'px');
  document.documentElement.dataset.theme = appearance.value;
  panels.forEach((panel) => panel.draw());
}
appearance.addEventListener('change', refresh);
size.addEventListener('change', refresh);
document.querySelector('#reset').addEventListener('click', () => {
  panels.forEach((panel) => {
    panel.select.selectedIndex = 0;
  });
  size.selectedIndex = 3;
  refresh();
});
refresh();
