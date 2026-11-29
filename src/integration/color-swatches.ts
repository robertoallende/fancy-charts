import { parseTable } from '../data/table-parser';
import type { SimpleConfig } from '../model/chart';

type ChartType = SimpleConfig['type'];

export const MAX_SWATCHES = 12;

/** ECharts' default continuous visualMap gradient, low → high. */
export const HEATMAP_DEFAULTS = ['#f6efa6', '#bf444c'] as const;

/** Used only when the theme palette is unavailable. */
const DEFAULT_PALETTE = ['#5470c6', '#91cc75', '#fac858', '#ee6666', '#73c0de', '#3ba272'];

/**
 * Labels of the items that entry n of `colors:` applies to, in order.
 * Mirrors the column/row selection rules in option-builder.ts.
 */
export function colorItems(type: ChartType, tableText: string, xAxis: string): string[] {
	if (type === 'heatmap') return ['Low', 'High'];

	const table = parseTable(tableText);
	if (!table) return [];

	const { headers, rows } = table;
	const xCol = xAxis.trim() && headers.includes(xAxis.trim()) ? xAxis.trim() : headers[0];
	let items: string[];

	if (type === 'pie' || type === 'funnel') {
		const i = headers.indexOf(xCol);
		items = rows.map(r => r[i] ?? '');
	} else if (type === 'sankey') {
		items = [...new Set(rows.flatMap(r => [r[0] ?? '', r[1] ?? '']))];
	} else {
		items = headers.filter(h => h !== xCol);
		if (type === 'scatter') items = items.slice(0, 1);
	}

	return items.slice(0, MAX_SWATCHES);
}

/** Normalize a color to #rrggbb for <input type="color">. Returns null if it can't (e.g. named colors). */
export function toHex(color: string): string | null {
	const c = color.trim().toLowerCase();

	const hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(c);
	if (hex) {
		const h = hex[1];
		if (h.length <= 4) return '#' + h.slice(0, 3).split('').map(d => d + d).join('');
		return '#' + h.slice(0, 6);
	}

	const fn = /^(rgba?|hsla?)\(([^()]*)\)$/.exec(c);
	if (!fn) return null;
	const parts = fn[2].split(/[\s,/]+/).filter(Boolean).map(p => parseFloat(p));
	if (parts.length < 3 || parts.slice(0, 3).some(isNaN)) return null;

	let [r, g, b] = parts;
	if (fn[1].startsWith('hsl')) [r, g, b] = hslToRgb(parts[0], parts[1] / 100, parts[2] / 100);

	return '#' + [r, g, b]
		.map(v => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0'))
		.join('');
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
	const k = (n: number) => (n + h / 30) % 12;
	const a = s * Math.min(l, 1 - l);
	const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
	return [f(0) * 255, f(8) * 255, f(4) * 255];
}

/** The color each swatch shows: what the chart will actually render. */
export function displayedColors(items: string[], colors: string[], palette: string[], type: ChartType): string[] {
	const source = colors.length
		? colors
		: type === 'heatmap' ? [...HEATMAP_DEFAULTS]
		: palette.length ? palette : DEFAULT_PALETTE;
	return items.map((_, i) => source[i % source.length]);
}

/**
 * The full colors list after swatch `index` changes to `value`.
 * Every other position keeps what it displayed, so later items don't cycle back to the first color.
 */
export function withSwatchChange(
	items: string[], colors: string[], palette: string[], type: ChartType, index: number, value: string,
): string[] {
	const next = displayedColors(items, colors, palette, type).map(c => (colors.includes(c) ? c : toHex(c) ?? c));
	next[index] = value;
	return next;
}
