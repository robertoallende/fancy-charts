# Changelog

## 0.3.0 - 29/11/2026

- Added optional `colors` field to simple mode: an ordered list of colors for series, pie slices, funnel stages, sankey nodes, or the heatmap gradient. The chart builder modal shows one color picker per item, plus a Reset button
- Added optional `height` field (simple and advanced mode): sets this chart's height in pixels, overriding the global default ([#1](https://github.com/robertoallende/fancy-charts/issues/1))
- Added optional `yMin`, `yMax` and `yInterval` fields for bar, line, area and scatter charts: set the Y-axis range and tick spacing without leaving simple mode; `dataMin` / `dataMax` fit the axis to the data ([#1](https://github.com/robertoallende/fancy-charts/issues/1))
- The chart builder modal has new Height and Y axis range fields
- Bumped block format to schema version 3 to reflect the new fields
- Fixed the YAML compatibility note in the schema docs and `SKILL.md`: it now describes the built-in parser and its unsupported features (anchors, aliases, merge keys, explicit tags, block scalars) instead of `js-yaml`

## 0.2.0 - 24/08/2026

- Added optional `legend` field to simple mode: set `legend: false` in the block config to hide the chart legend; the modal exposes this as a "Show legend" checkbox
- Bumped block format to schema version 2 to reflect the new field
- Added `SKILL.md` — install Fancy Charts as an agent skill with `npx skills add robertoallende/fancy-charts` to give your AI coding assistant the full block schema; works with Claude Code, Kiro, Codex, Pi, and [75+ other agents](https://skills.sh)

## 0.1.6 - 04/08/2026

- Fixed modal preview chart overlap when switching types: `setOption` now passes `notMerge: true` so changing from bar to pie (or any other type) fully replaces the chart state instead of merging, preventing stale axes and series from persisting in the preview
- Added custom ribbon icon using the Fancy Charts logo SVG

## 0.1.5 - 04/08/2026

- Removed unnecessary type assertions flagged by the Obsidian linter (`parseSingleQuoted` and `parseDoubleQuoted` already return `string`)

## 0.1.4 - 03/08/2026

- Fixed CSS `!important` violations — specificity is now achieved with parent-class selectors instead
- Replaced `document.createElement` calls with Obsidian's `createEl`, `createDiv`, and `el.empty()` DOM helpers to satisfy the Obsidian community plugin reviewer requirements
- Replaced `window.setTimeout` / `window.clearTimeout` throughout and typed the debounce timer as `number` to avoid conflicts with Node.js type definitions
- Replaced the `yaml` npm package with a hand-written minimal YAML parser, removing `atob` / `btoa` from the compiled bundle; the advanced mode textarea now notes which YAML features are not supported (anchors, aliases, merge keys)
- Implemented `getSettingDefinitions()` for Obsidian 1.13.0+ settings search compatibility
- Added a schema version guard: blocks created with a future version of the plugin show an "update the plugin" message instead of silently misrendering

## 0.1.0 - 03/08/2026

- Charts embedded in notes as fenced code blocks — the data lives as a plain Markdown table inside each block, readable even without the plugin
- Eight chart types: bar, line, pie, scatter, stacked area, funnel, heatmap, sankey
- Simple mode: a wizard UI with live preview, grid table editor, and auto-detected x-axis column
- Advanced mode: raw ECharts option written as YAML, full control over every chart property
- Theme-aware rendering: follows Obsidian's light and dark mode automatically
- Configurable default chart height in plugin settings
