/* global document, window */
// Static artboards only. No runtime imports, model files or persistent storage.
const {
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
} = window.MmdokiDesign;
const models = [
  ['星野铃', '28.6', '刚刚'],
  ['樱庭桃', '42.1', '昨天'],
  ['水岛律', '35.8', '昨天'],
  ['薄荷海音', '31.5', '2 天前'],
  ['橘子夏', '18.3', '3 天前'],
  ['白夜凛', '46.2', '上周'],
  ['夕川枫', '25.4', '上周'],
];
const bubble = (name) => `<span class="mdk-btn mdk-btn-float">${icon(name)}</span>`;
const action = (label, name, main = false) =>
  `<span class="mdk-btn ${main ? 'mdk-btn-main' : ''}">${name ? icon(name, 19) : ''}${label}</span>`;
function row(i) {
  const [name, size, when] = models[i];
  return `<div class="line-item">${avatar(i)}<div class="item-label"><strong>${name}</strong><small>PMX　·　${size} MB</small></div><small>${when}</small>${chevron}</div>`;
}
function header(dark, viewer = false, recording = false) {
  const identity = recording ? `<div class="fps">${icon('pulse', 16)}60 FPS</div>` : brand;
  return `<div class="top">${viewer ? bubble('home') : ''}${identity}<span class="space"></span>${bubble(dark ? 'sun' : 'moon')}${bubble(viewer ? 'expand' : 'settings')}</div>`;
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
      ${(tablet() ? [1, 2, 3, 4, 5] : [1, 2, 3]).map(row).join('')}`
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
function quickMaterials() {
  const rows = ['耳饰', '外套', '发饰']
    .map(
      (name, i) => `<div class="material">
    <span class="swatch"></span><strong>${name}</strong><span class="space"></span>${icon(i ? 'eye' : 'hide', 18)}${i ? '显示中' : '已隐藏'}
  </div>`,
    )
    .join('');
  return `<div class="quick"><div class="sheet-title">${icon('layers', 20)}<h3>材质与配件</h3><span class="space"></span><span class="text-button">查看全部 ${chevron}</span></div>${rows}</div>`;
}

function poseStorage() {
  return `<div class="pose-storage">
    ${action('暂存姿势', 'save')}${action('恢复姿势', 'history')}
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
    <div class="sheet-title">${icon('sparkle', 23)}<h3>取景</h3>${icon('down', 16)}<span class="space"></span>${state === 'fold' || tablet() ? '' : `<span class="text-button">${icon('layers', 18)}材质与配件 ${chevron}</span>`}</div>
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
    <div class="switches"><div>${icon('spin', 19)}自转<span></span></div><i></i><div>${icon('wire', 19)}线框<span></span></div></div>${tablet() ? quickMaterials() : ''}`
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
    <div class="model-actions">${option('cube', '切换模型') + option('folder', '导入模型') + option('close', '关闭模型')}</div>`,
    );
  return workspace('cube', state, dark, focus ? '' : tools(state), {
    modal,
    subtitle: missing ? '缺少 2 张贴图' : state === 'details' ? '仅本次' : 'PMX',
  });
}

function workspace(
  active,
  state,
  dark,
  panel,
  {
    figure = art,
    backdrop = 'soda',
    grid = false,
    overlay = '',
    modal = '',
    subtitle = 'PMX',
  } = {},
) {
  const focus = state === 'focus';
  const tabs = [
    ['cube', '鉴赏'],
    ['pose', '姿势'],
    ['film', '动作'],
    ['paint', '舞台'],
  ];
  const nav = tabs
    .map(
      ([key, title]) =>
        `<div class="mdk-nav-item" ${key === active ? 'aria-current="page"' : ''}><span>${icon(key, 21)}</span>${title}</div>`,
    )
    .join('');
  return `<div class="viewer mdk-stage ${backdrop}" data-view="${state}" data-area="${active}">
    <div class="stage">${scenery(backdrop)}${grid ? floorGrid() : ''}<div class="framing">${figure}</div>
    ${focus ? `<div class="top"><span class="space"></span>${bubble('collapse')}</div>` : header(dark, true, state === 'studio-live')}
    ${overlay}
    <div class="stage-bottom">${focus ? '' : `<div class="nameplate"><div class="item-label"><strong>星野铃</strong><small>${subtitle}</small></div>${icon('down', 16)}</div>`}
    <span class="space"></span>${bubble('center')}</div>
    </div>
    ${focus ? '' : panel + `<div class="mdk-nav">${nav}</div>`}
    ${modal}
  </div>`;
}

