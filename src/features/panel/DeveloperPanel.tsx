import { ChevronDown, CircleAlert, MessageSquare, TerminalSquare } from 'lucide-react';
import type { PanelTab } from '@/types';
import {
  selectErrorCount,
  selectWarningCount,
  useDiagnosticsStore,
} from '@/stores/diagnostics-store';
import { useRuntimeStore } from '@/stores/runtime-store';
import { useSettingsStore } from '@/stores/settings-store';
import { ConsolePanel } from './ConsolePanel';
import { ProblemsPanel } from './ProblemsPanel';
import { TerminalPanel } from './TerminalPanel';

const TABS: Array<{ id: PanelTab; label: string; icon: typeof MessageSquare }> = [
  { id: 'console', label: 'Console', icon: MessageSquare },
  { id: 'problems', label: 'Problems', icon: CircleAlert },
  { id: 'terminal', label: 'Terminal', icon: TerminalSquare },
];

export function DeveloperPanel() {
  const panelTab = useSettingsStore((state) => state.panelTab);
  const update = useSettingsStore((state) => state.update);
  const logCount = useRuntimeStore((state) => state.logs.length);
  const errorCount = useDiagnosticsStore(selectErrorCount);
  const warningCount = useDiagnosticsStore(selectWarningCount);

  const problemCount = errorCount + warningCount;

  return (
    <section
      className="developer-panel"
      style={{ height: '100%' }}
      aria-label="Developer tools"
    >
      <div className="developer-panel__header" role="tablist" aria-label="Developer panel">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const selected = panelTab === tab.id;
          const count = tab.id === 'console' ? logCount : tab.id === 'problems' ? problemCount : 0;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`panel-${tab.id}`}
              id={`panel-tab-${tab.id}`}
              className="panel-tab"
              onClick={() => update({ panelTab: tab.id, panelOpen: true })}
            >
              <Icon size={11} strokeWidth={2} aria-hidden="true" />
              {tab.label}
              {count > 0 ? <span className="panel-tab__count">{count > 99 ? '99+' : count}</span> : null}
            </button>
          );
        })}
        <span style={{ flex: 1 }} />
        <div className="developer-panel__actions">
          <button
            type="button"
            className="ui-button ui-button--icon ui-button--small"
            aria-label="Close developer panel"
            data-tooltip="Close panel (Ctrl+`)"
            onClick={() => update({ panelOpen: false })}
          >
            <ChevronDown size={13} strokeWidth={1.8} />
          </button>
        </div>
      </div>
      <div
        className="developer-panel__body"
        role="tabpanel"
        id={`panel-${panelTab}`}
        aria-labelledby={`panel-tab-${panelTab}`}
      >
        {panelTab === 'console' ? <ConsolePanel /> : null}
        {panelTab === 'problems' ? <ProblemsPanel /> : null}
        {panelTab === 'terminal' ? <TerminalPanel /> : null}
      </div>
    </section>
  );
}
