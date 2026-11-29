import { App, Modal } from 'obsidian';
import { parseTable } from '../data/table-parser';
import { parse } from '../data/parser';
import { splitSource, parseYaml } from '../data/yaml-parser';
import { ChartRenderer } from '../render/renderer';
import { echarts } from '../render/echarts-init';
import { isDarkMode, readThemeVars } from '../theme/theme-vars';
import { buildEChartsTheme } from '../theme/theme-builder';
import { TableEditor } from './table-editor';
import { MIN_HEIGHT, MAX_HEIGHT } from '../model/chart';
import { colorItems, displayedColors, toHex, withSwatchChange } from './color-swatches';

export interface ModalState {
	mode?: 'simple' | 'advanced';
	type: 'bar' | 'line' | 'pie' | 'scatter' | 'area' | 'funnel' | 'heatmap' | 'sankey';
	title: string;
	xAxis: string;
	tableText: string;
	legend: boolean;
	colors: string[];
	height: number | null;
	yMin: string;
	yMax: string;
	yInterval: string;
	echartsYaml?: string;
}

export const DEFAULT_STATE: ModalState = {
	type: 'bar',
	title: '',
	xAxis: '',
	tableText: '| category | value |\n| --- | --- |\n| A | 10 |\n| B | 20 |',
	legend: true,
	colors: [],
	height: null,
	yMin: '',
	yMax: '',
	yInterval: '',
};

const SCATTER_TABLE = '| x | y |\n| --- | --- |\n| 1 | 5 |\n| 3 | 8 |\n| 5 | 2 |';
const AREA_TABLE    = '| month | series A | series B |\n| --- | --- | --- |\n| Jan | 120 | 220 |\n| Feb | 132 | 182 |\n| Mar | 101 | 191 |';
const FUNNEL_TABLE  = '| stage | value |\n| --- | --- |\n| Awareness | 1000 |\n| Interest | 600 |\n| Consideration | 300 |\n| Purchase | 100 |';
const HEATMAP_TABLE = '| x | y | value |\n| --- | --- | --- |\n| Mon | Morning | 10 |\n| Mon | Afternoon | 25 |\n| Tue | Morning | 15 |\n| Tue | Afternoon | 30 |';
const SANKEY_TABLE  = '| source | target | value |\n| --- | --- | --- |\n| A | X | 10 |\n| A | Y | 5 |\n| B | X | 8 |\n| B | Y | 12 |';

const TYPE_DEFAULTS: Partial<Record<ModalState['type'], string>> = {
	scatter: SCATTER_TABLE,
	area:    AREA_TABLE,
	funnel:  FUNNEL_TABLE,
	heatmap: HEATMAP_TABLE,
	sankey:  SANKEY_TABLE,
};

const DEFAULT_ADVANCED_YAML =
`echarts:
  xAxis:
    type: category
    data: [A, B, C]
  yAxis:
    type: value
  series:
    - type: bar
      data: [10, 20, 30]`;

const CHART_TYPES: ModalState['type'][] = ['bar', 'line', 'pie', 'scatter', 'area', 'funnel', 'heatmap', 'sankey'];
const THEME_LIGHT = 'fancy-charts-light';
const THEME_DARK  = 'fancy-charts-dark';
const DEBOUNCE_MS = 300;

export function serializeBlock(state: ModalState): string {
	const yaml: string[] = ['version: 3', `type: ${state.type}`];
	if (state.title.trim()) yaml.push(`title: ${state.title.trim()}`);
	if (state.xAxis.trim()) yaml.push(`xAxis: ${state.xAxis.trim()}`);
	if (state.height) yaml.push(`height: ${state.height}`);
	for (const key of ['yMin', 'yMax', 'yInterval'] as const) {
		const value = (state[key] ?? '').trim();
		if (value) yaml.push(`${key}: ${value}`);
	}
	if (!state.legend) yaml.push('legend: false');
	if (state.colors?.length) yaml.push(`colors: [${state.colors.map(c => JSON.stringify(c)).join(', ')}]`);

	const inner = ['---', ...yaml, '---', state.tableText.trim()].join('\n');
	return `\`\`\`fancy-charts\n${inner}\n\`\`\``;
}

