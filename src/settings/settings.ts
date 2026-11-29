import { App, PluginSettingTab, Setting } from 'obsidian';
import type FancyChartsPlugin from '../../main';
import { clampHeight, DEFAULT_HEIGHT } from '../model/chart';

export { clampHeight };

export interface FancyChartsSettings {
	defaultHeight: number;
}

export const DEFAULT_SETTINGS: FancyChartsSettings = {
	defaultHeight: DEFAULT_HEIGHT,
};

export class FancyChartsSettingTab extends PluginSettingTab {
	constructor(app: App, private plugin: FancyChartsPlugin) {
		super(app, plugin);
	}

	getSettingDefinitions() {
		return [
			{
				name: 'Default chart height',
				desc: 'Height in pixels for chart blocks (100–2000).',
				render: (setting: Setting) => {
					setting.addText(text =>
						text
							.setValue(String(this.plugin.settings.defaultHeight))
							.onChange(async (value) => {
								this.plugin.settings.defaultHeight = clampHeight(parseInt(value, 10));
								await this.plugin.saveSettings();
							})
					);
				},
			},
		];
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		new Setting(containerEl)
			.setName('Default chart height')
			.setDesc('Height in pixels for chart blocks (100–2000).')
			.addText(text =>
				text
					.setValue(String(this.plugin.settings.defaultHeight))
					.onChange(async (value) => {
						this.plugin.settings.defaultHeight = clampHeight(parseInt(value, 10));
						await this.plugin.saveSettings();
					})
			);
	}
}
