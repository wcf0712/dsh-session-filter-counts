# Session filter counts (`dsh-session-filter-counts`)

**Shows the number of sessions beside each archived-filter option in the DSH sidebar's View options → Filter sessions menu, right-aligned.**

[简体中文](./README.md) | English

[![GitHub release](https://img.shields.io/github/v/release/wcf0712/dsh-session-filter-counts?label=release)](https://github.com/wcf0712/dsh-session-filter-counts/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)

> Unofficial plugin. It does not modify the DSH installation or replace the built-in plugin; it only shadows one sidebar slot.

## Result

```text
Filter sessions
  Hide archived                12
  All conversations (show archived)  20
  Archived only                 8
```

The count is aligned to the right, in the same column as the selection checkmark, and uses tabular numerals so it does not jitter when the number changes.

## Download and installation

**This package is not published on npm yet.** Install it from the GitHub repository, a Release ZIP, or source.

### Option 1: Install directly in DSH (recommended)

1. In DSH Desktop, open the plugin manager (**Plugins → Add plugin**; labels may vary by UI language).
2. Enter this repository address in the install field:

   ```text
   https://github.com/wcf0712/dsh-session-filter-counts
   ```

3. Complete the installation, then refresh or restart DSH Desktop.

### Option 2: Download the release ZIP

1. Open [Releases](https://github.com/wcf0712/dsh-session-filter-counts/releases/latest).
2. Download the latest `dsh-session-filter-counts-<version>.zip` and extract it.
3. In DSH Desktop's plugin manager, choose the extracted folder that contains `package.json`.
4. Refresh or restart DSH Desktop.

### Option 3: Install from source

On the GitHub repository page, click **Code → Download ZIP**, or clone the repository:

```bash
git clone https://github.com/wcf0712/dsh-session-filter-counts.git
```

Then choose that folder in the DSH Desktop plugin manager (the folder should contain `package.json`).

> The plugin is enabled by default after installation and needs no configuration.

## Usage

1. Open DSH Desktop and confirm the plugin is enabled in the plugin manager.
2. Click the **View options** icon (the sliders icon) at the top of the left sidebar.
3. Under **Filter sessions**, the three options now show their session counts on the right.
4. Click an option to switch filters; the counts update live as sessions are created, archived, or unarchived.
5. After installing or updating the plugin, refresh the window (Ctrl+R) or restart DSH Desktop before checking.

## What is counted

- **Hide archived**: non-archived ordinary sessions.
- **All conversations (show archived)**: all ordinary sessions.
- **Archived only**: archived ordinary sessions.
- Subagent sessions are not counted. The current visible new-session placeholder counts as one row in the matching filter.
- The count does not change with group folding, "Show N more sessions", or the search query; it always counts every session covered by the filter.
- Counts update live when sessions are created, archived, or unarchived.

## Compatibility

- Verified on DSH Desktop `0.2.2-rc.5` (Windows, Chinese UI).
- `engines.dsh` in `package.json` is pinned to `0.2.2-rc.5`. On another DSH release the whole bundle is skipped and the built-in workspace UI remains active, so the old UI will not replace a newer one.
- The plugin ships a copy of that version's built-in workspace browser. After a DSH upgrade, regenerate the client copy from the new built-in package if you want to keep using it (see "Rebuilding the client").

## How it works

- The built-in workspace plugin (`@deepseek-ai/dsh-client-ui-workspace`, row id `ui-workspace`) stays enabled. Its services, child slot declarations, and all other UI remain in place.
- This plugin only registers a shadow occupant for the single `sidebar.workspaces` slot at priority `-100`, replacing the sidebar workspace browser.
- The shadow reuses the built-in entry's store, inject callbacks, and child slot declarations, so grouping, ordering, archive filtering, session menus, drag-and-drop, and directory picking are unchanged.
- To avoid conflicting with the built-in `workspace` locale namespace, the plugin registers the same UI dictionaries under its own `workspaceCounts` namespace and adds the count format. Chinese, English, Japanese, Spanish, French, German, Russian, and Portuguese are included.
- If the shadow component fails, the slot framework retires it and falls back to the built-in browser; the composer and other UI are unaffected.
- Disabling or removing the plugin restores the built-in workspace browser automatically.

## Rebuilding the client

`lib/client.js` and `src/` are derived from the DSH `0.2.2-rc.5` built-in package `@deepseek-ai/dsh-client-ui-workspace`. After upgrading DSH, regenerate them from the new built-in package:

1. Upgrade and start the new DSH Desktop.
2. In this repository, run the rebuild script with DSH's Electron Node:

```powershell
$env:ELECTRON_RUN_AS_NODE = '1'
& "$env:DSH_NODE_EXECUTABLE" scripts/rebuild-client.cjs
```

(`DSH_NODE_EXECUTABLE` and `DSH_INSTALL_DIR` are provided by a DSH session environment. Outside a DSH session, set `DSH_NODE_EXECUTABLE` to the DSH Electron executable path and pass the new built-in package directory as the first argument to the script.)

The script re-copies `lib/client.js` and `src/` from the built-in package and applies this project's changes. `package.json`, README, locale metadata, and the icon are not overwritten. Update `engines.dsh` in `package.json` to the new release afterwards, then refresh or restart DSH.

## License

[MIT](./LICENSE).

`lib/client.js` and `src/` contain modified code from `@deepseek-ai/dsh-client-ui-workspace` (DSH `0.2.2-rc.5`), Copyright (c) 2026 DeepSeek, also MIT licensed. The original license text is retained in [LICENSE](./LICENSE). Changes added by this project are released under the same MIT license, Copyright (c) 2026 wcf0712.

## Privacy

- No network requests and no data collection or upload.
- Reads only the local DSH session list and archive state to compute the menu counts.