const VALID_TYPES: ReadonlyArray<ModalState['type']> = ['bar', 'line', 'pie', 'scatter', 'area', 'funnel', 'heatmap', 'sankey'];

export function deserializeBlock(raw: string): ModalState {
	const split = splitSource(raw);
	if ('error' in split) return { ...DEFAULT_STATE };

	const config = parseYaml(split.yaml);
	if ('error' in config) return { ...DEFAULT_STATE };

	if ('echarts' in config) {
		return { ...DEFAULT_STATE, mode: 'advanced', echartsYaml: raw.trim() };
	}

	const rawType = config['type'];
	const type: ModalState['type'] = VALID_TYPES.includes(rawType as ModalState['type'])
		? (rawType as ModalState['type'])
		: DEFAULT_STATE.type;

	const title = typeof config['title'] === 'string' ? config['title'] : '';
	const xAxis = typeof config['xAxis'] === 'string' ? config['xAxis'] : '';
	const tableText = split.rest.trim() || DEFAULT_STATE.tableText;
	const legend = config['legend'] === false ? false : true;
	const rawColors: unknown = config['colors'];
	const colors = Array.isArray(rawColors)
		? rawColors.filter((c): c is string => typeof c === 'string')
		: [];

	const height = typeof config['height'] === 'number' ? config['height'] : null;
	const bound = (key: string): string => {
		const v: unknown = config[key];
		return typeof v === 'number' || typeof v === 'string' ? String(v) : '';
	};

	return { type, title, xAxis, tableText, legend, colors, height, yMin: bound('yMin'), yMax: bound('yMax'), yInterval: bound('yInterval') };
}

export class FancyChartsModal extends Modal {
	private state: ModalState;
	private isAdvancedMode: boolean;
	private isEditMode: boolean;
	private advancedYaml: string;
	private formEl: HTMLElement | null = null;
	private xAxisInput: HTMLInputElement | null = null;
	private previewChartEl: HTMLElement | null = null;
	private previewErrorEl: HTMLElement | null = null;
	private renderer: ChartRenderer | null = null;
	private tableEditor: TableEditor | null = null;
	private debounceTimer: number | null = null;
	private colorsEl: HTMLElement | null = null;
	private yAxisFieldEl: HTMLElement | null = null;
	private palette: string[] | null = null;

	constructor(app: App, private onConfirm: (block: string) => void, initialState?: ModalState) {
		super(app);
		this.state = initialState ? { ...initialState } : { ...DEFAULT_STATE };
		this.state.colors = [...(this.state.colors ?? [])];
		this.state.height = this.state.height ?? null;
		this.state.yMin = this.state.yMin ?? '';
		this.state.yMax = this.state.yMax ?? '';
		this.state.yInterval = this.state.yInterval ?? '';
		this.isAdvancedMode = initialState?.mode === 'advanced';
		this.advancedYaml = initialState?.echartsYaml ?? DEFAULT_ADVANCED_YAML;
		this.isEditMode = initialState !== undefined;
	}

	onOpen(): void {
		const { contentEl } = this;
		contentEl.empty();
		this.titleEl.textContent = this.isEditMode ? 'Edit chart' : 'Insert chart';
		contentEl.classList.add('fc-modal');

		const layout = contentEl.createDiv({ cls: 'fc-modal-layout' });
		this.formEl = layout.createDiv({ cls: 'fc-modal-form' });
		const previewEl = layout.createDiv({ cls: 'fc-modal-preview' });

		this.renderForm(this.formEl);
		this.renderPreviewArea(previewEl);
		this.renderButtons(contentEl);

		this.schedulePreviewUpdate();
	}

