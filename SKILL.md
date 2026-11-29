---
name: fancy-charts
description: Generate valid fancy-charts blocks — embed interactive bar, line, pie, scatter, area, funnel, heatmap, and sankey charts in Obsidian notes using a simple YAML config and markdown table, with optional custom colors, per-chart height, and Y-axis range, or a raw ECharts option for full control
---

# Fancy Charts Block Schema — Version 3

A self-contained specification for the markdown-based chart format. Any app that reads files following this schema will produce compatible charts.

## Overview

Each chart lives inside a fenced code block with the identifier `fancy-charts`. This means:

- A chart can be **embedded anywhere in a note**, alongside prose, links, and other content
- A note may contain **zero, one, or multiple** charts
- Without the plugin installed, the block renders as an unstyled code block — the raw config and table remain fully human-readable

There are two modes:

- **Simple mode** — a short config section + a markdown table; the plugin builds the ECharts option automatically
- **Advanced mode** — a single `echarts:` key containing a full ECharts option object in YAML; the table is omitted

## Complete Example — Simple Mode

````markdown
```fancy-charts
---
version: 3
type: bar
title: Quarterly Revenue
xAxis: quarter
yAxis:
  - revenue
  - costs
---
| quarter | revenue | costs |
| --- | --- | --- |
| Q1 | 120 | 80 |
| Q2 | 200 | 110 |
| Q3 | 150 | 90 |
| Q4 | 180 | 100 |
```
````

## Complete Example — Advanced Mode

````markdown
```fancy-charts
echarts:
  xAxis:
    type: category
    data: [Q1, Q2, Q3, Q4]
  yAxis:
    type: value
  series:
    - type: bar
      data: [120, 200, 150, 180]
      name: Revenue
```
````

## Block Structure

### Simple Mode

```
```fancy-charts
---
{config}
---
{markdown table}
```
```

The block contains two sections divided by a `---` line:

1. A **config section** (YAML) specifying the chart type, title, and column mappings
2. A **markdown table** containing the data rows

Both the front-matter style (`---\nYAML\n---`) and the inline style (`YAML\n---`) are accepted.

### Advanced Mode

```
```fancy-charts
echarts:
  {ECharts option object}
```
```

When the top-level key `echarts:` is present, the block is treated as advanced mode. No `---` delimiter or markdown table is required.

## Config Keys — Simple Mode

| Key | Required | Default | Description |
|-----|----------|---------|-------------|
| `version` | no | `1` | Block format version. Blocks without this key are treated as version 1 |
| `type` | yes | — | Chart type. One of: `bar`, `line`, `pie`, `scatter`, `area`, `funnel`, `heatmap`, `sankey` |
| `title` | no | none | Chart title displayed above the chart |
| `xAxis` | no | first column | Column name to use as the category / X axis |
| `yAxis` | no | all other columns | Ordered list of column names to plot as series |
| `legend` | no | `true` | Whether to show the chart legend. Set to `false` to hide it |
| `colors` | no | theme palette | Ordered list of colors, one per series, slice, stage or node. See below |
| `height` | no | plugin setting | Chart height in pixels, 100–2000. Overrides the global default for this block |
| `yMin` | no | auto | Y-axis minimum: a number, or `dataMin` to fit the data |
| `yMax` | no | auto | Y-axis maximum: a number, or `dataMax` to fit the data |
| `yInterval` | no | auto | Spacing between Y-axis ticks; a number greater than 0 |

### `type`

```yaml
type: bar
```

Controls the chart type rendered by ECharts. All types share the same table-driven data format.

| Value | Description |
|-------|-------------|
| `bar` | Vertical bar chart; one bar series per `yAxis` column |
| `line` | Line chart; one line series per `yAxis` column |
| `pie` | Pie chart; `xAxis` column provides slice names, first `yAxis` column provides values |
| `scatter` | Scatter plot; `xAxis` column provides X values, first `yAxis` column provides Y values |
| `area` | Stacked area chart; one filled series per `yAxis` column, stacked cumulatively |
| `funnel` | Funnel chart; `xAxis` column provides stage names, first other column provides values |
| `heatmap` | Heatmap; first column = X category, second = Y category, third = numeric value; colour scale auto-computed |
| `sankey` | Sankey flow diagram; first column = source node, second = target node, third = flow value; nodes are derived automatically |

