---
version: alpha
name: MMDoki · 心动汽水
description: 移动端 MMD 模型鉴赏与姿势编辑工具的视觉和交互设计基线 v0.1
colors:
  primary: '#6140CE'
  grape: '#B476FF'
  blue: '#527EFF'
  mint: '#02F6D9'
  pink: '#FC4997'
  star: '#FEC204'
  ink: '#100139'
  action-start: '#7643DA'
  action-end: '#435BD3'
  on-action: '#FFFFFF'
  light:
    paper: '#F6F5FF'
    panel: '#FFFFFF'
    raised: '#FFFFFF'
    quiet: '#F2EFFC'
    line: '#E7E2F3'
    text: '#21173F'
    muted: '#696382'
    accent: '#6140CE'
    selected: '#EEE9FF'
    live: '#00685B'
    live-soft: '#CCFBF4'
    love: '#AA1E60'
    love-soft: '#FFEBF4'
    error: '#B82338'
    disabled: '#6D687C'
    disabled-bg: '#EDEBF2'
  dark:
    paper: '#131129'
    panel: '#201C3A'
    raised: '#332C54'
    quiet: '#30294D'
    line: '#443D61'
    text: '#F8F6FF'
    muted: '#C2BBD9'
    accent: '#C6B2FF'
    selected: '#423460'
    live: '#65F5DD'
    live-soft: '#153E42'
    love: '#FF9ACF'
    love-soft: '#502642'
    error: '#FF9E9E'
    disabled: '#A59DB8'
    disabled-bg: '#342E47'
typography:
  heading:
    fontFamily: 'ui-rounded, "SF Pro Rounded", "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", system-ui, sans-serif'
    fontSize: 18px
    fontWeight: 750
    lineHeight: 1.4
  body:
    fontFamily: 'ui-rounded, "SF Pro Rounded", "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", system-ui, sans-serif'
    fontSize: 15px
    fontWeight: 450
    lineHeight: 1.55
  control:
    fontFamily: 'ui-rounded, "SF Pro Rounded", "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", system-ui, sans-serif'
    fontSize: 14px
    fontWeight: 650
    lineHeight: 1.35
  compact:
    fontFamily: 'ui-rounded, "SF Pro Rounded", "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", system-ui, sans-serif'
    fontSize: 13px
    fontWeight: 650
    lineHeight: 1.35
  caption:
    fontFamily: 'ui-rounded, "SF Pro Rounded", "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", system-ui, sans-serif'
    fontSize: 12px
    fontWeight: 550
    lineHeight: 1.45
rounded:
  thumbnail: 12px
  choice: 16px
  sheet: 28px
  pill: 999px
spacing:
  step: 4px
  gap: 12px
  inset: 18px
  hit: 44px
  nav: 66px
motion:
  tap:
    duration: 120ms
    timingFunction: 'cubic-bezier(0.2, 0.8, 0.2, 1)'
  change:
    duration: 200ms
    timingFunction: 'cubic-bezier(0.2, 0.8, 0.2, 1)'
