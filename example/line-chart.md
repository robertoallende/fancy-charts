# Line Chart

```fancy-charts
---
version: 1
type: line
title: Monthly Active Users
xAxis: month
---
| month | users | sessions |
| --- | --- | --- |
| Jan | 1200 | 3400 |
| Feb | 1400 | 3900 |
| Mar | 1800 | 5100 |
| Apr | 1600 | 4600 |
| May | 2100 | 6200 |
| Jun | 2400 | 7100 |
```

Narrow range: custom height and Y-axis bounds, keeping the data in the table:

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
