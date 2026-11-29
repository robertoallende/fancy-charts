import { parse } from '../../src/data/parser';

const VALID_BAR = `type: bar
title: Sales
xAxis: quarter
---
| quarter | sales | profit |
| --- | --- | --- |
| Q1 | 120 | 30 |
| Q2 | 200 | 50 |`;

const VALID_PIE = `type: pie
xAxis: product
---
| product | share |
| --- | --- |
| A | 40 |
| B | 60 |`;

const VALID_ADVANCED = `echarts:
  xAxis:
    type: category
    data: [Q1, Q2, Q3]
  yAxis:
    type: value
  series:
    - type: bar
      data: [120, 200, 150]`;

describe('parse — simple mode happy path', () => {
	it('parses a bar chart block', () => {
		const result = parse(VALID_BAR);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.mode).toBe('simple');
		expect(result.option['series']).toBeDefined();
	});

	it('parses a line chart block', () => {
		const result = parse(VALID_BAR.replace('type: bar', 'type: line'));
		expect(result.ok).toBe(true);
	});

	it('parses a pie chart block', () => {
		const result = parse(VALID_PIE);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.mode).toBe('simple');
	});

	it('parses a scatter chart block', () => {
		const source = `type: scatter
xAxis: x
---
| x | y |
| --- | --- |
| 1 | 2 |`;
		const result = parse(source);
		expect(result.ok).toBe(true);
	});
});

describe('parse — simple mode validation errors', () => {
	it('returns error when type field is missing', () => {
		const source = `title: No Type
---
| a | b |
| --- | --- |
| 1 | 2 |`;
		const result = parse(source);
		expect(result.ok).toBe(false);
		if (result.ok) return;
		expect(result.error.toLowerCase()).toContain('type');
	});

	it('returns error with helpful message for unknown type', () => {
		const source = `type: donut
---
| a | b |
| --- | --- |
| 1 | 2 |`;
		const result = parse(source);
		expect(result.ok).toBe(false);
		if (result.ok) return;
		expect(result.error).toContain('donut');
		expect(result.error).toContain('bar');
	});

	it('returns error when xAxis column is not in table', () => {
		const source = `type: bar
xAxis: missing
---
| quarter | sales |
| --- | --- |
| Q1 | 120 |`;
		const result = parse(source);
		expect(result.ok).toBe(false);
		if (result.ok) return;
		expect(result.error).toContain('missing');
		expect(result.error).toContain('quarter');
	});

	it('returns error when a yAxis column is not in table', () => {
		const source = `type: bar
xAxis: quarter
yAxis:
  - ghost
---
| quarter | sales |
| --- | --- |
| Q1 | 120 |`;
		const result = parse(source);
		expect(result.ok).toBe(false);
		if (result.ok) return;
		expect(result.error).toContain('ghost');
	});

	it('returns error when no --- delimiter and no echarts key', () => {
		const result = parse('type: bar\ntitle: Missing delimiter');
		expect(result.ok).toBe(false);
	});

	it('returns error when table is missing or invalid', () => {
		const source = `type: bar
---
not a table`;
		const result = parse(source);
		expect(result.ok).toBe(false);
		if (result.ok) return;
		expect(result.error.toLowerCase()).toContain('table');
	});
});

describe('parse — advanced mode', () => {
	it('parses a valid echarts block', () => {
		const result = parse(VALID_ADVANCED);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.mode).toBe('advanced');
		expect(result.option['xAxis']).toBeDefined();
	});

	it('returns error when echarts key is not an object', () => {
		const result = parse('echarts: "just a string"');
		expect(result.ok).toBe(false);
	});
});

describe('parse — colors', () => {
	const block = (colorsLine: string) => `version: 3
type: bar
${colorsLine}
---
| quarter | sales | profit |
| --- | --- | --- |
| Q1 | 120 | 30 |`;

	it('accepts a list of hex, rgb, hsl and named colors', () => {
		const result = parse(block('colors: ["#e4572e", "#abc", "rgb(10, 20, 30)", "hsla(200, 50%, 40%, 0.5)", teal]'));
		expect(result.ok).toBe(true);
		if (result.ok) {
			expect(result.option.color).toEqual(['#e4572e', '#abc', 'rgb(10, 20, 30)', 'hsla(200, 50%, 40%, 0.5)', 'teal']);
		}
	});

	it('accepts a block-style list of quoted hex colors', () => {
		const result = parse(block('colors:\n  - "#e4572e"\n  - "#29335c"'));
		expect(result.ok).toBe(true);
		if (result.ok) expect(result.option.color).toEqual(['#e4572e', '#29335c']);
	});

	it('rejects a non-list value', () => {
		const result = parse(block('colors: red'));
		expect(result.ok).toBe(false);
		if (!result.ok) expect(result.error).toBe("Field 'colors' must be a list of colors.");
	});

	it('explains the quoting rule when an unquoted hex was read as a comment', () => {
		const result = parse(block('colors:\n  - red\n  - #29335c'));
		expect(result.ok).toBe(false);
		if (!result.ok) expect(result.error).toBe('Color 2 is empty. Hex colors must be quoted, e.g. "#e4572e".');
	});

	it('rejects an invalid color string', () => {
		const result = parse(block('colors: ["#e4572e", "not a color"]'));
		expect(result.ok).toBe(false);
		if (!result.ok) {
			expect(result.error).toBe(`Invalid color 'not a color'. Use a hex code like "#e4572e", rgb(), hsl(), or a CSS color name.`);
		}
	});

	it('rejects a malformed hex code', () => {
		const result = parse(block('colors: ["#12345"]'));
		expect(result.ok).toBe(false);
	});

	it('ignores an empty list', () => {
		const result = parse(block('colors: []'));
		expect(result.ok).toBe(true);
		if (result.ok) expect(result.option.color).toBeUndefined();
	});

	it('does not set a palette when colors is omitted', () => {
		const result = parse(VALID_BAR);
		expect(result.ok).toBe(true);
		if (result.ok) expect(result.option.color).toBeUndefined();
	});

	it('accepts version 3 and rejects version 4', () => {
		expect(parse(block('colors: [red]')).ok).toBe(true);
		const future = parse(block('colors: [red]').replace('version: 3', 'version: 4'));
		expect(future.ok).toBe(false);
		if (!future.ok) expect(future.error).toContain('version 4');
	});
});

