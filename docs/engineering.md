# 工程规范接入记录 v1.18

[仓库首页](../README.md) · [路线图](roadmap.md) · [项目知识](project-knowledge.md)

2026-12-13 使用 `engineering-standards` 1.0.0 复核。初始化前的提交为 `35dc2916`，首次完整工程提交为 `cbfcd3b0`。适用范围是仓库根目录的单包 Vue 应用、开发工具和 GitHub Actions。

应用由 Vue 3.5.43、TypeScript 6.0.3、Vite 8.3.8 构建，固定 Node.js 24.21.0 和 pnpm 12.4.2。引擎沿用 [P0-03](research/p0-03.md) 的 @babylonjs/core 9.18.0 和官方 babylon-mmd 1.3.0。

## 工程选择

| 范围与依据                 | 采用方式                                                                                                                 | 验收条件                                                     |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------ |
| 工具链与依赖，单包工程必选 | 在仓库根目录使用 pnpm，版本和构建许可见 [package.json](../package.json) 与 [pnpm-workspace.yaml](../pnpm-workspace.yaml) | 冻结安装可复现，版本和锁文件失配时失败                       |
| Vue 与样式，前端工程必选   | 严格类型、Oxfmt、Oxlint、ESLint、Stylelint、Vitest、Playwright                                                           | 能发现脚本、模板、样式和测试错误，生产预览能在 Chromium 打开 |
| Git 提交，仓库必选         | [Lefthook](../lefthook.yml) 顺序修复暂存文件，commitlint 检查提交消息                                                    | 拒绝不可修复的问题和非法消息，不混入未暂存编辑               |
| 持续集成，GitHub 仓库适用  | [GitHub Actions](../.github/workflows/ci.yml) 检查 PR、main 推送和手动运行，PR 另查提交消息                              | 在平台验证检查失败、取消、跳过和过期结果均不能替代成功检查   |
| 项目知识，开发维护适用     | 本地 Basic Memory 0.24.1，按工作树隔离配置和索引                                                                         | 项目标识和目录正确，知识工具不进入应用包                     |

## 维护与复查

- 仓库维护者负责本页、工具链和 CI。每季度及阶段发布前复查一次，记录日期、提交、适用条款、实际结果和遗留项。开发入口见 [AGENTS.md](../AGENTS.md)，知识来源复核见[项目知识](project-knowledge.md)。
- 规范变更、直接依赖或 CI Action 发布重要修复、出现兼容性问题时提前复查。升级时说明动机和影响，同步版本声明、锁文件及受影响的许可声明。调整 Node 或 pnpm 时同时核对本地版本、运行时限制和 CI。
- 依赖升级后从干净检出运行 `pnpm install --frozen-lockfile` 和 `pnpm check`。前端、构建或浏览器环境变化时加跑 `pnpm test:e2e`。改动检查工具或钩子时，在隔离副本验证错误能被拦截、恢复后能通过。引擎升级另按[架构约定](architecture.md)复测。
- 只有规范允许的例外才能申请。维护者在对应 PR 审批，本页记录条款、范围、原因、负责人、替代措施、截止日期、复验条件和审批链接。到期复验后关闭或重新评审。提交套件不可豁免。当前没有已批准例外。

## 提交与合并

协作变更以 `main` 为目标发起 PR。每个新增提交都遵循 Conventional Commits。工作流从事件取得 `BASE_SHA` 和 `HEAD_SHA`，逐条检查 `BASE_SHA..HEAD_SHA`，包含分支上的合并提交。同步主分支时优先使用 rebase。采用合并提交时显式填写合规消息，如 `chore: merge main into preview`。

维护者审查改动、依赖和测试证据。合并前解决审查意见，确认分支已与目标分支同步，最新 PR 的 `Quality` 成功后再合入。优先使用 Rebase and merge。作者追加提交或目标分支更新后重新确认结果。禁止用旧结果、推送或手动运行的 `CI result` 代替 PR 检查，不通过直推、强推或管理员绕过检查。

### 远端验收清单