### Area chart example

````markdown
```fancy-charts
---
type: area
title: Monthly Trends
xAxis: month
---
| month | series A | series B | series C |
| --- | --- | --- | --- |
| Jan | 120 | 220 | 150 |
| Feb | 132 | 182 | 232 |
| Mar | 101 | 191 | 201 |
| Apr | 134 | 234 | 154 |
| May | 90 | 290 | 190 |
```
````

### Funnel chart example

````markdown
```fancy-charts
---
type: funnel
title: Sales Funnel
---
| stage | value |
| --- | --- |
| Awareness | 1000 |
| Interest | 600 |
| Consideration | 300 |
| Purchase | 100 |
```
````

### Heatmap example

````markdown
```fancy-charts
---
type: heatmap
title: Activity by Day and Time
---
| day | time | value |
| --- | --- | --- |
| Mon | Morning | 10 |
| Mon | Afternoon | 25 |
| Tue | Morning | 15 |
| Tue | Afternoon | 30 |
```
````

### Sankey example

````markdown
```fancy-charts
---
type: sankey
title: Energy Flow
---
| source | target | value |
| --- | --- | --- |
| Coal | Electricity | 120 |
| Gas | Electricity | 80 |
| Renewables | Electricity | 50 |
| Electricity | Industry | 100 |
| Electricity | Residential | 90 |
```
````

### `title`

```yaml
title: Quarterly Revenue
```

Optional. Rendered as the chart heading by ECharts. Omit the key to show no title.

### `xAxis`

```yaml
xAxis: quarter
```

The name of the column to use as the horizontal axis (bar/line), the slice label source (pie), or the X coordinate (scatter). Must exactly match a column header in the markdown table.

**Default**: the first column in the table.

### `yAxis`

```yaml
yAxis:
  - revenue
  - costs
```

An ordered list of column names to plot as series. Each entry must exactly match a column header in the markdown table. For `pie` and `scatter`, only the first entry is used.

**Default**: all columns except the `xAxis` column.

### `legend`

```yaml
legend: false
```

Optional. Controls whether the chart legend is rendered. Omitting the key or setting it to `true` shows the legend (default behaviour). Setting it to `false` hides it.

Applies to: `bar`, `line`, `pie`, `area`, `funnel`. Has no effect on `scatter`, `heatmap`, and `sankey`, which do not render a legend.

### `colors`

```yaml
colors: ["#e4572e", "#29335c", teal]
```

Optional. An ordered list of colors that replaces the theme palette. Entry *n* colors item *n*:

| Type | What each entry colors |
|------|------------------------|
| `bar`, `line`, `area`, `scatter` | one series (`yAxis` column), in order |
| `pie`, `funnel` | one slice / stage (table row), in order |
| `sankey` | one node, in order of first appearance in the table |
| `heatmap` | the colour gradient, from lowest to highest value |

Each entry is a hex code (`#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`), an `rgb()` / `rgba()` / `hsl()` / `hsla()` value, or a CSS color name.

**Quote hex codes.** In YAML, `#` after a space starts a comment, so `- #e4572e` is read as an empty entry and the chart shows an error. Write `"#e4572e"`, or use a flow list: `colors: ["#e4572e", "#29335c"]`.

If the list is shorter than the number of items, it repeats from the start. Omit the key (or use an empty list) to keep the theme palette, which starts with the Obsidian accent color.

### `height`

```yaml
height: 600
```

Optional. The height of this chart in pixels. Omit it to use the **Default chart height** from the plugin settings (300 px unless changed). Values below 100 or above 2000 are clamped to that range. Must be a number.

`height` also works in advanced mode, as a top-level key next to `echarts:`.

### `yMin`, `yMax`, `yInterval`

```yaml
yMin: 90
yMax: 145
yInterval: 5
```

Optional. Control the visible range and tick spacing of the Y axis without changing the data. Useful when values sit in a narrow band far from zero.

| Key | Accepts |
|-----|---------|
| `yMin` | a number, or `dataMin` (the smallest value in the data) |
| `yMax` | a number, or `dataMax` (the largest value in the data) |
| `yInterval` | a number greater than 0 |

When both `yMin` and `yMax` are numbers, `yMin` must be less than `yMax`. Set any subset of the three; the rest stay automatic.