describe('parse — height', () => {
	const simple = (line: string) => `version: 3
type: bar
${line}
---
| quarter | sales |
| --- | --- |
| Q1 | 120 |`;

	it('returns the block height', () => {
		const result = parse(simple('height: 600'));
		expect(result.ok && result.height).toBe(600);
	});

	it('leaves height undefined when omitted', () => {
		const result = parse(VALID_BAR);
		expect(result.ok).toBe(true);
		if (result.ok) expect(result.height).toBeUndefined();
	});

	it('clamps heights below 100 and above 2000', () => {
		const low = parse(simple('height: 20'));
		const high = parse(simple('height: 9000'));
		expect(low.ok && low.height).toBe(100);
		expect(high.ok && high.height).toBe(2000);
	});

	it('rejects a non-number height', () => {
		const result = parse(simple('height: tall'));
		expect(result.ok).toBe(false);
		if (!result.ok) expect(result.error).toBe("Field 'height' must be a number of pixels.");
	});

	it('reads height in advanced mode without passing it to ECharts', () => {
		const result = parse(`height: 450\n${VALID_ADVANCED}`);
		expect(result.ok).toBe(true);
		if (result.ok) {
			expect(result.mode).toBe('advanced');
			expect(result.height).toBe(450);
			expect(result.option.height).toBeUndefined();
		}
	});

	it('rejects a non-number height in advanced mode', () => {
		const result = parse(`height: big\n${VALID_ADVANCED}`);
		expect(result.ok).toBe(false);
	});
});

describe('parse — y-axis bounds', () => {
	const block = (lines: string) => `version: 3
type: line
${lines}
---
| day | value |
| --- | --- |
| 1 | 105 |
| 2 | 138 |`;
	const yAxisOf = (src: string) => {
		const r = parse(src);
		if (!r.ok) throw new Error(r.error);
		return r.option.yAxis as Record<string, unknown>;
	};
	const errorOf = (src: string) => {
		const r = parse(src);
		return r.ok ? null : r.error;
	};

	it('maps yMin, yMax and yInterval to the value axis', () => {
		expect(yAxisOf(block('yMin: 90\nyMax: 145\nyInterval: 5'))).toEqual({ type: 'value', min: 90, max: 145, interval: 5 });
	});

	it('accepts dataMin and dataMax', () => {
		expect(yAxisOf(block('yMin: dataMin\nyMax: dataMax'))).toMatchObject({ min: 'dataMin', max: 'dataMax' });
	});

	it('accepts decimals and negatives', () => {
		expect(yAxisOf(block('yMin: -2.5\nyMax: 0.5\nyInterval: 0.25'))).toMatchObject({ min: -2.5, max: 0.5, interval: 0.25 });
	});

	it('rejects a non-number yMin', () => {
		expect(errorOf(block('yMin: low'))).toBe("Field 'yMin' must be a number or dataMin.");
	});

	it('rejects dataMax as yMin', () => {
		expect(errorOf(block('yMin: dataMax'))).toBe("Field 'yMin' must be a number or dataMin.");
	});

	it('rejects a non-number yMax', () => {
		expect(errorOf(block('yMax: high'))).toBe("Field 'yMax' must be a number or dataMax.");
	});

	it('rejects a zero or negative yInterval', () => {
		expect(errorOf(block('yInterval: 0'))).toBe("Field 'yInterval' must be a number greater than 0.");
		expect(errorOf(block('yInterval: -5'))).toBe("Field 'yInterval' must be a number greater than 0.");
	});

	it('rejects yMin greater than or equal to yMax', () => {
		expect(errorOf(block('yMin: 150\nyMax: 145'))).toBe("'yMin' (150) must be less than 'yMax' (145).");
		expect(errorOf(block('yMin: 145\nyMax: 145'))).toBe("'yMin' (145) must be less than 'yMax' (145).");
	});

	it('does not compare bounds when one is dataMin or dataMax', () => {
		expect(errorOf(block('yMin: dataMin\nyMax: 10'))).toBeNull();
	});
});