components:
  app-icon-start:
    backgroundColor: '{colors.grape}'
  app-icon-end:
    backgroundColor: '{colors.blue}'
  nav-active:
    backgroundColor: '{colors.action-end}'
    textColor: '{colors.on-action}'
    rounded: '{rounded.pill}'
    width: 52px
    height: 31px
  favorite-heart:
    backgroundColor: '{colors.pink}'
  timeline-keyframe:
    backgroundColor: '{colors.star}'
    size: 10px
  page-light:
    backgroundColor: '{colors.light.paper}'
    textColor: '{colors.light.text}'
    typography: '{typography.body}'
  floating-tool-light:
    backgroundColor: '{colors.light.raised}'
    textColor: '{colors.light.text}'
    rounded: '{rounded.pill}'
    size: '{spacing.hit}'
  divider-light:
    backgroundColor: '{colors.light.line}'
    height: 1px
  timeline-light:
    backgroundColor: '{colors.light.quiet}'
    textColor: '{colors.light.muted}'
    typography: '{typography.caption}'
  status-live-light:
    backgroundColor: '{colors.light.live-soft}'
    textColor: '{colors.light.live}'
    typography: '{typography.caption}'
  button-favorite-light:
    backgroundColor: '{colors.light.love-soft}'
    textColor: '{colors.light.love}'
    typography: '{typography.control}'
    rounded: '{rounded.pill}'
  message-error-light:
    backgroundColor: '{colors.light.panel}'
    textColor: '{colors.light.error}'
    typography: '{typography.body}'
  button-disabled-light:
    backgroundColor: '{colors.light.disabled-bg}'
    textColor: '{colors.light.disabled}'
    typography: '{typography.control}'
    rounded: '{rounded.pill}'
  page-dark:
    backgroundColor: '{colors.dark.paper}'
    textColor: '{colors.dark.text}'
    typography: '{typography.body}'
  floating-tool-dark:
    backgroundColor: '{colors.dark.raised}'
    textColor: '{colors.dark.text}'
    rounded: '{rounded.pill}'
    size: '{spacing.hit}'
  divider-dark:
    backgroundColor: '{colors.dark.line}'
    height: 1px
  timeline-dark:
    backgroundColor: '{colors.dark.quiet}'
    textColor: '{colors.dark.muted}'
    typography: '{typography.caption}'
  status-live-dark:
    backgroundColor: '{colors.dark.live-soft}'
    textColor: '{colors.dark.live}'
    typography: '{typography.caption}'
  button-favorite-dark:
    backgroundColor: '{colors.dark.love-soft}'
    textColor: '{colors.dark.love}'
    typography: '{typography.control}'
    rounded: '{rounded.pill}'
  message-error-dark:
    backgroundColor: '{colors.dark.panel}'
    textColor: '{colors.dark.error}'
    typography: '{typography.body}'
  button-disabled-dark:
    backgroundColor: '{colors.dark.disabled-bg}'
    textColor: '{colors.dark.disabled}'
    typography: '{typography.control}'
    rounded: '{rounded.pill}'
  button-primary:
    backgroundColor: '{colors.action-start}'
    textColor: '{colors.on-action}'
    typography: '{typography.control}'
    rounded: '{rounded.pill}'
    height: '{spacing.hit}'
  button-playing:
    backgroundColor: '{colors.mint}'
    textColor: '{colors.ink}'
    rounded: '{rounded.pill}'
    size: 54px
  choice-selected-light:
    backgroundColor: '{colors.light.selected}'
    textColor: '{colors.light.accent}'
    typography: '{typography.compact}'
    rounded: '{rounded.choice}'
  sheet-light:
    backgroundColor: '{colors.light.panel}'
    textColor: '{colors.light.text}'
    typography: '{typography.body}'
    rounded: '{rounded.sheet}'
  choice-selected-dark:
    backgroundColor: '{colors.dark.selected}'
    textColor: '{colors.dark.accent}'
    typography: '{typography.compact}'
    rounded: '{rounded.choice}'
  sheet-dark:
    backgroundColor: '{colors.dark.panel}'
    textColor: '{colors.dark.text}'
    typography: '{typography.body}'
    rounded: '{rounded.sheet}'
---

# MMDoki 移动端 UI 设计规范

[文档首页](docs/README.md) · [功能需求](docs/product.md) · [开发路线图](docs/roadmap.md) · [参考样式](docs/design/mmdoki-theme.css)

## Overview

**心动汽水 · Doki Soda**　|　v0.1　|　2026-12-13　|　首版实现参考

**让角色站在舞台中央。** 从 Logo 里取出双色、爱心和星芒，分别用在品牌、收藏和动作反馈上。用户浏览时可以感受到舞台的活力，调整模型时可以随时收起装饰，专心看清表情、关节与材质。

