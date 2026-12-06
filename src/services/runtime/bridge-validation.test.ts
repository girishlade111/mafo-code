import { describe, expect, it } from 'vitest';
import { MAX_MESSAGE_BYTES, parseRuntimeMessage } from './bridge-validation';

const base = { __codeCompiler: 1, instanceId: 'instance-1', revision: 2 };

describe('parseRuntimeMessage', () => {
  it('accepts a well-formed console message', () => {
    const parsed = parseRuntimeMessage({
      ...base,
      type: 'console',
      payload: { level: 'warn', args: [{ text: 'careful' }], timestamp: 10 },
    });
    expect(parsed?.type).toBe('console');
  });

  it('rejects messages without the protocol marker', () => {
    expect(
      parseRuntimeMessage({
        instanceId: 'instance-1',
        revision: 2,
        type: 'console',
        payload: { level: 'log', args: [], timestamp: 1 },
      }),
    ).toBeNull();
  });

  it('rejects unknown levels and malformed revisions', () => {
    const level = parseRuntimeMessage({
      ...base,
      type: 'console',
      payload: { level: 'trace', args: [], timestamp: 1 },
    });
    const revision = parseRuntimeMessage({
      ...base,
      revision: -1,
      type: 'console',
      payload: { level: 'log', args: [], timestamp: 1 },
    });
    expect(level).toBeNull();
    expect(revision).toBeNull();
  });

  it('rejects payloads larger than the message budget', () => {
    const huge = 'x'.repeat(MAX_MESSAGE_BYTES);
    expect(
      parseRuntimeMessage({
        ...base,
        type: 'console',
        payload: { level: 'log', args: [{ text: huge }], timestamp: 1 },
      }),
    ).toBeNull();
  });

  it('validates runtime error payloads', () => {
    const parsed = parseRuntimeMessage({
      ...base,
      type: 'runtime-error',
      payload: {
        message: 'boom',
        filename: 'script.js',
        lineno: 1,
        colno: 2,
        stack: 'Error: boom',
      },
    });
    expect(parsed?.type).toBe('runtime-error');
  });

  it('rejects non-object input', () => {
    expect(parseRuntimeMessage(null)).toBeNull();
    expect(parseRuntimeMessage('hello')).toBeNull();
    expect(parseRuntimeMessage([])).toBeNull();
  });
});