function toolPanel(symbol, title, right, content) {
  return `<div class="mdk-sheet tools">
    <div class="grip"></div>
    <div class="sheet-title">${icon(symbol)}<h3>${title}</h3>${icon('down', 16)}<span class="space"></span>${right}</div>
    ${content}</div>`;
}

function choice(visual, label, selected) {
  return `<div class="mdk-choice" aria-pressed="${selected}">${visual}${selected ? check : ''}${label}</div>`;
}

function pose(state, dark) {
  const poses = [
    ['peace', '比耶'],
    ['heart', '比心'],
    ['leap', '跃动'],
  ];
  if (!poses.some(([key]) => key === state)) return bones(state, dark);
  const favorite = state === 'heart';
  const edit = `<span class="text-button">${icon('joints', 19)}骨骼编辑 ${chevron}</span>`;
  const panel = toolPanel(
    'sparkle',
    '姿势',
    edit,
    `
    <div class="cameras presets">${poses.map(([id, name], i) => choice(`<span class="crop crop-${i}">${still(id)}</span>`, name, state === id)).join('')}</div>
    <div class="favorite"><span class="mdk-btn mdk-btn-love" aria-pressed="${favorite}">${icon('heart', 18)}${favorite ? '已收藏' : '收藏姿势'}</span></div>${tablet() ? poseStorage() : ''}`,
  );
  return workspace('pose', state, dark, panel, { figure: still(state) });
}

function jointEditor(ik, value, percent) {
  const axes = ['X', 'Y', 'Z']
    .map((axis, i) => {
      const chosen = i === (ik ? 0 : 2);
      return `<div class="axis-control ${chosen ? 'selected' : ''}">
      <b>${axis}</b><div class="adjust">${icon('minus', 18)}<i style="--value:${chosen ? percent : 50}%"></i>${icon('plus', 18)}</div>
      <span class="numeric">${chosen ? value : ik ? '0.00' : '0°'}</span>
    </div>`;
    })
    .join('');
  const joints = ['左臂', '左肘', '左腕', '左足ＩＫ']
    .map(
      (
        name,
        i,
      ) => `<div class="joint-item ${i === 2 ? 'selected' : ''}">${icon(i === 3 ? 'move' : 'joints', 18)}${name}
    <span class="space"></span>${i === 2 ? icon('tick', 18) : ''}</div>`,
    )
    .join('');
  return `<div class="joint-editor">
    <div class="joint-list">
      <div class="lookup">${icon('search', 18)}搜索关节</div>${joints}
    </div>
    <div class="axis-panel">
      <div class="bone-row">
        <span class="bone-picker">左腕 ${icon('down', 16)}</span><span class="space"></span>
        <div class="segment"><b class="${ik ? '' : 'active'}">FK</b><b class="${ik ? 'active' : ''}">IK</b></div>
      </div>
      <div class="quantity"><strong>${ik ? '目标位移' : '局部旋转'}</strong><small>${ik ? '模型单位' : '角度'}</small></div>${axes}
    </div>
  </div>
  <div class="edit-actions">${poseStorage()}<span class="text-button">${icon('refresh', 17)}清除调整</span></div>`;
}