|                                     浅色 · 姿势预设                                      |                               深色 · 动作预览（暂停）                               |
| :--------------------------------------------------------------------------------------: | :---------------------------------------------------------------------------------: |
| ![浅色界面，角色下方是三张姿势缩略图，当前姿势带勾号](docs/design/mmdoki-v0.1-light.png) | ![深色界面，紫蓝色播放键与标有金色关键帧的时间轴](docs/design/mmdoki-v0.1-dark.png) |

两图取自同一套 390 × 736 的交互样稿。角色和动作来自原创静态示意图，仅用于设计演示。外框圆角仅用于展示。应用内的模型、姿势名称和动作数据来自用户导入或创建的内容。

### 适用范围

| 层级       | 本版约定                                                                                  | 后续如何调整                                               |
| ---------- | ----------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| 已选定     | 品牌写作 MMDoki，使用透明横标和紫蓝渐变应用图标。共享 D、白心与金色四角星构成核心识别元素 | 修改品牌资产时单独确认                                     |
| 实现默认值 | 本文的色彩分工、四个工作区、组件尺寸、排版和反馈                                          | 首版按此落地。根据实际内容和设备调整，并同步更新样式与规范 |
| 待实测     | 横屏布局、模型取景、骨骼操作、材质面板、真实动画时间轴、大字号与性能                      | 先验证手势冲突、遮挡和可读性，再确定尺寸与交互细节         |

本版覆盖移动端模型查看与编辑体验。工作区描述用于组织界面，不限定功能上线顺序。尺寸使用 CSS 逻辑像素，原生端按平台逻辑单位和系统字体缩放适配。 当前功能和验收进度以[开发路线图](docs/roadmap.md)为准。

使用 [横版 Logo](public/mmdoki-wordmark.svg) 和 [紫蓝渐变应用图标](public/mmdoki-icon-violet.svg)。横标保持 3∶1，图标保持 1∶1。保留白色贴纸边和深靛描边，禁止拉伸、拆开共享 D 或随深浅色模式反转。视觉空间有限时优先隐藏横标，保留退出和操作入口。

## Colors

### 品牌原色

| 色名   | 色值      | 主要用途                                     |
| ------ | --------- | -------------------------------------------- |
| 葡萄紫 | `#B476FF` | 图标渐变起点、舞台色彩                       |
| 晴空蓝 | `#527EFF` | 图标渐变终点、舞台色彩                       |
| 薄荷青 | `#02F6D9` | 正在播放等持续状态，搭配深靛图形             |
| 心动粉 | `#FC4997` | 收藏后的实心爱心，配合文字表达状态           |
| 星芒金 | `#FEC204` | 四角星装饰与时间轴关键帧。时间轴使用实心菱形 |
| 深靛   | `#100139` | 品牌轮廓、亮色按钮上的图形                   |

界面以新版应用图标为取色基准。横标 SVG 中青色、粉色等存在轻微色差，沿用原稿。普通面板和列表保持干净，避免给每个控件都加贴纸边或渐变。

**两套渐变分开使用。** 品牌渐变为 143° 葡萄紫至晴空蓝。主按钮与导航选中底为 123° `#7643DA` 至 `#435BD3`，前景为白色。按两端纯色计算，白色对品牌渐变两端的对比度约为 3.01∶1 和 3.63∶1，对操作渐变两端约为 5.86∶1 和 5.71∶1。带小字的操作优先使用后一组。

### 深浅色语义

下表省略 CSS 变量前缀 `--mdk-`。默认跟随系统，用户手动选择后优先采用个人设置。主题只切换界面和舞台背景，保持模型材质、曝光、灯光、相机与当前姿势稳定。

