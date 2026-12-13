# 工程模板及第三方材料

## 应用及构建产物

Vue 3.5.43 和 babylon-mmd 1.3.0 使用 MIT 许可，@babylonjs/core 9.18.0 使用 Apache-2.0，@zip.js/zip.js 2.25.1 使用 BSD-3-Clause。运行 `pnpm build` 时 Vite 生成 `dist/licenses.md`，包含打包依赖的声明及许可文本。Service Worker 由 vite-plugin-pwa 2.0.0 和 Workbox 7.4.1 生成，另附 [Workbox 许可](public/workbox-license.txt)。

初始几何体由代码生成。项目采用 [MMDoki 横版 Logo](public/mmdoki-wordmark.svg) 和[紫蓝版应用图标](public/mmdoki-icon-violet.svg)，PNG 图标由应用图标原稿导出。当前没有移植 babylon-mmd-viewer 或 MikuMikuAR 代码，后续移植按[上游复用方案](docs/upstream-reuse.md)补充来源、修改记录和许可。

## 工程与维护工具

工程配置由 Liranius/vue-baseline 的 b8564ebb949a4412e67cba5e643eb52c16c452e8 派生，模板 MIT 许可见下方全文。MMDoki 于 2026-12-13 采用单包布局，替换示例业务，调整依赖、测试和构建配置。

项目知识启动器和检查器来自 basic-memory-setup 的 vue-baseline 素材（上游 2f7f126fff06416afec23e4d064a3d6269055ffd，MIT，同一版权声明），含 v1.18 复核扩展和项目缓存变量适配。2026-12-09 增加复核基点祖先校验、回归测试和恢复指引。运行时 Basic Memory 0.24.1 另行安装，不随应用发布。

Basic Machines / Basic Memory 1d0e09b6f4876c3f339c30e8dbfcf66e59e2c356 的 plugins/codex/skills 中 bm-orient、bm-decide、bm-writing、bm-remember、bm-checkpoint 五个官方技能来自上述 Vue 固定快照。模板存放在 common/official，生成后位于 .agents/skills。保留原文、元数据、图标及各目录的 LICENSE。docs/knowledge/schemas 的三个派生 schema 来自同版本 plugins/codex/schemas，修改记录见文件头。两类材料均按 AGPL-3.0-or-later 保留各自许可，MMDoki 主程序许可见仓库根目录的 LICENSE。源代码见 https://github.com/basicmachines-co/basic-memory/tree/1d0e09b6f4876c3f339c30e8dbfcf66e59e2c356/plugins/codex 。

## Vue 工程模板许可

MIT License

Copyright (c) 2026 Liranius

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