function bones(state, dark) {
  const ik = state === 'ik';
  const undone = state === 'undo';
  const value = ik ? '−0.60' : undone ? '0°' : '+18°';
  const percent = ik ? 35 : undone ? 50 : 60;
  const figure = `<div class="rig">${art}
    <svg class="chain" viewBox="0 0 1024 1536" fill="none" stroke="white" stroke-width="6">
      <path d="M625 337 756 482 670 580 873 580" stroke="#33236c" stroke-width="12" />
      <path d="M625 337 756 482 670 580 873 580"/>
      <g fill="#6743d8"><circle cx="625" cy="337" r="15"/><circle cx="756" cy="482" r="15"/><circle cx="670" cy="580" r="21"/></g>
    </svg>
    <span class="handle ${ik ? 'diamond' : ''}">${icon(ik ? 'move' : 'refresh', 24)}</span>
    </div>`;
  const panel = `<div class="mdk-sheet tools bones"><div class="grip"></div>
    <div class="sheet-title">${icon('joints')}<h3>骨骼编辑</h3>${icon('down', 16)}<span class="space"></span><span class="text-button">${icon('undo', 17)}撤销</span><span class="text-button finish">完成</span></div>
    ${
      tablet()
        ? jointEditor(ik, value, percent)
        : `<div class="bone-row">
      <span class="bone-picker">左腕 ${icon('down', 16)}</span>
      <div class="segment"><b class="${ik ? '' : 'active'}">FK</b><b class="${ik ? 'active' : ''}">IK</b></div>
      <span class="more">${icon('more')}</span>
    </div>
    <div class="axis-row"><strong>${ik ? '目标位移' : '局部旋转'}</strong><div class="axes">${['X', 'Y', 'Z'].map((axis) => `<b class="${axis === (ik ? 'X' : 'Z') ? 'active' : ''}">${axis}</b>`).join('')}</div><span class="numeric">${value}</span></div>
    <div class="adjust">${icon('minus', 18)}<i style="--value:${percent}%"></i>${icon('plus', 18)}</div>`
    }
  </div>`;
  let modal = '';
  if (state === 'joint')
    modal = sheet(
      '选择关节',
      `<div class="lookup">${icon('search', 18)}搜索关节</div>${option('joints', '左臂') + option('joints', '左肘') + option('tick', '左腕', '当前关节 · 支持手臂 IK') + option('move', '左足ＩＫ', '原生 IK 控制器')}`,
    );
  if (state === 'stash')
    modal = sheet(
      '姿势调整',
      option('save', '暂存姿势', '保留骨骼调整和 IK 设置，刷新后清除') +
        option('history', '恢复姿势', '恢复同一模型上次暂存的调整') +
        option('refresh', '清除调整', '回到当前帧的原动作'),
    );
  return workspace('pose', state, dark, panel, {
    figure,
    modal,
    overlay: `<div class="mini-play">${icon('play', 16)}00:00</div>`,
  });
}
function motion(state, dark) {
  const playing = state === 'playing' || state === 'focus';
  const empty = state === 'empty';
  const end = state === 'end';
  const seek = state === 'seek';
  const seconds = empty || state === 'start' ? 0 : end ? 45 : seek || state === 'paused' ? 30 : 18;
  const playhead = (seconds / 45) * 100;
  const time = '00:' + String(seconds).padStart(2, '0');
  const markers = [4, 12, 25, 51, 59, 76, 90]
    .filter((p) => Math.abs(p - playhead) > (seek ? 10 : 8))
    .map((p) => `<i style="left:${p}%"></i>`)
    .join('');
  const file = empty ? '' : `<span class="clip">春日舞步.vmd ${icon('more', 20)}</span>`;
  const timeline = `<div class="timeline" style="--value:${playhead}%">
    <b>${time}</b><span class="track">${empty ? '' : (tablet() ? timeRuler() : '') + markers + '<span class="knob"></span>'}</span>
    <span>${empty ? '--:--' : '00:45'}</span>
  </div>`;
  const control = `<span aria-pressed="${playing}" class="mdk-btn transport ${playing ? 'mdk-btn-live' : 'mdk-btn-main'}">${icon(playing ? 'pause' : end ? 'refresh' : 'play', 26)}</span>`;
  const status = empty
    ? '选择动作文件后即可播放'
    : playing
      ? '播放中'
      : end
        ? '重播'
        : seek
          ? '定位中'
          : '已暂停';
  const panel = toolPanel(
    'film',
    '动作',
    file,
    `
    <div class="motion-info">
      <span class="status ${playing ? 'live' : ''}">${playing ? '<i></i>' : ''}${status}</span>
      <span class="space"></span>${empty ? '' : `<small>第 ${seconds * 30} 帧</small>`}
    </div>
    ${timeline}
    <div class="transport-row">
      ${empty ? control + action('载入 VMD', 'folder', true) : `<span class="restart">${icon('start', 20)}回到开头</span>${control}<span class="speed">1× ${icon('down', 16)}</span>`}
    </div>`,
  );
  let modal = '';
  if (state === 'speed')
    modal = sheet(
      '播放速度',
      `<div class="rates">${['0.5×', '1×', '1.5×', '2×'].map((rate, i) => `<b class="${i === 1 ? 'active' : ''}">${rate}</b>`).join('')}</div>`,
    );
  if (state === 'file')
    modal = sheet(
      '春日舞步.vmd',
      option('folder', '更换动作') + option('remove', '移除动作', '保留手动隐藏的材质'),
    );
  if (state === 'error')
    modal = sheet(
      '无法载入动作',
      `<p>「夜风.vmd」没有匹配的骨骼或表情。已保留「春日舞步」和当前姿势调整。</p><div class="pair">${action('返回') + action('重新选择', 'folder', true)}</div>`,
    );
  return workspace('film', state, dark, panel, {
    figure: still(seconds === 0 || end ? 'peace' : seconds === 30 ? 'heart' : 'leap'),
    modal,
  });
}