| 用途                 | 变量                       | 浅色                  | 深色                  |
| -------------------- | -------------------------- | --------------------- | --------------------- |
| 页面底色             | `paper`                    | `#F6F5FF`             | `#131129`             |
| 面板、底部导航       | `panel`                    | `#FFFFFF`             | `#201C3A`             |
| 舞台浮层             | `raised`                   | `#FFFFFF`             | `#332C54`             |
| 次级控件底           | `quiet`                    | `#F2EFFC`             | `#30294D`             |
| 分隔线               | `line`                     | `#E7E2F3`             | `#443D61`             |
| 标题、正文           | `text`                     | `#21173F`             | `#F8F6FF`             |
| 辅助文字             | `muted`                    | `#696382`             | `#C2BBD9`             |
| 选中描边、文字和焦点 | `accent`                   | `#6140CE`             | `#C6B2FF`             |
| 选中底色             | `selected`                 | `#EEE9FF`             | `#423460`             |
| 播放状态文字／底色   | `live` / `live-soft`       | `#00685B` / `#CCFBF4` | `#65F5DD` / `#153E42` |
| 收藏文字／底色       | `love` / `love-soft`       | `#AA1E60` / `#FFEBF4` | `#FF9ACF` / `#502642` |
| 错误与危险操作       | `error`                    | `#B82338`             | `#FF9E9E`             |
| 禁用文字／底色       | `disabled` / `disabled-bg` | `#6D687C` / `#EDEBF2` | `#A59DB8` / `#342E47` |

在 YAML 中，`colors.light.accent` 与 `colors.dark.accent` 对应两种模式下的 `--mdk-accent`，其他成对变量同理。`button-primary` 的单色底取操作渐变起点，选中导航取终点。两者在界面中采用同一条完整渐变，见[参考样式](docs/design/mmdoki-theme.css)。

### 三种背景

- **心动汽水**用于日常浏览。紫蓝底叠加左下薄荷青、右下淡粉色光晕。网点、轨道和星芒放在模型后方，边缘装饰避开面部。
- **蜜桃夕照**用于暖色展示。采用淡粉、杏色到奶油色的过渡，深色下改用低亮度紫红色。
- **素色影棚**用于鉴赏材质与编辑。关闭星芒、网点、轨道和装饰底座，保留可选网格。浅色用 `#ECECF6` 至 `#DEDFEA`，深色用 `#242632` 至 `#353649`。

## Typography

中文优先使用系统黑体，拉丁字母与数字可用系统圆体。数字随时间变化时用等宽数字，避免时间轴跳动。字号为默认值，允许系统放大。字体缺少指定字重时映射到最接近的可用字重。

| 文本                 | 字号 | 字重 | 行高倍率 |
| -------------------- | ---: | ---: | -------: |
| 面板标题             |   18 |  750 |     1.40 |
| 正文                 |   15 |  450 |     1.55 |
| 按钮                 |   14 |  650 |     1.35 |
| 缩略图名、紧凑操作   |   13 |  650 |     1.35 |
| 导航、时间与辅助文字 |   12 |  550 |     1.45 |

## Layout

竖屏从上至下依次为舞台、当前工具面板、常驻导航。切换工作区时复用同一舞台，保留当前模型、已选背景与取景。面板以不透明底承载文字，避免模型颜色透入。

| 区域     | 390 宽参考值                             | 布局规则                                                                       |
| -------- | ---------------------------------------- | ------------------------------------------------------------------------------ |
| 顶部浮层 | 顶距 12，左右 15，横标宽 137，按钮间距 9 | 横标靠左，主题和专注模式靠右。顶距从安全区内缘计算                             |
| 舞台     | 样稿可见高 480                           | 让舞台使用剩余可见空间。全身取景为头顶、鞋底和伸展的配件留白，取景中心避开面板 |
| 工具面板 | 高 190，左右 18，上圆角 28               | 标题行 58，内容行 116，底部 16。内容较多时让面板内部滚动                       |
| 选择项   | 三列，列距 10，外圆角 16                 | 预览图高 80，内圆角 12。文字置于图下，勾号固定在右上角                         |
| 底部导航 | 最低 66，四项等宽                        | 另加底部安全区。每项整格可点，选中图标底为 52 × 31 的圆角胶囊                  |

