/* global window, document */
(() => {
  const { brand, art, icon, stars, jewel, platform, chevron, check, toggle, settingRow } =
    window.MmdokiDesign;
  const root = document.querySelector('main');
  const status = document.querySelector('#feedback');
  const scheme = window.matchMedia('(prefers-color-scheme: dark)');
  const samples = [
    { name: '星野铃', file: '常服 / 星野铃.pmx', size: '28.6' },
    { name: '星野铃 · 星翼', file: '演出服 / 星野铃.pmx', size: '32.4' },
  ];
  const prefs = { theme: 'system', reduce: false, record: false };
  const dark = () => prefs.theme === 'dark' || (prefs.theme === 'system' && scheme.matches);
  // Only the ids of the bundled examples survive a refresh of this history entry.
  const saved = window.history.state?.mmdokiExamples;
  const library = Array.isArray(saved)
    ? [...new Set(saved.filter((id) => Number.isInteger(id) && samples[id]))]
    : [];
  const state = {
    page: 'home',
    scene: null,
    dialog: null,
    backdrop: 'soda',
    grid: false,
    stash: null,
    favorites: new Set(),
    prefs,
  };
  let source = 'home',
    settingsPage = '',
    search = '',
    loadingTimer,
    feedbackTimer,
    returnFocus;
  const offsets = new Map();
  const button = (key, body, cls = '', name = '', attrs = '') =>
    `<button type="button" data-action="${key}" class="${cls}" ${name ? `aria-label="${name}"` : ''} ${attrs}>${body}</button>`;
  const float = (key, symbol, name) => button(key, icon(symbol), 'mdk-btn mdk-btn-float', name);
  const action = (key, label, symbol = '', main = false) =>
    button(
      key,
      (symbol ? icon(symbol, 19) : '') + label,
      'mdk-btn' + (main ? ' mdk-btn-main' : ''),
    );
  const option = (key, symbol, label, hint = '') =>
    button(
      key,
      `${icon(symbol)}<span class="item-label"><strong>${label}</strong>${hint ? `<small>${hint}</small>` : ''}</span>${chevron}`,
      'option',
    );
  const pair = (left, right) => `<div class="pair">${left}${right}</div>`;
  const close = () => button('dismiss', icon('close'), 'square', '关闭弹窗');
  const theme = () => float('theme', dark() ? 'sun' : 'moon', dark() ? '切换浅色' : '切换深色');
  const space = '<span class="space"></span>';
  const current = () => state.scene?.id;
  function notice(message) {
    window.clearTimeout(feedbackTimer);
    status.textContent = message;
    feedbackTimer = window.setTimeout(() => {
      status.textContent = '';
    }, 2000);
  }
  function modal(title, content, kind = '') {
    if (!state.dialog) returnFocus = document.activeElement?.dataset.action;
    state.dialog = { title, content, kind };
    render();
  }
  function dismiss() {
    window.clearTimeout(loadingTimer);
    state.dialog = null;
    render(returnFocus);
  }
  function remember(id, remove = false) {
    const index = library.indexOf(id);
    if (index >= 0) library.splice(index, 1);
    if (!remove) library.unshift(id);
    window.history.replaceState({ mmdokiExamples: library }, '');
  }
  const workspace = window.createWorkspace({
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
  });
  const cancelPointers = window.bindGestures(root, workspace.gesture);
  function visit(page, focus) {
    if (page !== 'scene') workspace.pause();
    if (page === 'library' || page === 'settings') source = state.page;
    state.page = page;
    state.dialog = null;
    settingsPage = '';
    render(focus);
  }
  function modelInfo() {
    const { id, missing } = state.scene;
    const sample = samples[id];
    modal(
      sample.name,
      `<p>${sample.file} · ${sample.size} MB · 示例模型</p>
    ${missing ? `<div class="warning">${icon('alert')}<div><strong>有 2 张贴图未找到</strong><p>textures/jacket.png<br>textures/star.png</p></div></div>${option('repair', 'folder', '重新选择贴图', '模拟补齐相对路径')}` : ''}
    ${library.includes(id) ? `<div class="saved">${icon('tick', 18)}已加入模型库</div>` : option('save', 'save', '加入模型库', '仅保存造型，不含动作和姿势')}
    <div class="model-actions">${option('library', 'cube', '切换模型') + option('import', 'folder', '导入模型') + option('close', 'close', '关闭模型')}</div>`,
    );
  }
  function chooseSource() {
    modal(
      '导入模型',
      `<p>交互原型使用示例文件，所有操作都留在本页。</p>` +
        option('zip', 'zip', '选择 ZIP', '春日演出.zip · 含两套造型') +
        option('files', 'files', '选择文件', 'PMX、贴图与其他示例') +
        option('extras', 'folder', '更多导入情形', '缺少贴图、读取失败、误选动作'),
    );
  }
  function chooseModel(zip) {
    modal(
      '选择模型',
      `<p>${zip ? '春日演出.zip' : '示例文件'} · 按相对目录选择主体</p>` +
        samples
          .map((m, i) =>
            option(
              'open:' + i,
              'cube',
              '星野铃.pmx',
              m.file.split(' / ')[0] + ' · ' + m.size + ' MB',
            ),
          )
          .join('') +
        (zip ? option('nested', 'zip', '其他造型.zip', '模型 / 配件') : '') +
        option('import', 'back', '返回来源'),
    );
  }
  function extras() {
    modal(
      '更多导入情形',
      option('open:missing', 'alert', '缺少贴图', '常服 · 可继续预览') +
        option('open:fail', 'refresh', '读取失败', '星翼 · 可重试') +
        (library.length < samples.length
          ? option('open:save-fail', 'save', '入库失败', '首次保存失败，可继续预览或重试')
          : '') +
        option('vmd', 'film', '春日舞步.vmd', '误选动作文件') +
        option('import', 'back', '返回来源'),
    );
  }
  function request(key) {
    if (key === 'saved' + current()) {
      visit('scene', 'model');
      return;
    }
    if (workspace.dirty()) {
      const closing = key === 'close';
      modal(
        closing ? '关闭当前模型？' : '切换模型？',
        `<p>「${samples[current()].name}」未暂存的姿势调整将丢失。可以先取消，回到姿势工具暂存。</p>` +
          pair(
            action('dismiss', '取消'),
            action('confirm:' + key, closing ? '继续关闭' : '继续切换', '', true),
          ),
      );
    } else load(key);
  }
  function load(key) {
    window.clearTimeout(loadingTimer);
    if (key === 'close') {
      workspace.pause();
      state.scene = null;
      visit('home');
      return;
    }
    const examples = {
      missing: 0,
      fail: 1,
      'save-fail': samples.findIndex((_, i) => !library.includes(i)),
    };
    const id = examples[key] ?? Number(key.replace('saved', ''));
    modal(
      '正在读取模型…',
      `<span class="spinner"></span><p>${samples[id].file}</p>${action('dismiss', '取消')}`,
      'loading',
    );
    // Cancelling invalidates the pending operation before a new scene can replace the old one.
    const pending = state.dialog;
    loadingTimer = window.setTimeout(() => {
      if (state.dialog !== pending) return;
      if (key === 'fail') {
        modal(
          '无法打开模型',
          `<p>星翼模型读取失败。${state.scene ? '已保留「' + samples[current()].name + '」及其调整。' : '可重试或重新选择。'}</p>` +
            pair(action('dismiss', '返回'), action('confirm:1', '重试', 'refresh', true)) +
            option('import', 'folder', '重新选择'),
        );
        return;
      }
      workspace.pause();
      state.scene = workspace.create(id, key === 'missing');
      state.scene.failFirstSave = key === 'save-fail';
      if (library.includes(id)) remember(id);
      search = '';
      offsets.clear();
      visit('scene', 'model');
    }, 650);
  }
  function avatar(id, badge = '') {
    return `<span class="avatar face-0 look-${id}">${art}${badge}</span>`;
  }
  function home() {
    const id = current() ?? library[0],
      sample = samples[id];
    const recent = library.filter((i) => i !== id);
    const bar = `<div class="top">${brand}${space}${theme()}${float('settings', 'settings', '设置')}</div>`;
    const start = action('import', '导入模型', 'folder', true),
      browse = action('library', '模型库', 'layers');
    if (!sample)
      return `<div class="home mdk-stage first">${bar}<div class="billboard">${stars() + platform + jewel()}</div>
   <div class="landing mdk-sheet"><h2>打开你的第一个模型</h2><p>用两套示例造型体验导入和换模。<br>原型不会读取你的文件。</p>${start + browse}</div></div>`;
    const label = state.scene ? (library.includes(id) ? '当前模型' : '仅本次') : '上次打开';
    const resume = action(
      state.scene ? 'resume' : 'open:saved' + id,
      state.scene ? '返回舞台' : '重新打开',
      'arrow',
      true,
    );
    return `<div class="home mdk-stage look-${id}">${bar}
   <div class="billboard">${stars() + art}<div class="intro"><span class="eyebrow">${icon('cube', 17)}${label}</span>
    <h2>星野铃${id ? '<small>星翼</small>' : ''}</h2>${resume}</div></div>
   <div class="landing mdk-sheet"><div class="shortcuts"><div>${start}</div><div>${browse}</div></div>
   <div class="section-title">${icon('history', 21)}<h3>最近使用</h3>${space}${button('library', '查看全部' + chevron, 'text-button')}</div>
   ${recent.map((i) => button('open:saved' + i, avatar(i) + `<span class="item-label"><strong>${samples[i].name}</strong><small>PMX · ${samples[i].size} MB</small></span>` + chevron, 'line-item')).join('') || '<p class="hint">其他已入库的模型会出现在这里。</p>'}</div></div>`;
  }
  function catalog() {
    const items = library.filter((i) => samples[i].name.includes(search.trim()));
    if (!items.length)
      return `<div class="empty">${icon('search', 36)}<h3>没有找到匹配的模型</h3>${action('clear-search', '清除搜索')}</div>`;
    return `<div class="section-title"><strong>全部模型</strong><small>${items.length}</small>${space}<small>${icon('sort', 17)}最近使用</small></div>
   <div class="catalog"><div class="tiles">${items
     .map((i) => {
       const sample = samples[i],
         active = current() === i;
       const badge = active ? `<span class="tag">${icon('tick', 14)}当前</span>` : '';
       return `<div class="tile ${active ? 'picked' : ''}">${button('open:saved' + i, avatar(i, badge) + `<span class="tile-name"><span class="item-label"><strong>${sample.name}</strong><small>PMX · ${sample.size} MB</small></span></span>`, 'tile-open', '打开' + sample.name)}
     ${button('menu:' + i, icon('more'), 'tile-more square', sample.name + '更多操作')}</div>`;
     })
     .join('')}</div></div>`;
  }
  function libraryPage() {
    return `<div class="library"><div class="top">${float('back', 'back', '返回')}<h2>模型库</h2>${space}${library.length ? action('import', '导入', 'plus', true) : ''}</div>
   ${library.length ? `<label class="lookup">${icon('search', 20)}<input type="search" aria-label="搜索模型名称" placeholder="搜索模型名称" id="query"></label><div class="results">${catalog()}</div>` : `<div class="empty">${jewel()}<h3>模型库还是空的</h3><p>打开模型后，点击模型名，<br>选择「加入模型库」。</p>${action('import', '导入模型', 'folder', true)}</div>`}</div>`;
  }

  function settings() {
    const title =
      settingsPage === 'help' ? '操作说明' : settingsPage === 'report' ? '性能诊断' : '设置';
    let body;
    if (settingsPage === 'help') {
      body = `<h3>画布与编辑</h3><div class="group">
     ${settingRow('move', '移动与缩放', '拖动画布改变取景，双指捏合或用滚轮缩放。', '')}
     ${settingRow('joints', '调整关节', '展开骨骼编辑，点选关节。圆形手柄左右旋转，菱形手柄在平面移动。', '')}
     ${settingRow('film', '播放动作', '载入示例动作后拖动时间轴。松手停在当前帧。', '')}</div>
     <h3>原型范围</h3><div class="group">${settingRow('info', '示例数据', '动作使用分段静帧，手柄只改变关节示意线。模型、物理、材质和帧率均为模拟。', '')}</div>`;
    } else if (settingsPage === 'report') {
      body = `<div class="group">${settingRow('pulse', prefs.record ? '正在记录 · 示例' : '本页记录', '仅演示诊断入口，不采集设备数据。', '')}
     <div class="report-body">${prefs.record ? `<div class="metrics"><div><small>帧率</small><strong>60 FPS</strong></div><div><small>输入延迟</small><strong>12 ms</strong></div></div>` : ''}
     ${action('record', prefs.record ? '结束并清空' : '开始记录', 'pulse', true)}</div></div>`;
    } else {
      const choice = (key, style, name) =>
        button(
          'appearance:' + key,
          `<span class="crop theme-preview ${style}"><i></i><i></i></span>${prefs.theme === key ? check : ''}${name}`,
          'mdk-choice',
          name,
          `aria-pressed="${prefs.theme === key}"`,
        );
      body = `<h3>外观</h3><div class="group"><div class="cameras themes">${choice('system', 'system', '跟随系统') + choice('light', 'day', '浅色') + choice('dark', 'night', '深色')}</div>
     ${button('reduce', icon('fast') + '减少动态效果' + space + toggle(prefs.reduce), 'setting-row', '减少动态效果', `aria-pressed="${prefs.reduce}"`)}</div>
     <h3>帮助与诊断</h3><div class="group">${option('help', 'book', '操作说明', '手势、编辑与示例数据') + option('report', 'pulse', '性能诊断', prefs.record ? '示例记录中' : '未开启') + option('reset', 'refresh', '重新体验原型', '清除示例记录并回到首次打开')}</div>
     <div class="local-mark">${brand}<small>${icon('shield', 15)}交互原型 · 示例数据</small></div>`;
    }
    return `<div class="library preferences" data-state="${settingsPage || 'system'}"><div class="top">${float('back', 'back', '返回')}<h2>${title}</h2></div><div class="preferences-body">${body}</div></div>`;
  }
  function applyTheme() {
    root.dataset.theme = dark() ? 'dark' : 'light';
    document.documentElement.dataset.theme = root.dataset.theme;
    root.classList.toggle('reduce', prefs.reduce);
  }
  function render(focus = document.activeElement?.dataset.action) {
    cancelPointers();
    applyTheme();
    for (const node of root.querySelectorAll('[data-scroll]'))
      offsets.set(node.dataset.scroll, node.scrollTop);
    root.innerHTML =
      state.page === 'home'
        ? home()
        : state.page === 'library'
          ? libraryPage()
          : state.page === 'settings'
            ? settings()
            : workspace.view();
    const query = root.querySelector('#query');
    if (query) query.value = search;
    const catalogNode = root.querySelector('.catalog');
    if (catalogNode) catalogNode.dataset.scroll = 'library';
    const page = root.firstElementChild;
    const dialog = state.dialog;
    if (dialog) {
      page.inert = true;
      root.insertAdjacentHTML(
        'beforeend',
        `<div class="veil"><div role="dialog" aria-modal="true" aria-labelledby="dialog-title" class="mdk-sheet pop ${dialog.kind}"><div class="sheet-title"><h3 id="dialog-title">${dialog.title}</h3>${close()}</div>${dialog.content}</div></div>`,
      );
    }
    const scope = dialog ? root.querySelector('.pop') : page;
    const selected = [...scope.querySelectorAll('[data-action]')].find(
      (el) => el.dataset.action === focus && !el.disabled,
    );
    const target = selected ?? (dialog ? scope.querySelector('button') : null);
    target?.focus({ preventScroll: true });
    for (const node of root.querySelectorAll('[data-scroll]'))
      node.scrollTop = offsets.get(node.dataset.scroll) ?? 0;
    if (state.page === 'scene') workspace.update();
  }
  function back() {
    if (state.dialog) return dismiss();
    if (settingsPage) {
      const sub = settingsPage;
      settingsPage = '';
      if (source !== 'scene') return render(sub);
    }
    if (state.page === 'library' || state.page === 'settings')
      return visit(source, source === 'scene' ? 'model' : state.page);
    if (state.page === 'scene' && !workspace.back()) visit('home', 'resume');
  }
  function handle(key) {
    status.textContent = '';
    const [op, arg] = key.split(':');
    const id = Number(arg);
    switch (op) {
      case 'dismiss':
      case 'back':
        return back();
      case 'theme':
        prefs.theme = dark() ? 'light' : 'dark';
        break;
      case 'appearance':
        prefs.theme = arg;
        break;
      case 'reduce':
        prefs.reduce = !prefs.reduce;
        break;
      case 'record':
        prefs.record = !prefs.record;
        break;
      case 'help':
      case 'report':
        if (state.page !== 'settings') {
          source = state.page;
          workspace.pause();
          state.page = 'settings';
        }
        settingsPage = op;
        break;
      case 'home':
      case 'settings':
      case 'library':
        return visit(op);
      case 'resume':
        return visit('scene', 'model');
      case 'clear-search':
        search = '';
        break;
      case 'zip':
      case 'files':
        return chooseModel(op === 'zip');
      case 'nested':
        return modal(
          '其他造型.zip',
          option('open:1', 'cube', '星野铃.pmx', '演出服 / 星翼') + option('zip', 'back', '上一级'),
        );
      case 'import':
        return chooseSource();
      case 'extras':
        return extras();
      case 'vmd':
        return modal(
          '这是动作文件',
          `<p>${state.scene ? '请在「动作」中载入春日舞步.vmd。' : '请先打开 PMX 模型。'}</p>` +
            action('import', '重新选择') +
            (state.scene ? action('go-motion', '前往动作', 'film', true) : ''),
        );
      case 'go-motion':
        state.scene.area = 'film';
        state.scene.folded.delete('film');
        return visit('scene');
      case 'open':
        return request(arg);
      case 'close':
        return request('close');
      case 'confirm':
        return load(arg);
      case 'model':
        return modelInfo();
      case 'repair':
        state.scene.missing = false;
        notice('已补齐示例贴图');
        return modelInfo();
      case 'save':
        if (state.scene.failFirstSave) {
          state.scene.failFirstSave = false;
          return modal(
            '未能加入模型库',
            '<p>模拟保存失败。模型仍在舞台上，尚未加入最近使用。</p>' +
              pair(action('dismiss', '继续预览'), action('save', '重试入库', 'refresh', true)),
          );
        }
        remember(current());
        return modelInfo();
      case 'menu':
        return modal(
          samples[id].name,
          option('details:' + id, 'info', '查看详情') +
            option('remove:' + id, 'remove', '从模型库移除'),
        );
      case 'details':
        return modal(
          '模型详情',
          `<p>${samples[id].name} · ${samples[id].size} MB<br>春日演出.zip / ${samples[id].file}</p>` +
            action('open:saved' + id, '打开模型', 'cube', true),
        );
      case 'remove':
        return modal(
          '从模型库移除？',
          `<p>移除「${samples[id].name}」的示例记录。原文件和已打开的场景不受影响。</p>` +
            pair(action('dismiss', '取消'), action('delete:' + id, '移除', 'remove', true)),
        );
      case 'delete':
        remember(id, true);
        search = '';
        notice('已移除示例记录');
        return dismiss();
      case 'reset':
        return modal(
          '重新体验原型？',
          '<p>当前场景、暂存姿势和示例库记录都将清空。</p>' +
            pair(action('dismiss', '取消'), action('restart-demo', '重新开始', 'refresh', true)),
        );
      case 'restart-demo':
        window.history.replaceState(null, '');
        window.location.reload();
        return;
      default:
        return workspace.handle(op, arg);
    }
    render(key);
  }
  root.addEventListener('click', (event) => {
    const node = event.target.closest('[data-action]');
    if (node) handle(node.dataset.action);
    else if (event.target.matches('.veil')) dismiss();
  });
  root.addEventListener('input', (event) => {
    if (event.target.id === 'query') {
      search = event.target.value;
      offsets.delete('library');
      root.querySelector('.results').innerHTML = catalog();
      const catalogNode = root.querySelector('.catalog');
      if (catalogNode) catalogNode.dataset.scroll = 'library';
    } else workspace.input(event.target);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      back();
      return;
    }
    if (state.dialog && event.key === 'Tab') {
      const targets = root.querySelectorAll('.pop :is(button,input):enabled');
      const first = targets[0],
        last = targets[targets.length - 1];
      if (event.shiftKey ? document.activeElement === first : document.activeElement === last) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    }
  });
  scheme.addEventListener('change', () => {
    if (prefs.theme === 'system') render();
  });
  let tablet = workspace.isTablet();
  window.addEventListener('resize', () => {
    cancelPointers();
    if (tablet !== workspace.isTablet()) {
      tablet = workspace.isTablet();
      render();
    } else if (state.page === 'scene') workspace.update();
  });
  new window.ResizeObserver(() => {
    if (state.page === 'scene') workspace.update();
  }).observe(root);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelPointers();
      workspace.pause();
      if (state.page === 'scene') render();
    }
  });
  render();
})();