	private renderForm(container: HTMLElement): void {
		this.renderModeToggle(container);
		if (this.isAdvancedMode) {
			this.renderAdvancedFields(container);
		} else {
			this.renderSimpleFields(container);
		}
	}

	private renderModeToggle(container: HTMLElement): void {
		const wrap = container.createDiv({ cls: 'fc-modal-mode-toggle' });
		const simpleBtn = wrap.createEl('button', { cls: 'fc-modal-mode-btn', text: 'Simple' });
		const advBtn    = wrap.createEl('button', { cls: 'fc-modal-mode-btn', text: 'Advanced' });

		const refresh = () => {
			simpleBtn.classList.toggle('is-active', !this.isAdvancedMode);
			advBtn.classList.toggle('is-active', this.isAdvancedMode);
		};
		refresh();

		simpleBtn.addEventListener('click', () => this.switchMode(false));
		advBtn.addEventListener('click', () => this.switchMode(true));
	}

	private refreshForm(): void {
		this.tableEditor?.destroy();
		this.tableEditor = null;
		this.xAxisInput = null;
		this.colorsEl = null;
		this.yAxisFieldEl = null;
		if (this.formEl) {
			this.formEl.innerHTML = '';
			this.renderForm(this.formEl);
		}
	}

	private switchMode(toAdvanced: boolean): void {
		if (this.isAdvancedMode === toAdvanced) return;
		this.isAdvancedMode = toAdvanced;
		this.refreshForm();
		this.schedulePreviewUpdate();
	}

	private renderSimpleFields(container: HTMLElement): void {
		this.renderField(container, 'Chart type', el => {
			const select = el.createEl('select', { cls: 'fc-modal-input' });
			for (const t of CHART_TYPES) {
				const opt = select.createEl('option', { text: t });
				opt.value = t;
				if (t === this.state.type) opt.selected = true;
			}
			select.addEventListener('change', () => {
				const prev = this.state.type;
				this.state.type = select.value as ModalState['type'];
				this.refreshYAxisVisibility();

				const prevDefault = TYPE_DEFAULTS[prev] ?? DEFAULT_STATE.tableText;
				const nextDefault = TYPE_DEFAULTS[this.state.type] ?? DEFAULT_STATE.tableText;
				if (prevDefault !== nextDefault && this.state.tableText === prevDefault) {
					this.state.tableText = nextDefault;
					this.refreshForm();
				} else {
					this.renderColorSwatches();
				}

				this.schedulePreviewUpdate();
			});
		});

		this.renderField(container, 'Title', el => {
			const inp = el.createEl('input', { cls: 'fc-modal-input', type: 'text' });
			inp.placeholder = 'Optional chart title';
			inp.value = this.state.title;
			inp.addEventListener('input', () => {
				this.state.title = inp.value;
				this.schedulePreviewUpdate();
			});
		});

		this.renderField(container, 'X axis column', el => {
			this.xAxisInput = el.createEl('input', { cls: 'fc-modal-input', type: 'text' });
			this.xAxisInput.placeholder = 'Auto-detected from table';
			this.xAxisInput.value = this.state.xAxis;
			this.xAxisInput.addEventListener('input', () => {
				this.state.xAxis = this.xAxisInput!.value;
				this.renderColorSwatches();
				this.schedulePreviewUpdate();
			});
		});

		this.renderField(container, 'Height (px)', el => {
			const inp = el.createEl('input', { cls: ['fc-modal-input', 'fc-modal-height'], type: 'number' });
			inp.placeholder = 'Default';
			inp.min = String(MIN_HEIGHT);
			inp.max = String(MAX_HEIGHT);
			inp.step = '10';
			inp.value = this.state.height ? String(this.state.height) : '';
			inp.addEventListener('input', () => {
				const n = parseInt(inp.value, 10);
				this.state.height = isNaN(n) ? null : n;
				this.schedulePreviewUpdate();
			});
		});

		this.yAxisFieldEl = this.renderField(container, 'Y axis range', el => {
			const row = el.createDiv({ cls: 'fc-modal-yaxis-row' });
			const inputs: [keyof Pick<ModalState, 'yMin' | 'yMax' | 'yInterval'>, string, string][] = [
				['yMin', 'fc-modal-ymin', 'Min'],
				['yMax', 'fc-modal-ymax', 'Max'],
				['yInterval', 'fc-modal-yinterval', 'Interval'],
			];
			for (const [key, cls, placeholder] of inputs) {
				const inp = row.createEl('input', { cls: ['fc-modal-input', cls], type: 'text' });
				inp.placeholder = placeholder;
				inp.value = this.state[key];
				inp.addEventListener('input', () => {
					this.state[key] = inp.value;
					this.schedulePreviewUpdate();
				});
			}
		});
		this.yAxisFieldEl.classList.add('fc-modal-yaxis-field');
		this.refreshYAxisVisibility();

		this.renderField(container, 'Show legend', el => {
			const cb = el.createEl('input', { cls: 'fc-modal-input', type: 'checkbox' });
			cb.checked = this.state.legend;
			cb.addEventListener('change', () => {
				this.state.legend = cb.checked;
				this.schedulePreviewUpdate();
			});
		});

		this.renderField(container, 'Colors', el => {
			this.colorsEl = el.createDiv({ cls: 'fc-color-swatches' });
			this.renderColorSwatches();
		});

		this.renderField(container, 'Data table', el => {
			this.tableEditor = new TableEditor(el, this.state.tableText, (markdown) => {
				this.state.tableText = markdown;
				this.autoDetectXAxis(markdown);
				this.renderColorSwatches();
				this.schedulePreviewUpdate();
			});
		});
	}