**窄屏与大字。** 宽度不超过 355 时，样稿将横标缩到 122、面板边距缩到 13、列距缩到 7。仍然放不下时先减列或换行。长文件名保留扩展名，中间省略，详情中显示全名。避免压缩可点击范围。

**短屏与横屏。** 高度不足时先去掉装饰和次要信息，再折叠或滚动工具内容。横屏优先试验舞台居左、工具居右。旋转后重新计算可用取景区，保留编辑内容。不要把样稿总高直接写死在产品里。

**专注模式。** 隐藏品牌、模型标签、底部面板和导航，保留退出与取景控制。退出后回到原工作区和选择项。键盘可用时支持 Esc 退出。

## Elevation & Depth

舞台从后到前依次为背景与装饰、模型、编辑辅助和操作控件。浮动按钮使用实底和轻阴影，偏移 5px、模糊 15px。面板顶边向上投影 5px、模糊 24px。面板内的分组用留白或分隔线区分，避免给每一行叠加阴影。

## Shapes

以 4 为基础间距，常规组件间距 12。图标采用圆端线条，常规尺寸 20–22，线宽约 2。触控目标至少 44 × 44，视觉图形可小于触控区。

圆润轮廓沿用 Logo 的贴纸风格。选项外圆角 16px，图像内圆角 12px。工具面板仅上方两角使用 28px。悬浮图标按钮为圆形，主按钮和选中的导航图标底为胶囊形。

## Motion & Micro-interaction

按压反馈 120ms，状态切换 200ms，缓动使用 `cubic-bezier(.2,.8,.2,1)`。启用减少动态效果后取消界面缩放和装饰动效。用户主动播放的模型动作单独控制。

**可读性目标。** 普通文字与实际底色对比度至少 4.5∶1，关键控件轮廓至少 3∶1。选中、收藏、播放和错误都配合图形或文案。键盘焦点使用 3px 强调色外框、2px 偏移。浮动控件放在实底上，避开模型贴图对文字的干扰。

## Voice & Content Strategy

用简短的动词说明操作，如「导入模型」「收藏姿势」。错误提示说明受影响的内容、当前数据状态和用户可以采取的下一步。文件名保留原文，提示中的数量取自本次导入结果。

### 内容与异常状态

| 情况       | 界面文案示例                            | 操作                                   |
| ---------- | --------------------------------------- | -------------------------------------- |
| 尚无模型   | 选择本地模型，开始预览                  | 导入模型                               |
| 加载中     | 正在读取模型…                           | 有真实进度时显示百分比，否则只显示阶段 |
| 贴图缺失   | 有 3 张贴图未找到，部分材质可能显示异常 | 查看缺失文件、重新选择                 |
| 动作未加载 | 选择动作文件后即可播放                  | 导入动作，禁用播放和拖动               |
| 保存成功   | 已保存「元气比耶」                      | 短暂提示，保留当前视图                 |
| 保存失败   | 保存失败，当前修改已保留                | 仅在确实保留修改时使用该文案，提供重试 |

## Components

[主题参考样式](docs/design/mmdoki-theme.css) 提供两套语义色、字体、圆角、基础按钮、选择项、底部导航和动效变量。接入示例中，Web 根容器使用 `.mmdoki`，默认跟随系统，设置 `data-theme="light"` 或 `data-theme="dark"` 可覆盖。原生端可沿用变量含义和状态规则。舞台插画、布局逻辑、模型加载及动画播放由应用层实现。参考样式仅供实现时对照，应用现有入口见 [src/style.css](src/style.css)。

### 工作区

