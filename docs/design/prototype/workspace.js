/* global window, document */
window.createWorkspace = function ({
  state,
  root,
  render,
  notice,
  modal,
  dismiss,
  theme,
  button,
  action,
  option,
  float,
  samples,
  library,
}) {
  const { icon, art, brand, chevron, check, scenery, floorGrid, still, toggle, timeRuler } =
    window.MmdokiDesign;
  const tabs = { cube: '鉴赏', pose: '姿势', film: '动作', paint: '舞台' };
  const poses = { peace: '比耶', heart: '比心', leap: '跃动' };
  const scenes = { soda: '心动汽水', peach: '蜜桃夕照', studio: '素色影棚' };
  const jointNames = ['左臂', '左肘', '左腕'];
  const axes = ['X', 'Y', 'Z'];
  // The ruler, pose picker and visible illustration all read the same sample track.
  const keyframes = [
    [0, 'peace'],
    [54, 'heart'],
    [162, 'leap'],
    [338, 'peace'],
    [540, 'leap'],
    [689, 'heart'],
    [797, 'peace'],
    [900, 'heart'],
    [1026, 'leap'],
    [1215, 'heart'],
    [1350, 'peace'],
  ];
  const endFrame = keyframes.at(-1)[0];
  const clamp = (x, min, max) => Math.min(max, Math.max(x, min));
  const spacer = '<span class="space"></span>';
  const pressed = (on) => `aria-pressed="${on}"`;
  const isTablet = () => Math.min(root.clientWidth, root.clientHeight) >= 600;
  const q = (selector) => root.querySelector(selector);
  const clock = (frame) => '00:' + String(Math.floor(frame / 30)).padStart(2, '0');
  const emptyPose = () => ({
    ik: false,
    rotation: jointNames.map(() => [0, 0, 0]),
    position: [0, 0, 0],
  });
  const camera = () => ({ preset: 0, x: 0, y: 0, zoom: 1 });
  function create(id, missing) {
    return {
      id,
      missing,
      area: 'cube',
      camera: camera(),
      folded: new Set(),
      focus: false,
      hidden: new Set(),
      materials: false,
      filter: '',
      hiddenOnly: false,
      spin: false,
      wire: false,
      pose: 'peace',
      bones: false,
      joint: 2,
      axis: 2,
      adjust: emptyPose(),
      history: [],
      motion: null,
      frame: 0,
      speed: 1,
      playing: false,
    };
  }
  const matches = () => state.stash?.id === state.scene.id;
  function dirty() {
    if (!state.scene) return false;
    const pose = JSON.stringify(state.scene.adjust);
    return (
      pose !== JSON.stringify(emptyPose()) &&
      !(matches() && pose === JSON.stringify(state.stash.pose))
    );
  }
  const ik = (s) => s.joint === 2 && s.adjust.ik;
  const values = (s) => (ik(s) ? s.adjust.position : s.adjust.rotation[s.joint]);
  const limit = (s) => (ik(s) ? 2 : 180);
  const formatted = (s, i) => (ik(s) ? values(s)[i].toFixed(2) : values(s)[i] + '°');
  const stagePose = (s) =>
    s.motion ? keyframes.findLast(([frame]) => frame <= s.frame)[1] : s.pose;
  const choice = (key, label, picture, on) =>
    button(key, picture + (on ? check : '') + label, 'mdk-choice', label, pressed(on));
  function title(s, label, extra = '') {
    const folded = s.folded.has(s.area);
    return `<div class="sheet-title">${button('fold', icon(s.area, 21) + `<span>${label}</span>` + icon('down', 16), 'panel-toggle', folded ? '展开面板' : '收起面板', `data-gesture="panel" aria-expanded="${!folded}"`)}${spacer}${extra}</div>`;
  }
  const materials = (s) => (s.id ? ['星翼', '星环', '星芒'] : ['星环', '星芒']);
  function rows(s) {
    return (
      materials(s)
        .filter((name) => name.includes(s.filter.trim()) && (!s.hiddenOnly || s.hidden.has(name)))
        .map((name) => {
          const hidden = s.hidden.has(name);
          return button(
            'material:' + name,
            `<span>${name}</span>${spacer}${icon(hidden ? 'hide' : 'eye', 18)}${hidden ? '已隐藏' : '显示中'}`,
            'material',
            name + (hidden ? '已隐藏' : '显示中'),
            pressed(!hidden),
          );
        })
        .join('') || '<p class="hint">没有匹配的材质</p>'
    );
  }
  function viewer(s) {
    const link = button(
      'materials',
      (isTablet() ? '查看全部' : icon('layers', 18) + '材质与配件') + chevron,
      'text-button',
    );
    if (s.materials)
      return (
        title(s, '材质', button('materials', '返回取景', 'text-button')) +
        `<div class="filter"><label class="lookup">${icon('search', 18)}<input type="search" id="material-query" placeholder="搜索材质" aria-label="搜索材质"></label>
     ${button('hidden-only', icon('hide', 18) + '只看已隐藏', 'text-button', '', pressed(s.hiddenOnly))}</div><div id="material-list">${rows(s)}</div>${button('show-all', '全部恢复', 'text-button')}`
      );
    const presets = ['全身', '半身', '特写']
      .map((name, i) =>
        choice(
          'frame:' + i,
          name,
          `<span class="crop crop-${i}">${art}</span>`,
          s.camera.preset === i,
        ),
      )
      .join('');
    const switcher = (k, label) =>
      `<div>${button(k, icon(k, 18) + label + '<span></span>', 'switch-control', label, pressed(s[k]))}</div>`;
    return (
      title(s, '取景', isTablet() ? '' : link) +
      `<div class="cameras">${presets}</div><div class="switches">${switcher('spin', '自转')}<i></i>${switcher('wire', '线框')}</div>` +
      (isTablet()
        ? `<div class="quick"><div class="sheet-title">${icon('layers', 20)}<h3>材质与配件</h3>${spacer}${link}</div>${rows(s)}</div>`
        : '')
    );
  }
  const storage = () =>
    `<div class="pose-storage">${action('stash', '暂存姿势', 'save') + action('restore', '恢复姿势', 'history')}</div>`;
  function pose(s) {
    if (s.bones) return editor(s);
    const favorite = state.favorites.has(s.pose);
    return (
      title(s, '姿势', button('bones', icon('joints', 19) + '骨骼编辑' + chevron, 'text-button')) +
      `<div class="cameras presets">${Object.entries(poses)
        .map(([key, name], i) =>
          choice(
            'pose:' + key,
            name,
            `<span class="crop crop-${i}">${still(key)}</span>`,
            s.pose === key,
          ),
        )
        .join('')}</div>
   <div class="favorite">${button('favorite', icon('heart', 18) + (favorite ? '已收藏' : '收藏姿势'), 'mdk-btn mdk-btn-love', '', pressed(favorite))}</div>${isTablet() ? storage() : ''}`
    );
  }
  function jointButtons(s) {
    return jointNames
      .map((name, i) =>
        button(
          'joint:' + i,
          icon('joints', 18) + name + spacer + (s.joint === i ? icon('tick', 18) : ''),
          'joint-item ' + (s.joint === i ? 'selected' : ''),
          name,
          pressed(s.joint === i),
        ),
      )
      .join('');
  }
  function editor(s) {
    const undo = button(
      'undo',
      icon('undo', 17) + '撤销',
      'text-button',
      '',
      s.history.length ? '' : 'disabled',
    );
    const done = button('bones', '完成', 'text-button finish');
    const mode = ik(s);
    const picker = button(
      'joints',
      jointNames[s.joint] + icon('down', 16),
      'bone-picker',
      '选择关节',
    );
    const modes = ['FK', 'IK']
      .map((label, i) =>
        button(
          'mode:' + i,
          label,
          !!i === mode ? 'active' : '',
          label,
          pressed(!!i === mode) + (i && s.joint !== 2 ? ' disabled' : ''),
        ),
      )
      .join('');
    const row = `<div class="bone-row">${picker}<div class="segment">${modes}</div>${isTablet() ? '' : button('pose-menu', icon('more'), 'square', '姿势调整')}</div>`;
    const label = mode ? '目标位移' : '局部旋转';
    const axis = (i) =>
      button(
        'axis:' + i,
        axes[i],
        s.axis === i ? 'active' : '',
        axes[i] + ' 轴',
        pressed(s.axis === i),
      );
    const number = (i) =>
      button('number:' + i, formatted(s, i), 'numeric', axes[i] + ' 轴数值', `data-value="${i}"`);
    const slider = (
      i,
    ) => `<div class="adjust">${button('minus:' + i, icon('minus', 18), 'square', '减小 ' + axes[i])}
    <input data-axis="${i}" type="range" min="-${limit(s)}" max="${limit(s)}" step="${mode ? 0.01 : 1}" value="${values(s)[i]}" aria-label="${axes[i]} 轴${label}">
    ${button('plus:' + i, icon('plus', 18), 'square', '增大 ' + axes[i])}</div>`;
    const top = title(s, '骨骼编辑', undo + done);
    if (!isTablet())
      return (
        top +
        row +
        `<div class="axis-row"><strong>${label}</strong><div class="axes">${axes.map((_, i) => axis(i)).join('')}</div>${number(s.axis)}</div>${slider(s.axis)}`
      );
    return (
      top +
      `<div class="joint-editor"><div class="joint-list">${button('joints', icon('search', 18) + '搜索关节', 'lookup')}${jointButtons(s)}</div>
   <div class="axis-panel">${row}<div class="quantity"><strong>${label}</strong><small>${mode ? '模型单位' : '角度'}</small></div>
   ${axes.map((_, i) => `<div class="axis-control">${axis(i) + slider(i) + number(i)}</div>`).join('')}</div></div>
   <div class="edit-actions">${storage()}${button('clear', icon('refresh', 17) + '清除调整', 'text-button')}</div>`
    );
  }
  function motion(s) {
    const file = s.motion ? button('file', s.motion + icon('more', 20), 'clip', '动作文件') : '';
    const play = button(
      'play',
      '',
      'mdk-btn transport mdk-btn-main',
      '播放',
      s.motion ? '' : 'disabled',
    );
    const controls = s.motion
      ? button('start', icon('start', 19) + '回到开头', 'restart') +
        play +
        button('speed', s.speed + '×' + icon('down', 16), 'speed', '播放速度')
      : play + action('motion', '载入 VMD', 'folder', true);
    const markers = keyframes
      .slice(1, -1)
      .map(([frame]) => `<i style="left:${(100 * frame) / endFrame}%"></i>`)
      .join('');
    return (
      title(s, '动作', file) +
      `<div class="motion-info"><span class="status"></span>${spacer}<small></small></div>
   <div class="timeline" ${s.motion ? `role="slider" tabindex="0" aria-label="动作时间轴" aria-valuemin="0" aria-valuemax="${endFrame}" data-gesture="timeline"` : ''}>
     <b></b><span class="track">${s.motion ? (isTablet() ? timeRuler() : '') + markers + '<span class="knob"></span>' : ''}</span><span>${s.motion ? '00:45' : '--:--'}</span>
   </div><div class="transport-row">${controls}</div>`
    );
  }
  function paint(s) {
    return (
      title(s, '背景') +
      `<div class="cameras">${Object.entries(scenes)
        .map(([id, name]) =>
          choice(
            'scene:' + id,
            name,
            `<span class="crop sample ${id}">${scenery(id)}</span>`,
            id === state.backdrop,
          ),
        )
        .join('')}</div>` +
      button(
        'grid',
        icon('grid', 20) + '地面网格' + spacer + toggle(state.grid),
        'grid-toggle',
        '地面网格',
        pressed(state.grid),
      )
    );
  }

  // Coordinates describe the three original stills, in percentages of the figure box.
  const points = {
    peace: [
      [61, 22],
      [74, 31],
      [65, 38],
    ],
    heart: [
      [61, 22],
      [68, 33],
      [55, 26],
    ],
    leap: [
      [61, 23],
      [65, 33],
      [77, 39],
    ],
  };
  function figure(s, editing) {
    const parts = materials(s).filter((x) => !s.hidden.has(x));
    const wings = parts.includes('星翼')
      ? `<svg class="wings" viewBox="0 0 200 140" aria-hidden="true">
        <g id="feathers" stroke="white" stroke-width="1.4" stroke-linejoin="round">
          <path d="M92 80Q4 54 3 4Q22 26 59 26L92 55Z" fill="#5bf6ebda"/>
          <path d="M92 87Q38 86 14 42Q52 63 85 58Z" fill="#78ceffed"/>
          <path d="M90 96Q56 93 36 71L90 76Z" fill="#b185ff"/>
          <path d="M34 23Q35 32 44 33Q35 34 34 43Q33 34 24 33Q33 32 34 23Z" fill="white"/>
        </g><use href="#feathers" transform="translate(200 0) scale(-1 1)"/></svg>`
      : '';
    return `<div class="figure">${wings}
     ${parts.includes('星环') ? '<span class="halo-ring"></span>' : ''}
     <div class="drawing">${still(stagePose(s))}</div>
     ${parts.includes('星芒') ? '<span class="charm">✦</span>' : ''}
     ${s.wire ? '<svg class="guide" viewBox="0 0 100 150"><path d="M35 28L65 28L60 77H40ZM35 28L60 77M65 28L40 77M40 77L32 143M60 77L69 143M50 28V11"/></svg>' : ''}
     </div>
     ${
       editing
         ? `<svg class="joint-lines"><polyline/><line/></svg>
     ${jointNames.map((name, i) => `<span class="dot" data-point="${i}"></span>`).join('')}
     ${button('handle', icon(ik(s) ? 'move' : 'refresh', 23), 'handle ' + (ik(s) ? 'diamond' : ''), jointNames[s.joint] + '手柄', 'data-gesture="handle"')}`
         : ''
     }`;
  }
  function view() {
    const s = state.scene;
    const fold = s.folded.has(s.area),
      id = s.id;
    const editing = s.area === 'pose' && s.bones && !fold && !s.focus;
    const top = s.focus
      ? spacer + float('focus', 'collapse', '退出专注')
      : float('home', 'home', '首页') +
        (state.prefs.record
          ? button('report', icon('pulse', 16) + '60 FPS', 'fps', '性能诊断')
          : brand) +
        spacer +
        theme() +
        float('focus', 'expand', '专注模式');
    const subtitle = s.missing ? '缺少 2 张贴图' : library.includes(id) ? 'PMX' : '仅本次';
    const nameplate = button(
      'model',
      `<span class="item-label"><strong>${samples[id].name}</strong><small>${subtitle}</small></span>${icon('down', 16)}`,
      'nameplate',
      '当前模型',
    );
    const nav = Object.entries(tabs)
      .map(([key, name]) =>
        button(
          'tab:' + key,
          `<span>${icon(key, 21)}</span>${name}`,
          'mdk-nav-item',
          name,
          key === s.area ? 'aria-current="page"' : '',
        ),
      )
      .join('');
    const kind = s.focus
      ? 'focus'
      : fold
        ? 'fold'
        : s.area === 'film' && !s.motion
          ? 'empty'
          : 'full';
    const content = fold
      ? title(s, tabs[s.area])
      : { cube: viewer, pose, film: motion, paint }[s.area](s);
    const className = fold
      ? 'fold'
      : editing
        ? 'bones'
        : s.area === 'cube' && s.materials
          ? 'materials'
          : '';
    return `<div class="viewer mdk-stage ${state.backdrop}" data-area="${fold ? 'collapsed' : s.area}" data-view="${kind}">
    <div class="stage">${scenery(state.backdrop)}${state.grid ? floorGrid() : ''}
    <div class="framing" data-gesture="camera" tabindex="0" aria-label="模型画布，方向键移动，加减键缩放">${figure(s, editing)}</div>
    <div class="top">${top}</div>
    ${!s.focus && s.motion && (s.area !== 'film' || fold) ? button('play', '', 'mini-play', '播放') : ''}
    <div class="stage-bottom">${s.focus ? '' : nameplate}${spacer}${float('center', 'center', '取景复位')}</div></div>
    ${s.focus ? '' : `<div class="mdk-sheet tools ${className}" data-scroll="${s.area}-${className}"><div class="grip" data-gesture="panel"></div>${content}</div><nav class="mdk-nav" aria-label="工作区">${nav}</nav>`}
   </div>`;
  }
  function updateGuide(s) {
    const handle = q('.handle');
    if (!handle) return;
    const rect = q('.figure').getBoundingClientRect(),
      box = q('.framing').getBoundingClientRect();
    const coords = points[stagePose(s)].map(([x, y], i) => {
      const [rx, ry, rz] = s.adjust.rotation[i];
      const [dx, dy, dz] = i === 2 && s.adjust.ik ? s.adjust.position : [0, 0, 0];
      const px = rect.left - box.left + rect.width * (x / 100 + rz / 1400 + dx / 9 + dz / 36);
      const py = rect.top - box.top + rect.height * (y / 100 - rx / 2400 - dy / 13 + ry / 2800);
      const dot = q('[data-point="' + i + '"]');
      dot.style.left = px + 'px';
      dot.style.top = py + 'px';
      dot.classList.toggle('picked', s.joint === i);
      return [px, py];
    });
    const [x, y] = coords[s.joint];
    const hx = clamp(x + 65, 38, box.width - 38);
    const player = q('.mini-play')?.getBoundingClientRect();
    const top = player && hx + 38 > player.left - box.left ? player.bottom - box.top + 38 : 96;
    const hy = clamp(y, top, box.height - 96);
    q('.joint-lines polyline').setAttribute('points', coords.join(' '));
    const line = q('.joint-lines line');
    for (const [k, v] of Object.entries({ x1: x, y1: y, x2: hx, y2: hy })) line.setAttribute(k, v);
    handle.style.left = hx + 'px';
    handle.style.top = hy + 'px';
    root.querySelectorAll('[data-value]').forEach((n) => {
      n.textContent = formatted(s, +n.dataset.value);
    });
    root.querySelectorAll('[data-axis]').forEach((n) => {
      n.value = values(s)[+n.dataset.axis];
    });
    q('[data-action="undo"]').disabled = !s.history.length;
  }
  let raf = 0,
    previous = 0;
  function stopLoop() {
    window.cancelAnimationFrame(raf);
    raf = 0;
  }
  function pause() {
    stopLoop();
    if (state.scene) {
      state.scene.playing = false;
      state.scene.spin = false;
    }
  }
  function run() {
    const s = state.scene;
    if (!raf && (s.playing || s.spin)) {
      previous = window.performance.now();
      raf = window.requestAnimationFrame(tick);
    }
  }
  function tick(now) {
    const s = state.scene;
    const elapsed = (now - previous) / 1000;
    previous = now;
    if (s.playing) {
      s.frame = Math.min(endFrame, s.frame + elapsed * 30 * s.speed);
      if (s.frame === endFrame) s.playing = false;
    }
    if (s.spin) s.angle = ((s.angle || 0) + elapsed * 1.1) % (2 * Math.PI);
    update();
    raf = s.playing || s.spin ? window.requestAnimationFrame(tick) : 0;
  }
  function update() {
    const s = state.scene,
      fig = q('.figure');
    if (!fig) return;
    const c = s.camera;
    fig.style.setProperty('--dx', c.x + Math.sin(s.angle || 0) * 10 + '%');
    fig.style.setProperty('--dy', c.y + '%');
    fig.style.setProperty('--zoom', c.zoom);
    const pose = stagePose(s);
    if (fig.dataset.pose !== pose) {
      fig.dataset.pose = pose;
      q('.drawing').innerHTML = still(pose);
    }
    updateGuide(s);
    const filter = q('#material-query');
    if (filter && filter.value !== s.filter) filter.value = s.filter;
    const timeline = q('.timeline'),
      frame = Math.floor(s.frame),
      ended = frame === endFrame;
    if (timeline) {
      timeline.style.setProperty('--value', (frame / endFrame) * 100 + '%');
      timeline.querySelector('b').textContent = clock(frame);
      if (s.motion) timeline.setAttribute('aria-valuenow', frame);
      const status = q('.motion-info .status');
      status.textContent = !s.motion
        ? '选择动作文件后即可播放'
        : s.playing
          ? '播放中'
          : s.seeking
            ? '定位中'
            : ended
              ? '播放结束'
              : '已暂停';
      status.classList.toggle('live', s.playing);
      q('.motion-info small').textContent = s.motion ? '第 ' + frame + ' 帧' : '';
    }
    const play = q('[data-action="play"]');
    if (play) {
      const mini = play.classList.contains('mini-play');
      const label = s.playing ? '暂停' : ended ? '重播' : '播放';
      if (play.dataset.label !== label || (mini && play.dataset.time !== clock(frame))) {
        play.dataset.label = label;
        play.dataset.time = clock(frame);
        play.setAttribute('aria-label', label);
        play.setAttribute('aria-pressed', String(s.playing));
        play.innerHTML =
          icon(s.playing ? 'pause' : ended ? 'refresh' : 'play', mini ? 16 : 26) +
          (mini ? clock(frame) : '');
        if (!mini) {
          play.classList.toggle('mdk-btn-live', s.playing);
          play.classList.toggle('mdk-btn-main', !s.playing);
        }
      }
      play.disabled = !s.motion;
    }
    run();
  }

  function snapshot(s) {
    if (s.history.length >= 50) s.history.shift();
    s.history.push({ adjust: window.structuredClone(s.adjust), joint: s.joint, axis: s.axis });
  }
  function setAxis(s, i, n) {
    const factor = ik(s) ? 100 : 1;
    values(s)[i] = Math.round(clamp(n, -limit(s), limit(s)) * factor) / factor;
    update();
  }
  function pickJoint(s, i) {
    s.joint = i;
    s.axis = ik(s) ? 0 : 2;
  }
  function openMotion() {
    modal(
      '载入示例动作',
      option('clip:春日舞步.vmd', 'film', '春日舞步.vmd', '45 秒 · 分段静帧') +
        option('clip:夜风.vmd', 'alert', '夜风.vmd', '模拟骨骼不匹配'),
    );
  }
  function handle(op, arg) {
    const s = state.scene,
      i = Number(arg);
    switch (op) {
      case 'tab':
        if (s.area === arg) s.folded.delete(arg);
        s.area = arg;
        break;
      case 'fold':
        if (s.folded.has(s.area)) s.folded.delete(s.area);
        else s.folded.add(s.area);
        break;
      case 'focus':
        s.focus = !s.focus;
        break;
      case 'frame':
      case 'center':
        s.spin = false;
        s.angle = 0;
        s.camera = camera();
        if (i) {
          s.camera.preset = i;
          s.camera.zoom = i === 1 ? 1.85 : 3.35;
        }
        break;
      case 'wire':
      case 'spin':
      case 'bones':
      case 'materials':
        s[op] = !s[op];
        if (op === 'spin' && s.spin) notice('自转示意 · 用左右移动预览取景');
        if (op === 'wire' && s.wire) notice('线框示意 · 显示结构参考线');
        if (op === 'materials') {
          s.filter = '';
          s.hiddenOnly = false;
        }
        break;
      case 'material':
        if (s.hidden.has(arg)) s.hidden.delete(arg);
        else s.hidden.add(arg);
        break;
      case 'hidden-only':
        s.hiddenOnly = !s.hiddenOnly;
        break;
      case 'show-all':
        s.hidden.clear();
        s.hiddenOnly = false;
        break;
      case 'pose':
        s.playing = false;
        s.pose = arg;
        if (s.motion) {
          s.frame = keyframes.find(([, pose]) => pose === arg)[0];
          notice('已暂停在示例姿势对应的帧');
        }
        break;
      case 'favorite':
        if (state.favorites.has(s.pose)) state.favorites.delete(s.pose);
        else state.favorites.add(s.pose);
        break;
      case 'joints':
        return modal(
          '选择关节',
          `<label class="lookup">${icon('search', 18)}<input type="search" id="joint-query" aria-label="搜索关节" placeholder="搜索关节"></label>${jointButtons(s)}`,
        );
      case 'joint':
        pickJoint(s, i);
        if (state.dialog) return dismiss();
        break;
      case 'axis':
        s.axis = i;
        break;
      case 'mode':
        if (ik(s) === !!i) return;
        snapshot(s);
        s.adjust.ik = !!i;
        s.axis = i ? 0 : 2;
        break;
      case 'handle':
        return handle('number', s.axis);
      case 'number': {
        const max = limit(s);
        modal(
          axes[i] + ' 轴' + (ik(s) ? '位移' : '旋转'),
          `<p>范围 −${max} 至 ${max}${ik(s) ? ' 模型单位' : '°'}</p><input id="amount" type="number" aria-label="数值" min="-${max}" max="${max}" step="${ik(s) ? 0.01 : 1}" value="${values(s)[i]}" required>${action('apply:' + i, '确定', 'tick', true)}`,
        );
        q('#amount').select();
        return;
      }
      case 'apply': {
        const field = q('#amount');
        if (!field.reportValidity()) return;
        snapshot(s);
        setAxis(s, i, field.valueAsNumber);
        return dismiss();
      }
      case 'plus':
      case 'minus':
        snapshot(s);
        setAxis(s, i, values(s)[i] + (op === 'plus' ? 1 : -1) * (ik(s) ? 0.05 : 1));
        return;
      case 'undo':
        if (s.history.length) Object.assign(s, s.history.pop());
        break;
      case 'pose-menu':
        return modal(
          '姿势调整',
          option('stash', 'save', '暂存姿势', '保留关节调整和 IK 设置，刷新后清除') +
            option('restore', 'history', '恢复姿势', '仅限同一造型') +
            option('clear', 'refresh', '清除调整', '回到当前帧的原动作'),
        );
      case 'stash':
        state.stash = { id: s.id, pose: window.structuredClone(s.adjust) };
        notice('姿势已暂存，刷新后清除');
        if (state.dialog) return dismiss();
        break;
      case 'restore':
        if (!matches()) return notice('这个造型还没有暂存姿势');
        snapshot(s);
        s.adjust = window.structuredClone(state.stash.pose);
        notice('已恢复姿势');
        if (state.dialog) return dismiss();
        break;
      case 'clear':
        snapshot(s);
        s.adjust = emptyPose();
        if (state.dialog) return dismiss();
        break;
      case 'scene':
        state.backdrop = arg;
        break;
      case 'grid':
        state.grid = !state.grid;
        break;
      case 'motion':
        return openMotion();
      case 'file':
        return modal(
          s.motion,
          option('motion', 'folder', '更换动作') +
            option('remove-motion', 'remove', '移除动作', '保留骨骼调整和手动隐藏的材质'),
        );
      case 'clip':
      case 'remove-motion':
        if (arg === '夜风.vmd')
          return modal(
            '无法载入动作',
            '<p>没有匹配的骨骼。原动作和调整已保留。</p>' +
              action('motion', '重新选择', 'folder', true),
          );
        s.playing = false;
        s.motion = arg || null;
        s.frame = 0;
        s.speed = 1;
        return dismiss();
      case 'play':
        if (s.frame === endFrame) s.frame = 0;
        s.playing = !s.playing;
        update();
        return;
      case 'start':
        s.playing = false;
        s.frame = 0;
        update();
        return;
      case 'speed':
        return modal(
          '播放速度',
          `<div class="rates">${[0.5, 1, 1.5, 2].map((rate) => button('rate:' + rate, rate + '×', s.speed === rate ? 'active' : '')).join('')}</div>`,
        );
      case 'rate':
        s.speed = i;
        return dismiss();
      default:
        return;
    }
    render();
  }
  function back() {
    const s = state.scene;
    if (s.focus) handle('focus');
    else if (s.area === 'pose' && s.bones) handle('bones');
    else if (s.area === 'cube' && s.materials) handle('materials');
    else if (!s.folded.has(s.area)) handle('fold');
    else return false;
    return true;
  }
  function zoom(s, n) {
    s.camera.zoom = clamp(n, 0.65, 3.5);
    s.camera.preset = -1;
    update();
  }
  function gesture(kind, node, event) {
    const s = state.scene;
    if (!s || state.dialog) return;
    if (kind === 'panel') {
      let distance = 0;
      const side = root.clientWidth > root.clientHeight && !(isTablet() && s.area === 'film');
      return {
        move(dx, dy) {
          distance = side ? dx : dy;
        },
        end(cancelled, moved) {
          if (!cancelled && moved && (s.folded.has(s.area) ? -distance : distance) > 20)
            handle('fold');
        },
      };
    }
    if (kind === 'timeline') {
      const rect = q('.track').getBoundingClientRect();
      s.playing = false;
      s.seeking = true;
      const seek = (x) => {
        s.frame = Math.round(clamp((x - rect.left) / rect.width, 0, 1) * endFrame);
        update();
      };
      seek(event.clientX);
      return {
        move(dx, dy, e) {
          seek(e.clientX);
        },
        end() {
          s.seeking = false;
          update();
        },
      };
    }
    if (kind === 'handle') {
      const start = [...values(s)];
      let recorded = false;
      return {
        move(dx, dy) {
          if (!recorded) {
            snapshot(s);
            recorded = true;
          }
          if (ik(s)) {
            setAxis(s, 0, start[0] + dx / 85);
            setAxis(s, 1, start[1] - dy / 85);
          } else setAxis(s, s.axis, start[s.axis] + dx * 0.75);
        },
      };
    }
    const c = s.camera,
      base = { ...c };
    const rect = node.getBoundingClientRect();
    return {
      move(dx, dy) {
        c.x = clamp(base.x + (100 * dx) / rect.width, -38, 38);
        c.y = clamp(base.y + (100 * dy) / rect.height, -25, 25);
        update();
      },
      pinchStart() {
        base.zoom = c.zoom;
      },
      pinch(scale) {
        zoom(s, base.zoom * scale);
      },
      end(cancelled, moved) {
        if (cancelled || moved || !q('.handle')) return;
        let best = 24,
          selected = -1;
        root.querySelectorAll('.dot').forEach((dot, i) => {
          const r = dot.getBoundingClientRect();
          const distance = Math.hypot(
            event.clientX - r.left - r.width / 2,
            event.clientY - r.top - r.height / 2,
          );
          if (distance < best) {
            best = distance;
            selected = i;
          }
        });
        if (selected !== -1) {
          pickJoint(s, selected);
          render();
        }
      },
    };
  }
  function input(node) {
    const s = state.scene;
    if (node.id === 'material-query') {
      s.filter = node.value;
      q('#material-list').innerHTML = rows(s);
    }
    if (node.id === 'joint-query') {
      root.querySelectorAll('.pop .joint-item').forEach((el) => {
        el.hidden = !el.textContent.includes(node.value.trim());
      });
    }
    if (node.hasAttribute('data-axis')) {
      if (!node.dataset.editing) {
        snapshot(s);
        node.dataset.editing = 'true';
      }
      setAxis(s, +node.dataset.axis, node.valueAsNumber);
    }
  }
  root.addEventListener('change', (event) => {
    delete event.target.dataset.editing;
  });
  root.addEventListener(
    'wheel',
    (event) => {
      if (!event.target.closest('.framing') || state.dialog) return;
      event.preventDefault();
      const s = state.scene;
      zoom(s, s.camera.zoom * Math.exp(-event.deltaY / 700));
    },
    { passive: false },
  );
  root.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && event.target.id === 'amount') {
      event.preventDefault();
      q('.pop .mdk-btn').click();
      return;
    }
    const s = state.scene;
    if (!s || state.dialog) return;
    const k = event.key;
    if (event.target.matches('.timeline')) {
      const target = {
        ArrowLeft: s.frame - 1,
        ArrowRight: s.frame + 1,
        Home: 0,
        End: endFrame,
        PageUp: s.frame + 30,
        PageDown: s.frame - 30,
      }[k];
      if (target === undefined) return;
      event.preventDefault();
      s.playing = false;
      s.frame = clamp(Math.floor(target), 0, endFrame);
      update();
    }
    if (event.target.matches('.framing')) {
      const c = s.camera;
      if (k === '+' || k === '=' || k === '-') zoom(s, c.zoom * (k === '-' ? 0.9 : 1.1));
      if (!k.startsWith('Arrow')) return;
      event.preventDefault();
      c.x = clamp(c.x + (k === 'ArrowLeft' ? -5 : k === 'ArrowRight' ? 5 : 0), -38, 38);
      c.y = clamp(c.y + (k === 'ArrowUp' ? -5 : k === 'ArrowDown' ? 5 : 0), -25, 25);
      update();
    }
  });
  return { create, view, update, dirty, handle, gesture, input, back, pause, isTablet };
};