Applies to: `bar`, `line`, `area`, `scatter`. Ignored by `pie`, `funnel`, `heatmap` and `sankey`.

These are separate keys rather than options under `yAxis`, because `yAxis` already lists the series columns.

### Narrow-range example

````markdown
```fancy-charts
---
version: 3
type: line
title: Values in a narrow range
xAxis: Day
height: 600
yMin: 90
yMax: 145
yInterval: 5
---
| Day | Maximum | Minimum | Average |
| --- | --- | --- | --- |
| Day 1 | 112 | 105 | 108 |
| Day 2 | 125 | 115 | 120 |
| Day 3 | 138 | 130 | 134 |
```
````

## Config Keys — Advanced Mode

| Key | Required | Description |
|-----|----------|-------------|
| `echarts` | yes | A YAML mapping that is passed directly to ECharts as the option object |
| `height` | no | Chart height in pixels, 100–2000. Same as in simple mode; not passed to ECharts |

```yaml
echarts:
  xAxis:
    type: category
    data: [Mon, Tue, Wed]
  yAxis:
    type: value
  series:
    - type: bar
      data: [10, 20, 30]
```

The value of `echarts:` must be a YAML mapping (not a list or scalar). It is forwarded to ECharts after sanitization (see Security below).

Advanced mode gives full access to ECharts features — multiple series types, custom axes, `dataset`, `visualMap`, etc. — at the cost of writing the option object by hand.

## Markdown Table — Simple Mode

The table appears immediately after the closing `---` of the config section.

### Structure

```
| column1 | column2 | column3 |
| --- | --- | --- |
| value   | value   | value   |
```

1. **Header row** — column names; these are referenced by `xAxis` and `yAxis`
2. **Separator row** — standard markdown table separator (`| --- |`)
3. **Data rows** — one row per data point; all cells are treated as strings and coerced to numbers by ECharts where needed

### Rules

- Column names are case-sensitive and must match `xAxis` / `yAxis` values exactly
- Empty cells are valid — ECharts handles missing values according to the series type
- Row order determines display order
- A table with only a header and separator row (no data rows) is valid and renders an empty chart
- Extra columns not referenced by `xAxis` or `yAxis` are ignored

## Parsing Algorithm

1. Extract the raw string from the `fancy-charts` fenced block
2. Strip an optional leading `---` line (front-matter style)
3. If the source contains the `echarts:` key at the top level and no `---` delimiter, treat as **advanced mode** (step 8)
4. Otherwise, split on the first `---` line to separate config from table
5. Parse the config as YAML
6. Validate required keys: `type` must be present and one of the allowed values
7. Validate column references: `xAxis` and `yAxis` values must match headers in the table
8. **Advanced mode**: extract the `echarts:` value, sanitize (see Security), and pass to ECharts
9. **Simple mode**: parse the markdown table; auto-detect `xAxis` (first column) and `yAxis` (remaining columns) if not specified; build the ECharts option

**On parse failure**: a styled error panel is displayed in place of the chart.

## Security

Advanced mode sanitizes the `echarts:` option before it reaches ECharts:

- `title.link` values starting with `javascript:` (case-insensitive) are removed
- `tooltip.formatter` string values are removed (only function formatters are safe, and YAML cannot express functions)

These restrictions prevent XSS when the plugin is used in a shared vault context.

## Minimum Viable Block

```
```fancy-charts
---
type: bar
---
| category | value |
| --- | --- |
| A | 10 |
| B | 20 |
```
```

With no `xAxis` or `yAxis` specified, the first column becomes the X axis and all remaining columns become series.

## Compatibility Notes

- Without the plugin, the block renders as a plain code block — all config and table data remain visible as plain text
- The markdown table inside a simple-mode block is valid markdown and readable in any text editor or Markdown viewer
- Removing the plugin leaves all data intact and recoverable
- The config section and the `echarts:` key are parsed by a built-in minimal YAML parser. It supports block and flow mappings, block and flow sequences, plain, single-quoted and double-quoted scalars, numbers, booleans, null, and comments. It does **not** support anchors and aliases (`&a`, `*a`), merge keys (`<<:`), explicit tags (`!!str`), or multi-line block scalars (`|`, `>`)
