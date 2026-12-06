import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import type { Problem, ProblemSeverity } from '@/types';
import { useDiagnosticsStore } from '@/stores/diagnostics-store';
import { useEditorStore } from '@/stores/editor-store';
import { useSettingsStore } from '@/stores/settings-store';
import { SOURCE_FILE_MAP } from '@/constants/files';

type ProblemFilter = 'all' | 'error' | 'warning';

const SEVERITY_ICONS = {
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
} as const;

function severityRank(severity: ProblemSeverity): number {
  return severity === 'error' ? 0 : severity === 'warning' ? 1 : 2;
}

function ProblemRow({ problem }: { problem: Problem }) {
  const requestNavigation = useEditorStore((state) => state.requestNavigation);
  const update = useSettingsStore((state) => state.update);
  const Icon = SEVERITY_ICONS[problem.severity];
  const location =
    problem.file && problem.line
      ? `${SOURCE_FILE_MAP[problem.file].name}:${problem.line}${problem.column ? `:${problem.column}` : ''}`
      : 'Preview';

  const open = () => {
    if (!problem.file) return;
    update({ activeFile: problem.file, mobileView: 'editor' });
    requestNavigation(problem.file, problem.line ?? 1, problem.column ?? 1);
  };

  return (
    <button
      type="button"
      className="problem-row"
      data-severity={problem.severity}
      onClick={open}
      disabled={!problem.file}
      title={problem.file ? `Open ${location}` : 'This problem is reported by the preview runtime.'}
    >
      <span className="problem-row__icon">
        <Icon size={12} strokeWidth={1.9} aria-hidden="true" />
      </span>
      <span className="problem-row__message">
        {problem.message}
        <span className="problem-row__meta">
          {location}
          {problem.approximateLocation ? ' · approximate' : ''}
          {' · '}
          {problem.sourceLabel}
        </span>
        {problem.detail ? <span className="problem-row__detail">{problem.detail}</span> : null}
      </span>
      <span className="problem-row__source">{problem.origin}</span>
    </button>
  );
}

export function ProblemsPanel() {
  const staticProblems = useDiagnosticsStore((state) => state.staticProblems);
  const runtimeProblems = useDiagnosticsStore((state) => state.runtimeProblems);
  const [filter, setFilter] = useState<ProblemFilter>('all');

  const all = useMemo(
    () =>
      [...staticProblems, ...runtimeProblems].sort(
        (a, b) => severityRank(a.severity) - severityRank(b.severity),
      ),
    [staticProblems, runtimeProblems],
  );

  const errors = all.filter((problem) => problem.severity === 'error').length;
  const warnings = all.filter((problem) => problem.severity === 'warning').length;
  const visible = all.filter((problem) => filter === 'all' || problem.severity === filter);

  return (
    <>
      <div className="panel-toolbar">
        <div role="group" aria-label="Problem severity filter" style={{ display: 'flex', gap: 2 }}>
          <button
            type="button"
            className={`filter-chip${filter === 'all' ? ' is-active' : ''}`}
            aria-pressed={filter === 'all'}
            onClick={() => setFilter('all')}
          >
            All {all.length > 0 ? `(${all.length})` : ''}
          </button>
          <button
            type="button"
            className={`filter-chip${filter === 'error' ? ' is-active' : ''}`}
            aria-pressed={filter === 'error'}
            onClick={() => setFilter('error')}
          >
            Errors {errors > 0 ? `(${errors})` : ''}
          </button>
          <button
            type="button"
            className={`filter-chip${filter === 'warning' ? ' is-active' : ''}`}
            aria-pressed={filter === 'warning'}
            onClick={() => setFilter('warning')}
          >
            Warnings {warnings > 0 ? `(${warnings})` : ''}
          </button>
        </div>
        <span className="panel-toolbar__spacer" />
        <span style={{ color: 'var(--text-muted)', fontSize: 10 }}>
          Language checks run in the desktop editor.
        </span>
      </div>

      {visible.length === 0 ? (
        <div className="panel-empty">
          <CheckCircle2 size={17} strokeWidth={1.5} aria-hidden="true" />
          <span className="panel-empty__title">No problems</span>
          <span>
            {all.length > 0
              ? 'No problems match this filter.'
              : 'HTML, CSS, and JavaScript analysis will appear here.'}
          </span>
        </div>
      ) : (
        <div className="problems-list">
          {visible.map((problem) => (
            <ProblemRow key={problem.id} problem={problem} />
          ))}
        </div>
      )}
    </>
  );
}
