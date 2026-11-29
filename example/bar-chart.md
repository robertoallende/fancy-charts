# Bar Chart

Simple bar chart with multiple series, auto-detected from the table columns.

```fancy-charts
---
version: 1
type: bar
title: Quarterly Revenue
xAxis: quarter
---
| quarter | sales | profit |
| --- | --- | --- |
| Q1 | 120 | 30 |
| Q2 | 200 | 50 |
| Q3 | 150 | 35 |
| Q4 | 180 | 45 |
```

Single series using explicit `yAxis`:

```fancy-charts
---
version: 1
type: bar
title: Sales Only
xAxis: quarter
---
| quarter | sales | profit |
| --- | --- | --- |
| Q1 | 120 | 30 |
| Q2 | 200 | 50 |
| Q3 | 150 | 35 |
| Q4 | 180 | 45 |
| Q5 | 200 | 10 |
```


Custom colors with `colors` (one per series, in order; quote hex codes):

```fancy-charts
---
version: 3
type: bar
title: Custom Colors
xAxis: quarter
colors: ["#e4572e", "#29335c"]
---
| quarter | sales | profit |
| --- | --- | --- |
| Q1 | 120 | 30 |
| Q2 | 200 | 50 |
| Q3 | 150 | 35 |
| Q4 | 180 | 45 |
```