	private refreshYAxisVisibility(): void {
		const hasValueAxis = ['bar', 'line', 'area', 'scatter'].includes(this.state.type);
		this.yAxisFieldEl?.classList.toggle('fc-modal-field-hidden', !hasValueAxis);
	}

	private themePalette(): string[] {
		if (!this.palette) {
			const color = buildEChartsTheme(readThemeVars())?.color;
			this.palette = Array.isArray(color) ? color.filter((c): c is string => typeof c === 'string') : [];
		}
		return this.palette;
	}

	private renderColorSwatches(): void {
		const el = this.colorsEl;
		if (!el) return;
		el.empty();

		const { type, tableText, xAxis } = this.state;
		const items = colorItems(type, tableText, xAxis);
		const shown = displayedColors(items, this.state.colors, this.themePalette(), type);

		items.forEach((item, i) => {
			const swatch = el.createEl('label', { cls: 'fc-color-swatch' });
			const input = swatch.createEl('input', { type: 'color' });
			input.value = toHex(shown[i]) ?? '#000000';
			input.title = shown[i];
			swatch.createSpan({ cls: 'fc-color-swatch-label', text: item });
			input.addEventListener('input', () => {
				this.state.colors = withSwatchChange(items, this.state.colors, this.themePalette(), type, i, input.value);
				input.title = input.value;
				reset.classList.remove('fc-color-reset-hidden');
				this.schedulePreviewUpdate();
			});
		});

		const reset = el.createEl('button', { cls: 'fc-color-reset', text: 'Reset' });
		reset.classList.toggle('fc-color-reset-hidden', this.state.colors.length === 0);
		reset.addEventListener('click', (e) => {
			e.preventDefault();
			this.state.colors = [];
			this.renderColorSwatches();
			this.schedulePreviewUpdate();
		});
	}

	private renderAdvancedFields(container: HTMLElement): void {
		this.renderField(container, 'ECharts option (YAML)', el => {
			const ta = el.createEl('textarea', { cls: 'fc-modal-advanced-textarea' });
			ta.value = this.advancedYaml;
			ta.rows = 14;
			ta.addEventListener('input', () => {
				this.advancedYaml = ta.value;
				this.schedulePreviewUpdate();
			});
			el.createEl('p', { cls: 'fc-modal-advanced-note', text: 'Standard YAML — mappings, sequences, and scalars. Anchors, aliases, and merge keys are not supported.' });
		});
	}

