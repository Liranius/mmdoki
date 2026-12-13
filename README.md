# MMDoki

MMDoki 是面向手机和平板的本地 MMD 查看、编辑和交互工具，采用 [AGPL-3.0](LICENSE)。公开应用可以独立构建和运行，无需账户、业务后端、密钥或私有插件。

**当前处于第零阶段。** 可在浏览器中直接打开本地 ZIP 模型包或 PMX，查看贴图、透明材质和物理效果。启动时显示程序生成的多面体爱心。详见[开发路线图](docs/roadmap.md)。

## 打开本地模型

1. 点击「导入 → 选择 ZIP」。只有一个可打开的文件时会自动进入。若列出多个 PMX 或内层 ZIP，按文件名和目录选择。遇到旧编码的文件名，请先确认名称，乱码时可切换中文 GB18030 或日文 Shift_JIS。
2. 已解压的模型可用「选择文件夹」打开，保留 PMX 和贴图的目录结构。也可以用「选择文件」同时选中 PMX 和贴图。普通多选不保留目录，贴图按唯一文件名匹配。只选 PMX 也能打开，未加载的贴图可在「模型」中查看。
3. 拖动旋转视角，双指或滚轮缩放。可以切换自转、线框和网格。「复位」恢复视角、停止自转并重新初始化物理。在「模型」中可以换模型或返回初始场景。

文件仅在本机处理，刷新后需要重新选择。当前一次显示一个 PMX。ZIP 最多打开 3 层（含外层），暂不支持加密文件。遇到加密或[容量限制](docs/engineering.md#p0-02-zip-导入验证)时，请先在本机解压，再选择模型文件夹。

## 本地启动

使用 Node.js 24.21.0 和 pnpm 12.4.2。版本分别记录在 [`.node-version`](.node-version) 和 [`package.json`](package.json)。使用 fnm 时，在项目根目录执行 `fnm install`、`fnm use`。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

打开终端显示的本地地址，按 Ctrl+C 停止服务。开发服务器不启用离线缓存。验证生产版时，执行 `pnpm build` 和 `pnpm preview`，首次联网访问并等待 Service Worker 完成安装后，可断网刷新。部署时使用 HTTPS，当前构建默认从站点根路径提供服务。

## 开发与检查

首次参与开发时运行 `pnpm hooks:install` 和 `pnpm exec playwright install chromium`。本地 Git 钩子会修复并重新暂存符合规则的文件。PR 中的每条提交消息（含合并提交）均遵循 Conventional Commits，详见[提交与合并](docs/engineering.md#提交与合并)。

| 命令             | 用途                                                                      |
| ---------------- | ------------------------------------------------------------------------- |
| `pnpm check`     | 检查格式、静态规则、单元测试和类型，生成生产构建                          |
| `pnpm test:e2e`  | 重新构建并用 Chromium 访问生产预览，默认端口 4187，可用 `SMOKE_PORT` 更换 |
| `pnpm test:unit` | 运行 Vitest，检查贴图路径、场景、加载器和项目知识工具                     |
| `pnpm format`    | 格式化文件，会写入工作区                                                  |
| `pnpm build`     | 类型检查后生成 `dist/`，包含 PWA 清单、缓存脚本和依赖许可清单             |

## 代码与资源

页眉使用[透明底横版 Logo](public/mmdoki-wordmark.svg)。替换[紫蓝版应用图标](public/mmdoki-icon-violet.svg)后，运行 `pnpm icons:generate`，用 Playwright Chromium 重新导出 Apple 触摸图标和 PWA 图标。

- [src/App.vue](src/App.vue) 管理 Vue 界面和场景的挂载、卸载。[src/scene](src/scene) 管理 Babylon.js、官方 babylon-mmd 和初始场景。
- [tests](tests) 存放单测，[e2e](e2e) 存放浏览器测试。[工程接入记录](docs/engineering.md) 说明验证范围和待办。
- 模型、动作和贴图需由用户合法取得。开发样本可放在已忽略的 `local-assets/`，不要放进会原样发布的 `public/`。公开仓库不提供第三方角色模型、下载入口或私人插件。
- 项目知识工具只供开发维护使用，启用方式见[项目知识](docs/project-knowledge.md)。普通开发、测试和构建均不依赖已安装的 Basic Memory 服务。

从[项目文档](docs/README.md)查看产品边界、架构、上游复用方案和开发计划。依赖及工程模板来源见[第三方声明](THIRD_PARTY_NOTICES.md)。
