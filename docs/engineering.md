# 工程规范接入记录 v1.18

[仓库首页](../README.md) · [路线图](roadmap.md) · [项目知识](project-knowledge.md)

2026-12-13 在 `mmdoki/` 初始化公开工程。基点为 `35dc2916`，下列检查覆盖基点上的未提交文件。单包应用由 Vue 3.5.43、TypeScript 6.0.3、Vite 8.3.0 构建，固定 Node.js 24.21.0 和 pnpm 12.4.2。引擎沿用 [P0-03](research/p0-03.md) 的 @babylonjs/core 9.18.0 和官方 babylon-mmd 1.3.0。

## 工程选择

| 范围与依据                 | 采用方式                                                                                                                 | 验收条件                                                     |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------ |
| 工具链与依赖，单包工程必选 | 在仓库根目录使用 pnpm，版本和构建许可见 [package.json](../package.json) 与 [pnpm-workspace.yaml](../pnpm-workspace.yaml) | 冻结安装可复现，版本和锁文件失配时失败                       |
| Vue 与样式，前端工程必选   | 严格类型、Oxfmt、Oxlint、ESLint、Stylelint、Vitest、Playwright                                                           | 能发现脚本、模板、样式和测试错误，生产预览能在 Chromium 打开 |
| Git 提交，仓库必选         | [Lefthook](../lefthook.yml) 顺序修复暂存文件，commitlint 检查提交消息                                                    | 拒绝不可修复的问题和非法消息，不混入未暂存编辑               |
| 持续集成，GitHub 仓库适用  | [GitHub Actions](../.github/workflows/ci.yml) 检查 PR、main 推送和手动运行，PR 另查提交消息                              | 在平台验证检查失败、取消、跳过和过期结果均不能替代成功检查   |
| 项目知识，开发维护适用     | 本地 Basic Memory 0.24.1，按工作树隔离配置和索引                                                                         | 项目标识和目录正确，知识工具不进入应用包                     |

## 本地验证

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

## 场景验收范围

- `pnpm check` 通过（0），覆盖格式、静态规则、24 个单元测试、类型及构建。场景测试使用 NullEngine 重建并释放两次，核对二进制 PMX 加载器注册。其余测试覆盖项目知识工具。
- `pnpm test:e2e` 通过（0），生产构建的 3 个 Chromium 用例均成功。读取画布像素核对实体和线框，检查视图按钮、帮助对话框、离线重开以及 WebGL 不可用时的提示。开发服务器另检查桌面、竖屏和横屏尺寸。
- 初始场景只包含本地程序生成的几何体。离线测试只验证应用资源缓存。真实 PMX、相对贴图、WASM 物理和设备兼容性仍按[第零阶段](roadmap.md)验收。

## 待验证

- 3D 场景通过动态导入与主界面分开。Vite 对约 1.06 MB 的场景模块发出体积警告，gzip 后约 248 kB。接入实际模型加载和物理模块时复测首屏开销与移动设备内存。
- 维护者首次推送后核验远端 CI、分支保护与合并条件。新会话中的知识工具加载和跨会话检索仍待验证。