	private renderPreviewArea(container: HTMLElement): void {
		container.createEl('p', { cls: 'fc-modal-preview-label', text: 'Preview' });
		this.previewChartEl = container.createDiv({ cls: 'fc-modal-preview-chart' });
		this.previewErrorEl = container.createDiv({ cls: 'fc-modal-preview-error' });
		this.previewErrorEl.classList.add('fc-modal-preview-hidden');
	}

	private currentBlock(): string {
		if (this.isAdvancedMode) {
			return `\`\`\`fancy-charts\n${this.advancedYaml.trim()}\n\`\`\``;
		}
		return serializeBlock(this.state);
	}

	private renderButtons(container: HTMLElement): void {
		const row = container.createDiv({ cls: 'fc-modal-buttons' });

		const insertBtn = row.createEl('button', { cls: ['fc-modal-insert', 'mod-cta'], text: this.isEditMode ? 'Update' : 'Insert' });
		insertBtn.addEventListener('click', () => {
			this.onConfirm(this.currentBlock());
			this.close();
		});

		const cancelBtn = row.createEl('button', { cls: 'fc-modal-cancel', text: 'Cancel' });
		cancelBtn.addEventListener('click', () => this.close());
	}

	private schedulePreviewUpdate(): void {
		if (this.debounceTimer !== null) window.clearTimeout(this.debounceTimer);
		this.debounceTimer = window.setTimeout(() => {
			this.debounceTimer = null;
			this.updatePreview();
		}, DEBOUNCE_MS);
	}

	private updatePreview(): void {
		if (!this.previewChartEl || !this.previewErrorEl) return;

		const source = this.currentBlock()
			.replace(/^```fancy-charts\n/, '')
			.replace(/\n```$/, '');
		const result = parse(source);

		if (!result.ok) {
			this.showPreviewError(result.error);
			return;
		}

		this.hidePreviewError();
		if (!this.renderer) {
			const themeName = isDarkMode() ? THEME_DARK : THEME_LIGHT;
			echarts.registerTheme(themeName, buildEChartsTheme(readThemeVars()));
			this.renderer = new ChartRenderer(this.previewChartEl, themeName);
		}
		this.renderer.render(result.option);
	}

	private showPreviewError(message: string): void {
		if (!this.previewErrorEl || !this.previewChartEl) return;
		this.previewChartEl.classList.add('fc-modal-preview-hidden');
		this.previewErrorEl.classList.remove('fc-modal-preview-hidden');
		this.previewErrorEl.textContent = message;
	}

	private hidePreviewError(): void {
		if (!this.previewErrorEl || !this.previewChartEl) return;
		this.previewErrorEl.classList.add('fc-modal-preview-hidden');
		this.previewChartEl.classList.remove('fc-modal-preview-hidden');
	}

	private autoDetectXAxis(tableText: string): void {
		if (this.state.xAxis.trim()) return;
		const result = parseTable(tableText);
		if (!result) return;
		const first = result.headers[0];
		if (first && this.xAxisInput) {
			this.xAxisInput.value = first;
			this.state.xAxis = first;
		}
	}

	private renderField(container: HTMLElement, label: string, render: (el: HTMLElement) => void): HTMLElement {
		const wrap = container.createDiv({ cls: 'fc-modal-field' });
		wrap.createEl('label', { cls: 'fc-modal-label', text: label });
		render(wrap);
		return wrap;
	}

	onClose(): void {
		if (this.debounceTimer !== null) {
			window.clearTimeout(this.debounceTimer);
			this.debounceTimer = null;
		}
		this.renderer?.dispose();
		this.renderer = null;
		this.tableEditor?.destroy();
		this.tableEditor = null;
		this.contentEl.empty();
		this.xAxisInput = null;
		this.colorsEl = null;
		this.yAxisFieldEl = null;
		this.formEl = null;
		this.previewChartEl = null;
		this.previewErrorEl = null;
	}
}
