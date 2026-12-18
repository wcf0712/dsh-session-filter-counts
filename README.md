# 会话筛选计数（dsh-session-filter-counts）

**在 DSH 侧栏的“视图选项 → 筛选会话”中，为三个筛选选项显示右侧对齐的会话数量。**

[简体中文](./README.md) | [English](./README.en.md)

[![GitHub release](https://img.shields.io/github/v/release/wcf0712/dsh-session-filter-counts?label=release)](https://github.com/wcf0712/dsh-session-filter-counts/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)

> 非 DeepSeek 官方插件。它不修改 DSH 安装文件，也不替换内置插件；只向侧栏插槽注册一个遮挡组件。

## 效果

```text
筛选会话
  隐藏已归档                12个
  全部对话（显示已归档）    20个
  仅显示已归档               8个
```

数量显示在菜单项右侧，并与选中项的勾选图标保持对齐；数字使用等宽数字，数量变化时不容易左右跳动。

## 下载与安装

**目前尚未发布到 npm。** 可以通过 GitHub 仓库、Release 压缩包或源码安装。

### 方式一：在 DSH 中直接安装（推荐）

1. 打开 DSH Desktop 的插件管理（**Plugins → Add plugin**；中文界面可能显示为“插件管理 → 添加插件”）。
2. 在安装输入框中填入本仓库地址：

   ```text
   https://github.com/wcf0712/dsh-session-filter-counts
   ```

3. 按提示完成安装，然后刷新或重启 DSH Desktop。

### 方式二：下载 Release 压缩包

1. 打开 [Releases](https://github.com/wcf0712/dsh-session-filter-counts/releases/latest)。
2. 下载最新的 `dsh-session-filter-counts-<version>.zip` 并解压。
3. 在 DSH Desktop 的插件管理中选择解压后包含 `package.json` 的目录。
4. 刷新或重启 DSH Desktop。

### 方式三：从源码安装

在 GitHub 仓库页面点击 **Code → Download ZIP** 下载源码压缩包并解压，或者克隆仓库：

```bash
git clone https://github.com/wcf0712/dsh-session-filter-counts.git
```

然后在 DSH Desktop 的插件管理中选择该目录（目录中应包含 `package.json`）。

> 安装后插件默认启用，无需配置。

## 使用

1. 打开 DSH Desktop，确认插件管理中本插件处于启用状态。
2. 在左侧栏顶部点击“视图选项”图标（滑杆图标）。
3. 在“筛选会话”下方即可看到三个选项及各自右侧的会话数量。
4. 点击对应选项切换筛选；新增、归档、取消归档会话后数量会实时更新。
5. 刚安装或更新插件后，请刷新窗口（Ctrl+R）或重启 DSH Desktop 再查看。

## 计数口径

- **隐藏已归档**：未归档的普通会话数。
- **全部对话（显示已归档）**：所有普通会话数。
- **仅显示已归档**：已归档的普通会话数。
- 不统计子智能体会话；当前可见的新会话占位行会算作对应筛选中的一行。
- 不随分组折叠、“展开其余 N 个会话”或搜索词变化；始终计算该筛选覆盖的全部会话。
- 会话新增、归档、取消归档后实时更新。

## 兼容性

- 运行验证：DSH Desktop `0.2.2-rc.5`（Windows，中文界面）。
- `package.json` 的 `engines.dsh` 已精确固定为 `0.2.2-rc.5`。DSH 升级到其它版本时，本组合包会被整体跳过，内置工作区界面照常显示，不会用旧界面顶掉新版。
- 本插件包含当前版本内置工作区界面的副本；升级 DSH 后如果需要继续使用，需要按新版本的内置包重新生成客户端副本，见下方“重建客户端”。

## 实现

- 内置的工作区插件（`@deepseek-ai/dsh-client-ui-workspace`，行 id `ui-workspace`）保持启用，服务、子插槽声明和其它界面全部沿用内置实现。
- 本插件只向 `sidebar.workspaces` 单入口插槽注册一个优先级为 `-100` 的遮挡项，用来替换侧栏里的工作区浏览区域。
- 遮挡项复用内置入口提供的 store、inject 回调和 children 声明，因此分组、排序、归档筛选、会话菜单、拖拽、目录选择等行为不变。
- 为避免与内置 `workspace` 语言命名空间冲突，本插件用独立的 `workspaceCounts` 命名空间注册同一套界面词条，并加入计数格式；支持中文、英文、日文、西班牙文、法文、德文、俄文、葡萄牙文。
- 如果遮挡组件自身出错，插槽框架会撤下它并回退到内置浏览器，不会影响输入框和其它界面。
- 停用或移除本插件后，内置工作区浏览器自动恢复显示。

## 重建客户端

`lib/client.js` 和 `src/` 中的工作区浏览界面由 DSH `0.2.2-rc.5` 内置的 `@deepseek-ai/dsh-client-ui-workspace` 修改而来。升级 DSH 后，可以按新版本重新生成：

1. 升级并启动新的 DSH Desktop。
2. 在本仓库目录中，用 DSH 自带的 Electron Node 运行重建脚本：

```powershell
$env:ELECTRON_RUN_AS_NODE = '1'
& "$env:DSH_NODE_EXECUTABLE" scripts/rebuild-client.cjs
```

（`DSH_NODE_EXECUTABLE` 和 `DSH_INSTALL_DIR` 由 DSH 会话环境提供；不在 DSH 会话中时，可把 DSH 的 Electron 可执行文件路径赋给 `DSH_NODE_EXECUTABLE`，并把新版本内置包的目录作为第一个参数传给脚本。）

脚本会从内置包重新复制 `lib/client.js` 和 `src/`，并应用本项目的修改；`package.json`、README、语言元数据和图标不会被覆盖。重建后请同步更新 `package.json` 的 `engines.dsh` 版本，并刷新或重启 DSH。

## 许可证

[MIT](./LICENSE)。

本项目的 `lib/client.js` 和 `src/` 包含来自 `@deepseek-ai/dsh-client-ui-workspace`（DSH `0.2.2-rc.5`）的修改代码，原项目版权为 Copyright (c) 2026 DeepSeek，原项目同样使用 MIT 许可证；原始许可证文本保留在 [LICENSE](./LICENSE) 中。本项目新增的改动以 MIT 许可证发布，Copyright (c) 2026 wcf0712。

## 隐私

- 不发送网络请求，不收集或上传数据。
- 只读取本地 DSH 的会话列表与归档状态，用于计算菜单中的数量。
