import { colorItems, toHex, displayedColors, withSwatchChange, HEATMAP_DEFAULTS, MAX_SWATCHES } from '../../src/integration/color-swatches';

const cartesian = '| quarter | revenue | costs |\n| --- | --- | --- |\n| Q1 | 1 | 2 |\n| Q2 | 3 | 4 |';
const rowsTable = '| stage | value |\n| --- | --- |\n| A | 10 |\n| B | 5 |\n| C | 1 |';
const flows     = '| source | target | value |\n| --- | --- | --- |\n| A | X | 1 |\n| B | X | 2 |\n| X | Y | 3 |';

describe('colorItems', () => {
	it.each(['bar', 'line', 'area'] as const)('lists the series columns for %s', (type) => {
		expect(colorItems(type, cartesian, 'quarter')).toEqual(['revenue', 'costs']);
	});

	it('defaults xAxis to the first column', () => {
		expect(colorItems('bar', cartesian, '')).toEqual(['revenue', 'costs']);
	});

	it('respects a non-first xAxis column', () => {
		expect(colorItems('bar', cartesian, 'costs')).toEqual(['quarter', 'revenue']);
	});

	it('lists only the first series for scatter', () => {
		expect(colorItems('scatter', cartesian, 'quarter')).toEqual(['revenue']);
	});

	it.each(['pie', 'funnel'] as const)('lists row names for %s', (type) => {
		expect(colorItems(type, rowsTable, '')).toEqual(['A', 'B', 'C']);
	});

	it('lists sankey nodes in first-appearance order', () => {
		expect(colorItems('sankey', flows, '')).toEqual(['A', 'X', 'B', 'Y']);
	});

	it('uses Low and High for heatmap', () => {
		expect(colorItems('heatmap', flows, '')).toEqual(['Low', 'High']);
	});

	it('returns no items for an invalid table', () => {
		expect(colorItems('bar', 'not a table', '')).toEqual([]);
	});

	it(`caps the list at ${MAX_SWATCHES} items`, () => {
		const rows = Array.from({ length: 20 }, (_, i) => `| r${i} | ${i} |`).join('\n');
		expect(colorItems('pie', `| name | v |\n| --- | --- |\n${rows}`, '')).toHaveLength(MAX_SWATCHES);
	});
});

describe('toHex', () => {
	it('keeps #rrggbb, lowercased', () => expect(toHex('#E4572E')).toBe('#e4572e'));
	it('expands #rgb', () => expect(toHex('#abc')).toBe('#aabbcc'));
	it('drops alpha from #rrggbbaa', () => expect(toHex('#e4572e80')).toBe('#e4572e'));
	it('converts rgb()', () => expect(toHex('rgb(228, 87, 46)')).toBe('#e4572e'));
	it('converts rgba()', () => expect(toHex('rgba(228, 87, 46, 0.5)')).toBe('#e4572e'));
	it('converts hsl()', () => expect(toHex('hsl(0, 100%, 50%)')).toBe('#ff0000'));
	it('converts hsl() with decimals', () => expect(toHex('hsl(240, 100%, 25.1%)')).toBe('#000080'));
	it('returns null for named colors', () => expect(toHex('teal')).toBeNull());
});

describe('displayedColors', () => {
	const palette = ['#111111', '#222222', '#333333'];

	it('uses the palette, cycling, when no colors are set', () => {
		expect(displayedColors(['a', 'b', 'c', 'd'], [], palette, 'bar')).toEqual(['#111111', '#222222', '#333333', '#111111']);
	});

	it('uses the set colors, cycling like ECharts', () => {
		expect(displayedColors(['a', 'b', 'c'], ['#aa0000', '#00aa00'], palette, 'bar')).toEqual(['#aa0000', '#00aa00', '#aa0000']);
	});

	it('uses the heatmap defaults instead of the palette', () => {
		expect(displayedColors(['Low', 'High'], [], palette, 'heatmap')).toEqual([...HEATMAP_DEFAULTS]);
	});

	it('falls back to a default palette when the theme palette is empty', () => {
		expect(displayedColors(['a'], [], [], 'bar')[0]).toMatch(/^#[0-9a-f]{6}$/);
	});
});

describe('withSwatchChange', () => {
	const palette = ['#111111', '#222222', '#333333'];

	it('writes the full list when one swatch changes', () => {
		expect(withSwatchChange(['a', 'b', 'c'], [], palette, 'bar', 1, '#ff0000')).toEqual(['#111111', '#ff0000', '#333333']);
	});

	it('extends an existing shorter list with what was displayed', () => {
		expect(withSwatchChange(['a', 'b', 'c'], ['#aa0000'], palette, 'bar', 2, '#ff0000')).toEqual(['#aa0000', '#aa0000', '#ff0000']);
	});

	it('keeps named colors that were not changed', () => {
		expect(withSwatchChange(['a', 'b'], ['teal', '#aa0000'], palette, 'bar', 1, '#ff0000')).toEqual(['teal', '#ff0000']);
	});
});
