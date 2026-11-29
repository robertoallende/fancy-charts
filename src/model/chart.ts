export const SUPPORTED_VERSION = 3;

export const MIN_HEIGHT = 100;
export const MAX_HEIGHT = 2000;
export const DEFAULT_HEIGHT = 300;

export function clampHeight(value: number): number {
	if (isNaN(value)) return DEFAULT_HEIGHT;
	return Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, value));
}

export type ChartMode = 'simple' | 'advanced';

export interface TableData {
	headers: string[];
	rows: string[][];
}

export interface SimpleConfig {
	version: number;
	type: 'bar' | 'line' | 'pie' | 'scatter' | 'area' | 'funnel' | 'heatmap' | 'sankey';
	title?: string;
	xAxis?: string;
	yAxis?: string[];
	legend?: boolean;
	colors?: string[];
	yMin?: number | 'dataMin';
	yMax?: number | 'dataMax';
	yInterval?: number;
}

export type AdvancedConfig = Record<string, unknown>;

export type ParseResult =
	| { ok: true; mode: ChartMode; option: Record<string, unknown>; height?: number }
	| { ok: false; error: string };