2026-12-15，公开仓库 [Liranius/mmdoki](https://github.com/Liranius/mmdoki) 首次合入工程代码。推送前用 Gitleaks 8.30.1 扫描 `main` 可达的 16 个提交，另查历史文件、路径、提交消息和作者信息。未发现需要改写的敏感信息。原有 19 个工作区改动和本地知识快照均未发布。

- **正式合并**。[PR #1](https://github.com/Liranius/mmdoki/pull/1) 的 [Quality](https://github.com/Liranius/mmdoki/actions/runs/49540004839) 通过后，使用合并提交 `dbcad74b` 保留 15 个原始提交标识。合并结果与 `2eea512a` 的文件树相同，[主分支 CI](https://github.com/Liranius/mmdoki/actions/runs/49542426969) 通过。
- **失败与恢复**。[测试 PR #2](https://github.com/Liranius/mmdoki/pull/2) 的[非法中间合并消息](https://github.com/Liranius/mmdoki/actions/runs/49540229240)、[单元测试失败](https://github.com/Liranius/mmdoki/actions/runs/49541017040)、[跳过必需步骤](https://github.com/Liranius/mmdoki/actions/runs/49541230611)和[取消运行](https://github.com/Liranius/mmdoki/actions/runs/49541738457)均导致 `Quality` 失败，旧提交的成功结果不能放行新提交。[恢复原文件树后通过](https://github.com/Liranius/mmdoki/actions/runs/49541841615)，测试 PR 已关闭，未合入。
- **分支保护**。通过 [main 保护设置](https://github.com/Liranius/mmdoki/settings/branches)核实必须走 PR，分支须与目标同步，最新的 GitHub Actions `Quality` 必须成功，所有评审对话须解决。当前要求 0 个批准，推送新提交后撤销过期批准。管理员同样受限，禁用强推和删除。
- **依赖治理**。[依赖图](https://github.com/Liranius/mmdoki/network/dependencies)报告 `pnpm-lock.yaml` 可解析，识别 772 条依赖，同时识别 `package.json` 和 CI 工作流。[Dependabot 告警](https://github.com/Liranius/mmdoki/security/dependabot)已启用。合并后 GitHub 提示 18 条告警，其中高危 2 条、中危 14 条、低危 2 条。当次未升级依赖，未启用自动修复 PR。
- **秘密保护**。通过[仓库安全设置](https://github.com/Liranius/mmdoki/settings/security_analysis)核实秘密扫描和推送保护已启用。仅检查设置，未推送真实密钥做验证。

### 2026-12-15 构建与测试工具更新

针对首次合并后的依赖告警，Vite 从 8.3.0 更新到 8.3.8，Vitest 和随附的 `@vitest/mocker` 从 4.1.11 更新到 4.1.12。应用直接运行依赖不变。

上游工具仍声明较早的主版本。在 [pnpm 配置](../pnpm-workspace.yaml)中仅对 Workbox Build 和 js-beautify 指定 `glob` 14.0.9，对 EditorConfig、ESLint 和 filelist 指定 `minimatch` 11.0.13。维护者升级这些工具时逐条检查其依赖范围，原生支持修复版本后移除对应覆盖，重新生成锁文件并验证冻结安装、文件匹配、静态检查和离线加载。合入后复查 [Dependabot](https://github.com/Liranius/mmdoki/security/dependabot) 的处理结果。

基于 `dbcad74b` 的独立工作树，使用 `engineering-standards` 1.1.2 复核。Windows 上 `pnpm install --offline --frozen-lockfile`、`pnpm check` 和 `pnpm test:e2e` 通过，含 54 项单测和 30 项 Chromium 用例。离线重开和资源加载通过，Vite 仍有分块体积提示。

## 初始化时的本地验证

Windows，本地工作区执行正向检查。故障和测试提交均在独立的临时 Git 副本中构造。表中括号为命令退出码。

| 验证入口                                                                     | 结果                                                                                                                                                                                    |
| ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm install --offline --frozen-lockfile`                                   | 两个干净副本均从 pnpm 缓存完成安装（0）。单独改动 Vue 版本触发 `ERR_PNPM_OUTDATED_LOCKFILE`（1）                                                                                        |
| Node.js 24.20.0 下运行安装、`pnpm run ci:format`、`pnpm exec vite --version` | 均触发 `ERR_PNPM_BAD_RUNTIME_VERSION`（1）。切回 24.21.0 后恢复（0）                                                                                                                    |
| `pnpm ci:lint`、`pnpm run types`                                             | 普通 TS 和 Vue 脚本漏处理 Promise、模板缺少 key 分别被 `no-floating-promises` 和 `vue/require-v-for-key` 拦截（1）。Stylelint 拒绝无效颜色（2），vue-tsc 报告模板属性不存在 TS2339（2） |
| `pnpm test:unit`、`pnpm test:e2e`                                            | 注入失败断言时两种测试均失败（1），Playwright 也拒绝 `test.only`（1）                                                                                                                   |
| `pnpm hooks:install` 后实际提交                                              | 默认钩子目录安装成功（0），错误代码和消息被拒（1）。部分暂存经格式化后仅提交预期行，改名、删除及非源码变更均通过（0）。显式配置自定义 `core.hooksPath` 时 Lefthook 会拒绝默认安装       |
| `pnpm knowledge:doctor`、`pnpm knowledge:check --all`                        | 本地服务握手、项目绑定及启动上下文检查通过（0），复核未发现待处理的笔记                                                                                                                 |

另在两个临时副本分别通过 `knowledge.mjs cli tool write-note` 创建独立探针，再从各自的 `src/` 子目录通过 `read-note` 读回。各自只能读到本副本的标记。此测试使用本地命令行，未启动新的 Codex 会话。

## 本地复验

2026-12-13，Windows，基于 `cbfcd3b0` 及本轮改动。工程检查和浏览器冒烟在仓库根目录运行，故障注入使用临时副本。

| 范围         | 验证方法与结果                                                                                                                                                                                                              |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 工程检查     | `pnpm check` 通过（0）。24 个 Vitest 用例中 23 个覆盖知识工具，1 个用 NullEngine 验证场景重建、释放及二进制 PMX 加载器注册。                                                                                                |
| E2E 检查范围 | [浏览器用例](../e2e/smoke.spec.ts) 中注入类型错误，`pnpm type-check` 报 TS2322（2）。改为 `test.only` 后，`pnpm ci:lint` 报 `playwright/no-focused-test`（1），Playwright 列举用例时因 `forbidOnly` 拒绝（1）。恢复后通过。 |
| 浏览器冒烟   | `pnpm test:e2e` 构建并启动独占端口的生产预览，4 个 Chromium 用例通过（0）。在副本中分别让线框变成空白、触发意外控制台错误或未捕获异常，测试均失败（1）。恢复后连续两轮通过。                                                |
| PR 提交消息  | 在 Git Bash 执行工作流中的提交检查。空范围、非法中间提交、非法合并消息均失败（1），包含合法合并提交的范围通过（0）。                                                                                                        |
| CI 结果汇总  | 用模拟步骤状态执行工作流的校验脚本。失败、跳过、取消或缺少成功标记时被拒绝（1），全部成功且有标记时通过（0）。                                                                                                              |

### 浏览器用例的通过条件

- 手机竖屏关闭网格后，在 96 × 96 采样中检查实体，alpha 大于 200 的像素须超过 500 个。线框保留抗锯齿边缘，同一帧中 alpha 大于 10 的像素须大于 50 且小于 500。切回实体后复查原阈值。另检查自转、复位和窄屏下的帮助按钮。
- 桌面键盘按页面顺序访问帮助、画布和自转。打开帮助后焦点进入关闭按钮，按 Escape 或激活关闭按钮后焦点回到帮助入口。
- Service Worker 就绪后断网刷新，检查应用标识、清单图标、控制区和场景像素。
- 禁用 WebGL 时显示错误且隐藏控制区。恢复支持并点击重新加载后，错误消失，场景可见且自转可用。仅此用例允许一次预期的 WebGL 控制台报错。任何未捕获的页面异常和额外错误都会导致失败。

## P0-01 本地模型验证

2026-12-13，Windows 桌面 Chromium，WebGL 2。使用上文固定的引擎版本、单线程 SPR WASM 和集成 Bullet。视角根据可见网格取景，自转时移动相机。切换模型先加载到独立场景，成功后释放旧场景及其物理运行时。文件和贴图不持久化。

- **可重复测试**。[浏览器用例](../e2e/pmx.spec.ts)使用[程序生成的 PMX](../e2e/pmxFixture.ts)。离线刷新后从多模型目录选择一个 PMX，读取含上级目录、反斜杠和中文文件名的相对贴图。半透明绿色面板的像素 alpha 为 128。另一块面板受重力下落，复位后回到画面并再次落下。另测缺图、无刚体、损坏文件、物理模块加载失败后重试及横屏入口。
- **真实样本**。核对 [P0-03 两份主 PMX](research/p0-03.md#第二轮--真实-pmx-骨架与物理) 的哈希前缀后，在开发版冷启动和离线生产版中依次导入、复位、切换并返回初始场景。390 × 844 视口下关闭网格，画布采样均有超过 4 万个 alpha 大于 200 的像素，运行时分别报告 229 和 132 个刚体，未报告未加载贴图。样本在内存中读取，仓库和自动测试不依赖这些文件。
- **贴图匹配**。[路径解析](../src/scene/localFiles.ts)优先匹配 PMX 所在目录的相对路径。样本中有仅写文件名、图片实际位于子目录的引用。此时允许按唯一文件名补匹配，重名时保留缺图提示。普通多选丢失目录时同样要求文件名唯一。仅将已选文件的缓冲区交给材质构建器，缺图不向网络请求。
- **透明材质**。默认透明度评估在合成样本上曾把 alpha 128 渲染为 255。[材质构建](../src/scene/localMaterials.ts)采用官方 `DepthWriteAlphaBlending`，按材质顺序混合并写入深度。复杂透明层遮挡和真机开销仍需对照。

此轮验证覆盖模型加载和物理初始化。保留 PMX 原始刚体与关节配置，未解决 P0-03 的配重漂移，未验收复杂动作、长时间内存占用或 Android、iOS 真机。

## P0-02 ZIP 导入验证

2026-12-13，在 Windows 桌面 Chromium 中用标准文件选择器打开 ZIP。首次打开时加载 [ZIP 模块](../src/scene/zip.ts)，通过 @zip.js/zip.js 2.25.1 读取目录。只有选中的内层 ZIP、PMX 和引用的贴图会解压到内存。每层单独解析相对路径，避免同名贴图跨包混用。模型切换沿用 P0-01 的场景和物理初始化流程。

- **文件名**。优先使用 ZIP 标记的 UTF-8 或 Unicode 路径。对未标记的非 ASCII 文件名尝试 GB18030 和 Shift_JIS，用户可在选择模型前切换编码。自动判断不保证准确。
- **容量与兼容性**。为限制内存开销，外层 ZIP 最大 256 MiB，最多 3 层，每层最多 2048 个条目。按目录声明的解压大小计，单文件最多 128 MiB，当前路径上各层累计最多 512 MiB，内层 ZIP 本身也计入。读取时校验输出大小和 CRC。暂不支持加密文件，超限或加密时可先在本机解压。
- **自动测试**。[单元测试](../tests/zip.test.ts)使用程序生成的 ZIP 检查编码、路径、读取取消、损坏条目、加密和部分容量限制。[浏览器测试](../e2e/pmx.spec.ts)在缺少 `showOpenFilePicker` 且离线时进入嵌套 ZIP，返回上一级后再选 PMX，确认相对贴图的像素 alpha 为 128。另测单模型自动打开、手动切换编码、损坏包保留场景及重试。
- **真实样本**。复用 P0-01 两份样本的原始 ZIP，开发版冷启动和离线生产版均分别列出 4 个和 2 个 PMX。依次选中主模型后，390 × 844 视口下关闭网格，按 P0-01 的方法采样均有超过 4 万个可见像素，分别报告 229 和 132 个刚体，无未加载贴图。两份 ZIP 均未写入仓库。桌面浏览器中的小视口检查不代表移动真机验收。

## P0-04 材质管理验证

2026-12-14，Windows 桌面 Chromium。[材质面板](../src/MaterialPanel.vue)按 PMX 顺序列出材质，支持名称搜索、只看已隐藏、单项和全部恢复。名称只用于展示和搜索。多件配件共用同一材质时会一起隐藏。

- **显示状态**。[加载器](../src/scene/pmx.ts)启用 `optimizeSubmeshes`，关闭 `optimizeSingleMaterialModel`，让单材质模型也有独立的材质子网格。手动隐藏只改变子网格的 `setEnabled`。VMD 模型显示轨道继续写入 `visibility`，材质 Morph 继续更新透明度与 `isVisible`。恢复时无需回放，也不保存旧帧的透明度。
- **自动回归**。[浏览器用例](../e2e/pmx.spec.ts)在内存中生成两个同名材质和[合成动作](../e2e/vmdFixture.ts)。隐藏第二块面板，播放骨骼动作，再切换到带模型显示关键帧的材质 Morph。读取画布像素，验证恢复后第 0 帧第二块的 alpha 为 128，第 60 帧两块均不可见，第 120 帧只显示第一块，卸载后两块均不透明。另用单材质 PMX 检查 320 像素宽度下的工具栏、搜索、复位、导入失败保留设置以及重新导入清空设置。
- **真实样本**。生产版首次缓存后离线重开，在 390 × 844 视口依次从原 ZIP 加载两份主 PMX，材质列表分别有 20 和 22 项。分别隐藏「头巾」与「神之眼」，播放并切换[两段复杂 VMD](research/p0-03.md#复杂-vmd-与衣料交叉抽样)，回到面板仍各保留一项手动隐藏。关闭网格后隐藏所有材质，画布中 alpha 大于 200 的像素数降至 0，全部恢复后重新出现。仅验证桌面浏览器行为，真机表现待测。

## 待验证

- 3D 场景与 PMX 运行时分开动态导入。场景模块约 908 kB，仍有 Vite 体积提示。单线程物理 WASM 约 546 kB，已纳入生产版离线缓存。首屏开销与移动设备内存仍待实测。
