import { create } from 'zustand';
import type { Problem } from '@/types';

function dedupe(problems: Problem[]): Problem[] {
  const seen = new Set<string>();
  const result: Problem[] = [];
  for (const problem of problems) {
    if (seen.has(problem.id)) continue;
    seen.add(problem.id);
    result.push(problem);
  }
  return result;
}

interface DiagnosticsState {
  staticProblems: Problem[];
  runtimeProblems: Problem[];
  markdownProblems: Problem[];
  setStaticProblems: (problems: Problem[]) => void;
  setRuntimeProblems: (problems: Problem[]) => void;
  addRuntimeProblem: (problem: Problem) => void;
  clearRuntimeProblems: () => void;
  setMarkdownProblems: (problems: Problem[]) => void;
  clearMarkdownProblems: () => void;
}

export const useDiagnosticsStore = create<DiagnosticsState>()((set) => ({
  staticProblems: [],
  runtimeProblems: [],
  markdownProblems: [],
  setStaticProblems: (problems) => set({ staticProblems: dedupe(problems) }),
  setRuntimeProblems: (problems) => set({ runtimeProblems: dedupe(problems) }),
  addRuntimeProblem: (problem) =>
    set((state) => ({ runtimeProblems: dedupe([...state.runtimeProblems, problem]) })),
  clearRuntimeProblems: () => set({ runtimeProblems: [] }),
  setMarkdownProblems: (problems) => set({ markdownProblems: dedupe(problems) }),
  clearMarkdownProblems: () => set({ markdownProblems: [] }),
}));

export function selectProblemCounts(state: {
  staticProblems: Problem[];
  runtimeProblems: Problem[];
  markdownProblems?: Problem[];
}): { errors: number; warnings: number; infos: number } {
  let errors = 0;
  let warnings = 0;
  let infos = 0;
  for (const problem of [
    ...state.staticProblems,
    ...state.runtimeProblems,
    ...(state.markdownProblems ?? []),
  ]) {
    if (problem.severity === 'error') errors += 1;
    else if (problem.severity === 'warning') warnings += 1;
    else infos += 1;
  }
  return { errors, warnings, infos };
}

export const selectErrorCount = (state: DiagnosticsState): number =>
  state.staticProblems.filter((problem) => problem.severity === 'error').length +
  state.runtimeProblems.filter((problem) => problem.severity === 'error').length +
  state.markdownProblems.filter((problem) => problem.severity === 'error').length;

export const selectWarningCount = (state: DiagnosticsState): number =>
  state.staticProblems.filter((problem) => problem.severity === 'warning').length +
  state.runtimeProblems.filter((problem) => problem.severity === 'warning').length +
  state.markdownProblems.filter((problem) => problem.severity === 'warning').length;