function stage(state, dark) {
  const [backdrop, layer] = state.split('-');
  const live = layer === 'live';
  const choices = [
    ['soda', '心动汽水'],
    ['peach', '蜜桃夕照'],
    ['studio', '素色影棚'],
  ];
  const panel = toolPanel(
    'paint',
    '背景',
    '',
    `
    <div class="cameras">${choices.map(([id, label]) => choice(`<span class="crop sample ${id}">${scenery(id)}</span>`, label, id === backdrop)).join('')}</div>
    <div class="grid-toggle">${icon('grid', 20)}地面网格<span class="space"></span>${toggle(layer === 'grid')}</div>`,
  );
  return workspace('paint', state, dark, panel, {
    backdrop,
    grid: layer === 'grid',
    overlay: live ? `<div class="mini-play">${icon('pause', 16)}00:18</div>` : '',
    figure: live ? still('leap') : art,
  });
}
function settings(state, dark) {
  const follow = state !== 'manual';
  const recording = state === 'report';
  const report = recording || state === 'diagnostics';
  const help = state === 'help';
  const title = report ? '性能诊断' : help ? '操作说明' : '设置';
  const top = `<div class="top">${bubble('back')}<h2>${title}</h2></div>`;
  let content;
  if (help) {
    content = `<h3>画布手势</h3><div class="group">
      ${settingRow('refresh', '单指拖动', '环绕模型查看。', '')}
      ${settingRow('pinch', '双指捏合', '拉近或拉远镜头。', '')}
      ${settingRow('joints', '轻点关节', '先打开「姿势 → 骨骼编辑」。重叠的关节可从列表选择。', '')}
      ${settingRow('move', '拖动手柄', '圆形左右拖动旋转，菱形沿屏幕平面移动。', '')}
      </div>
      <h3>本地文件</h3><div class="group">
      ${settingRow('zip', '导入模型', '在首页选择 ZIP 模型包，或一起选择 PMX 和贴图。', '')}
      ${settingRow('film', '播放动作', '打开模型后，在「动作」中载入 VMD。', '')}</div>`;
  } else if (report) {
    content = `<div class="group">
      ${settingRow('pulse', recording ? '正在记录' : '本页记录', recording ? '可点画布上的帧率查看报告。' : '开启后记录帧率、输入延迟与资源数量。', '')}
      <div class="report-body">
      ${
        recording
          ? `<div class="metrics"><div><small>帧率</small><strong>60 <small>FPS</small></strong></div><div><small>输入延迟</small><strong>12 <small>ms</small></strong></div></div>
      ${option('layers', '场景记录', '3 条记录')}${action('保存报告', 'download', true) + action('结束并清空')}`
          : action('开始记录', 'pulse', true)
      }
      </div></div>
      <p class="notice">刷新后清空记录。报告仅保存在本机，不含文件名、路径或素材。</p>`;
  } else {
    const picked = follow ? 'system' : dark ? 'night' : 'day';
    const themes = [
      ['system', '跟随系统'],
      ['day', '浅色'],
      ['night', '深色'],
    ];
    content = `<h3>外观</h3>
      <div class="group">
        <div class="cameras themes">${themes.map(([key, label]) => choice(`<span class="crop theme-preview ${key}"><i></i><i></i></span>`, label, key === picked)).join('')}</div>
        ${settingRow('fast', '减少动态效果', '减少界面动效，模型播放不受影响', toggle(state === 'reduce'))}
      </div>
      <h3>帮助与诊断</h3>
      <div class="group">
        ${settingRow('book', '操作说明', '导入文件、画布手势与骨骼编辑')}
        ${settingRow('pulse', '性能诊断', '帧率、延迟与资源记录', `<small>未开启</small>${chevron}`)}
      </div>
      <div class="local-mark">${brand}<small>${icon('shield', 15)}模型与动作仅在本机处理</small></div>`;
  }
  return `<div class="library preferences" data-state="${state}">${top}<div class="preferences-body">${content}</div></div>`;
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
  [
    '姿势',
    pose,
    {
      heart: '比心 · 已收藏',
      peace: '比耶',
      leap: '跃动',
      fk: '骨骼 · FK 旋转',
      ik: '骨骼 · IK 移动',
      undo: '撤销后',
      joint: '选择关节',
      stash: '暂存与恢复',
    },
  ],
  [
    '动作',
    motion,
    {
      playing: '播放中',
      start: '已载入 · 起点',
      empty: '未载入',
      paused: '暂停',
      seek: '拖动定位',
      end: '播放结束',
      speed: '倍速',
      file: '更换与移除',
      error: '载入失败',
      focus: '播放中 · 专注',
    },
  ],
  [
    '舞台',
    stage,
    {
      peach: '蜜桃夕照',
      'peach-grid': '蜜桃夕照 · 网格',
      soda: '心动汽水',
      'soda-grid': '心动汽水 · 网格',
      studio: '素色影棚',
      'studio-grid': '素色影棚 · 网格',
      'studio-live': '播放与性能诊断',
    },
  ],
  [
    '设置',
    settings,
    {
      system: '跟随系统',
      manual: '手动主题',
      reduce: '减少动态效果',
      help: '操作说明',
      diagnostics: '性能诊断',
      report: '本页报告',
    },
  ],
];
const boards = document.querySelector('.boards');
const size = document.querySelector('#size');
const device = document.querySelector('#device');
const single = document.querySelector('#screen');
const fitWindow = document.querySelector('#fit');
const tablet = () => device.value === 'tablet';
const orientation = document.querySelector('#orientation');
const portraitSizes = Array.from(size.options, (option) => option.text.split(' × '));
const tabletSizes = [
  [600, 960],
  [768, 1024],
  [800, 1280],
  [834, 1194],
  [1024, 1366],
];
const appearance = document.querySelector('#appearance');
const collection = document.querySelector('#collection');
const panels = views.map(([name, render, states], i) => {
  const option = document.createElement('option');
  option.textContent = name;
  single.append(option);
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
  select.addEventListener('change', () => {
    single.selectedIndex = i;
    draw();
  });
  return { draw, select, panel, group: i < 3 ? 'start' : 'edit' };
});
function fit() {
  const count = panels.filter(({ panel }) => !panel.hidden).length;
  const [width, height] = size.value.split(' × ').map(Number);
  if (tablet()) {
    const available = window.innerHeight - boards.offsetTop - 82;
    const fitHeight = fitWindow.checked ? Math.max(0.45, available / height) : 1;
    boards.style.setProperty('--scale', Math.min(1, fitHeight, boards.clientWidth / width));
    return;
  }
  const gap = parseFloat(window.getComputedStyle(boards).columnGap);
  const ratio = (columns) => (boards.clientWidth - gap * (columns - 1)) / (width * columns);
  const scale = [count, 2].map(ratio).find((value) => value >= 0.72);
  boards.style.setProperty('--scale', Math.min(1, scale ?? ratio(1)));
}
function resizeBoards() {
  const landscape = orientation.value === 'landscape';
  boards.dataset.orientation = orientation.value;
  const sizes = tablet() ? tabletSizes : portraitSizes;
  for (const [i, [width, height]] of sizes.entries()) {
    size.options[i].text = (landscape ? [height, width] : [width, height]).join(' × ');
  }
  const [w, h] = size.value.split(' × ');
  boards.style.setProperty('--width', w + 'px');
  boards.style.setProperty('--height', h + 'px');
  fit();
}
function refresh() {
  document.documentElement.dataset.theme = appearance.value;
  collection.parentElement.hidden = tablet();
  single.parentElement.hidden = !tablet();
  fitWindow.parentElement.hidden = !tablet();
  panels.forEach(({ draw, panel, group }, i) => {
    panel.hidden = tablet() ? single.selectedIndex !== i : group !== collection.value;
    if (!panel.hidden) draw();
  });
  resizeBoards();
}
window.addEventListener('resize', fit);
const initial = window.location.hash;
device.value = initial.startsWith('#tablet') ? 'tablet' : 'phone';
orientation.value = initial.endsWith('landscape') ? 'landscape' : 'portrait';
const poseIndex = views.findIndex(([, render]) => render === pose);
single.selectedIndex = poseIndex;
function resetBoards() {
  panels.forEach(({ select }) => {
    select.selectedIndex = 0;
  });
  if (tablet()) panels[poseIndex].select.value = 'ik';
  size.selectedIndex = 3;
  refresh();
}
device.addEventListener('change', () => {
  collection.value = panels[single.selectedIndex].group;
  refresh();
});
single.addEventListener('change', refresh);
fitWindow.addEventListener('change', fit);
orientation.addEventListener('change', resizeBoards);
collection.addEventListener('change', () => {
  single.selectedIndex = panels.findIndex(({ group }) => group === collection.value);
  refresh();
});
appearance.addEventListener('change', refresh);
size.addEventListener('change', resizeBoards);
document.querySelector('#reset').addEventListener('click', resetBoards);
resetBoards();