| 工作区 | 默认工具                 | 操作及反馈                                                                    |
| ------ | ------------------------ | ----------------------------------------------------------------------------- |
| 鉴赏   | 全身、半身、特写         | 选中一项即调整镜头，取景复位返回全身。已经处于默认镜头时禁用取景复位          |
| 姿势   | 姿势缩略图、收藏姿势     | 选择后更新舞台和勾号。收藏仅绑定当前姿势，切换后读取新姿势的收藏状态          |
| 动作   | 播放、暂停、时间轴、倍速 | 拖动进度时同步时间与画面。倍速提供 0.5×、1×、1.5×、2×。动作结束后允许从头重播 |
| 舞台   | 背景、网格               | 背景与网格独立控制。切换背景保留用户的网格选择，编辑辅助线与舞台装饰分层      |

样稿打开「姿势」用于展示主题。首次使用、尚未导入模型时，建议把「导入模型」作为首要操作。导入后按用户实际进入的任务展示工具，不强制跳转到姿势页。

### 控件与状态

| 组件     | 常态                                    | 交互或特殊状态                                                     |
| -------- | --------------------------------------- | ------------------------------------------------------------------ |
| 主按钮   | 操作渐变、白色前景、胶囊形              | 按压缩至 96%。禁用时用禁用色并移除阴影                             |
| 悬浮工具 | 44 × 44 圆形，使用浮层底色              | 开启后切换图标和可访问名称。图标资源不可用时显示简短文字           |
| 选择项   | 1px 细边、下方名称                      | 选中用强调色描边、浅底和勾号，描边向内加粗，保持尺寸稳定           |
| 收藏     | 空心爱心与「收藏姿势」                  | 切换为实心粉色爱心与「已收藏」。再次点击可取消                     |
| 播放     | 54 × 54，紫蓝底白色播放三角             | 播放时用薄荷青底、深靛暂停符号。暂停时保留当前帧，恢复播放三角     |
| 时间轴   | 轨道高 5，触控带高 44，显示当前与总时长 | 拖动点为圆形，关键帧为金色菱形。密集时合并相邻标记，优先看清拖动点 |

### 编辑工具的延伸建议

材质与配件放入可分组的列表，用眼睛图标和文字区分显示与隐藏。骨骼编辑时优先展示当前关节名、数值、撤销和复位。关节手柄除颜色外还要有形状差异。拖动手柄时由编辑操作独占指针，避免镜头跟着旋转。具体面板层级和手柄尺寸留到接入真实模型后验证。

## Do's and Don'ts

- 给角色的头部、手部和外扩配件留出空间。不要为了显示完整的装饰而缩小模型。
- 同时用颜色、形状或文字表达状态。不要只依靠粉色与青色的区别提示操作结果。
- 样稿配图只用于文档。不要把示意角色、预设名称或模拟动作数据作为应用内置内容。

### 首轮验收

| 首轮检查                    | 通过条件                                                                   |
| --------------------------- | -------------------------------------------------------------------------- |
| 320、360、390、430 宽与横屏 | 无横向溢出。安全区不覆盖按钮，放大文字后操作仍可触达                       |
| 明暗模式与三种背景          | 文字清楚，角色材质与灯光不因换肤变化。素色影棚可关闭装饰                   |
| 不同比例的模型              | 全身取景保留鞋底和头顶。长发、帽子、外扩配件和举手姿势不被工具栏遮挡       |
| 手势与状态                  | 操作面板不会转动相机。收藏按姿势独立保存，退出专注模式能恢复上下文         |
| 播放与时间轴                | 播放状态持续，按钮、时间和模型帧同步。暂停、拖动、倍速、结束与重播均可复现 |
| 异常与降级                  | 缺贴图时能定位文件，图标失载时能辨认操作，减少动态效果后状态仍然可辨       |

**样稿验证范围。** 在桌面浏览器模拟的 320 和 390 宽度下查看了主要布局。复核动作页时，独立设计样稿中点击播放后按钮回到未播放状态，时间没有继续推进。上方深色图仅记录暂停外观。真实 PMX / VMD 播放、触屏手势、横屏和设备性能仍需在产品实现中单独验收。

后续迭代优先记录设备、可用宽高、主题、模型类型、复现操作和前后截图。先修正遮挡、误触和状态不同步，再调整装饰密度与动效。
