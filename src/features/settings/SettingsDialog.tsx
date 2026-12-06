import { PREVIEW_DEBOUNCE_LIMITS, PREVIEW_PRESETS } from '@/constants/presets';
import { EDITOR_FONT_OPTIONS } from '@/features/settings/preferences';
import { useSettingsStore } from '@/stores/settings-store';
import type { ThemeName } from '@/types';
import { Dialog } from '@/components/Dialog';

interface SettingsDialogProps {
  open: boolean;
  onClose: () => void;
}

function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="field">
      <span className="field__label">
        {label}
        {hint ? <span className="field__hint">{hint}</span> : null}
      </span>
      <div className="field__control">
        <button
          type="button"
          role="switch"
          aria-checked={checked}
          aria-label={label}
          className="switch"
          onClick={() => onChange(!checked)}
        />
      </div>
    </div>
  );
}

export function SettingsDialog({ open, onClose }: SettingsDialogProps) {
  const settings = useSettingsStore();
  const update = settings.update;
  const resetPreferences = settings.resetPreferences;

  return (
    <Dialog
      open={open}
      title="Settings"
      description="Preferences are stored in this browser and apply immediately."
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            className="ui-button ui-button--bordered ui-button--danger"
            onClick={() => {
              resetPreferences();
            }}
          >
            Restore defaults
          </button>
          <button type="button" className="ui-button ui-button--primary" onClick={onClose}>
            Done
          </button>
        </>
      }
    >
      <section className="dialog-section">
        <h3 className="dialog-section__title">Appearance</h3>
        <div className="field">
          <label className="field__label" htmlFor="settings-theme">
            Theme
          </label>
          <div className="field__control">
            <select
              id="settings-theme"
              className="ui-select"
              value={settings.theme}
              onChange={(event) => update({ theme: event.target.value as ThemeName })}
            >
              <option value="dark">Dark</option>
              <option value="light">Light</option>
            </select>
          </div>
        </div>
      </section>

      <section className="dialog-section">
        <h3 className="dialog-section__title">Editor</h3>
        <div className="field">
          <label className="field__label" htmlFor="settings-font-family">
            Font family
          </label>
          <div className="field__control">
            <select
              id="settings-font-family"
              className="ui-select"
              value={settings.fontFamily}
              onChange={(event) =>
                update({ fontFamily: event.target.value as typeof settings.fontFamily })
              }
            >
              {EDITOR_FONT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="field">
          <label className="field__label" htmlFor="settings-font-size">
            Font size
          </label>
          <div className="field__control">
            <input
              id="settings-font-size"
              className="ui-input ui-input--number"
              type="number"
              min={10}
              max={24}
              value={settings.fontSize}
              onChange={(event) => update({ fontSize: Number(event.target.value) })}
            />
          </div>
        </div>
        <div className="field">
          <label className="field__label" htmlFor="settings-tab-size">
            Tab size
          </label>
          <div className="field__control">
            <select
              id="settings-tab-size"
              className="ui-select"
              value={settings.tabSize}
              onChange={(event) => update({ tabSize: Number(event.target.value) })}
            >
              <option value={2}>2 spaces</option>
              <option value={4}>4 spaces</option>
              <option value={8}>8 spaces</option>
            </select>
          </div>
        </div>
        <Toggle
          label="Word wrap"
          checked={settings.wordWrap}
          onChange={(wordWrap) => update({ wordWrap })}
        />
        <Toggle
          label="Line numbers"
          checked={settings.lineNumbers}
          onChange={(lineNumbers) => update({ lineNumbers })}
        />
        <Toggle
          label="Minimap"
          hint="Desktop editor only."
          checked={settings.minimap}
          onChange={(minimap) => update({ minimap })}
        />
        <Toggle
          label="Auto-close brackets"
          checked={settings.autoCloseBrackets}
          onChange={(autoCloseBrackets) => update({ autoCloseBrackets })}
        />
        <Toggle
          label="Auto-indent"
          checked={settings.autoIndent}
          onChange={(autoIndent) => update({ autoIndent })}
        />
      </section>

      <section className="dialog-section">
        <h3 className="dialog-section__title">Preview</h3>
        <Toggle
          label="Auto-update preview"
          hint="CSS updates in place; HTML and JavaScript reload the frame."
          checked={settings.autoPreview}
          onChange={(autoPreview) => update({ autoPreview })}
        />
        <div className="field">
          <label className="field__label" htmlFor="settings-preview-debounce">
            Update delay
          </label>
          <div className="field__control">
            <input
              id="settings-preview-debounce"
              className="ui-input ui-input--number"
              type="number"
              min={PREVIEW_DEBOUNCE_LIMITS.min}
              max={PREVIEW_DEBOUNCE_LIMITS.max}
              step={PREVIEW_DEBOUNCE_LIMITS.step}
              value={settings.previewDebounce}
              onChange={(event) => update({ previewDebounce: Number(event.target.value) })}
            />
            <span className="field__hint">ms</span>
          </div>
        </div>
        <div className="field">
          <label className="field__label" htmlFor="settings-preview-preset">
            Default viewport
          </label>
          <div className="field__control">
            <select
              id="settings-preview-preset"
              className="ui-select"
              value={settings.previewPresetId}
              onChange={(event) => {
                const preset = PREVIEW_PRESETS.find((item) => item.id === event.target.value);
                if (!preset) {
                  update({ previewPresetId: 'custom' });
                  return;
                }
                update({
                  previewPresetId: preset.id,
                  previewWidth: preset.width,
                  previewHeight: preset.height,
                });
              }}
            >
              {PREVIEW_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.label}
                </option>
              ))}
              <option value="custom">Custom</option>
            </select>
          </div>
        </div>
        <Toggle
          label="Fit preview to panel"
          checked={settings.fitPreview}
          onChange={(fitPreview) => update({ fitPreview })}
        />
      </section>

      <section className="dialog-section">
        <h3 className="dialog-section__title">Console</h3>
        <Toggle
          label="Auto-scroll new messages"
          checked={settings.consoleAutoScroll}
          onChange={(consoleAutoScroll) => update({ consoleAutoScroll })}
        />
        <Toggle
          label="Preserve logs on reload"
          checked={settings.consolePreserveLogs}
          onChange={(consolePreserveLogs) => update({ consolePreserveLogs })}
        />
      </section>

      <section className="dialog-section">
        <h3 className="dialog-section__title">Layout</h3>
        <div className="field">
          <span className="field__label">Reset split and panel size</span>
          <div className="field__control">
            <button
              type="button"
              className="ui-button ui-button--bordered ui-button--small"
              onClick={() => settings.resetLayout()}
            >
              Reset layout
            </button>
          </div>
        </div>
      </section>
    </Dialog>
  );
}
