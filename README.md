# MMDoki

MMDoki 是面向手机和平板的本地 MMD 查看、编辑和交互工具，采用 [AGPL-3.0](LICENSE)。公开应用可以独立构建和运行，无需账户、业务后端、密钥或私有插件。

**当前处于第零阶段。** 启动后会看到一颗由代码生成的多面体爱心，可以拖动视角、缩放、切换自转、线框和网格。这个场景用来验证 WebGL 和移动端布局。官方 PMX 加载器已经注册，本地选取模型、解析贴图和初始化物理仍在 [P0-01 计划](docs/roadmap.md)中。

## 本地启动

使用 Node.js 24.21.0 和 pnpm 12.4.2。版本分别记录在 [`.node-version`](.node-version) 和 [`package.json`](package.json)。使用 fnm 时，在项目根目录执行 `fnm install`、`fnm use`。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

打开终端显示的本地地址，按 Ctrl+C 停止服务。开发服务器不启用离线缓存。验证生产版时，执行 `pnpm build` 和 `pnpm preview`，首次联网访问并等待 Service Worker 完成安装后，可断网刷新。部署时使用 HTTPS，当前构建默认从站点根路径提供服务。

## 开发与检查

首次参与开发时运行 `pnpm hooks:install` 和 `pnpm exec playwright install chromium`。本地 Git 钩子会修复并重新暂存符合规则的文件。PR 中的每条提交消息（含合并提交）均遵循 Conventional Commits，详见[提交与合并](docs/engineering.md#提交与合并)。

| 命令             | 用途                                                                       |
| ---------------- | -------------------------------------------------------------------------- |
| `pnpm check`     | 检查格式、静态规则、单元测试和类型，生成生产构建                           |
| `pnpm test:e2e`  | 重新构建并用 Chromium 访问生产预览，默认端口 4187，可用 `SMOKE_PORT` 更换  |
| `pnpm test:unit` | 运行 Vitest，用 Babylon.js NullEngine 检查场景和加载器，并测试项目知识工具 |
| `pnpm format`    | 格式化文件，会写入工作区                                                   |
| `pnpm build`     | 类型检查后生成 `dist/`，包含 PWA 清单、缓存脚本和依赖许可清单              |

## 代码与资源

页眉使用[透明底横版 Logo](public/mmdoki-wordmark.svg)。替换[紫蓝版应用图标](public/mmdoki-icon-violet.svg)后，运行 `pnpm icons:generate`，用 Playwright Chromium 重新导出 Apple 触摸图标和 PWA 图标。

- [src/App.vue](src/App.vue) 管理 Vue 界面和场景的挂载、卸载。[src/scene](src/scene) 管理 Babylon.js、官方 babylon-mmd 和初始场景。
- [tests](tests) 存放单测，[e2e](e2e) 存放浏览器测试。[工程接入记录](docs/engineering.md) 说明验证范围和待办。
- 模型、动作和贴图需由用户合法取得。开发样本可放在已忽略的 `local-assets/`，不要放进会原样发布的 `public/`。公开仓库不提供第三方角色模型、下载入口或私人插件。
- 项目知识工具只供开发维护使用，启用方式见[项目知识](docs/project-knowledge.md)。普通开发、测试和构建均不依赖已安装的 Basic Memory 服务。

从[项目文档](docs/README.md)查看产品边界、架构、上游复用方案和开发计划。依赖及工程模板来源见[第三方声明](THIRD_PARTY_NOTICES.md)。
