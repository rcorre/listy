import { describe, expect, test } from 'bun:test';
import { parseHealth } from './health';

describe('parseHealth', () => {
  test('accepts a healthy server response', () => {
    expect(parseHealth({ status: 'ok' })).toBe('ok');
  });

  test('rejects unexpected responses', () => {
    for (const value of [null, undefined, 'ok', {}, { status: 'error' }]) {
      expect(() => parseHealth(value)).toThrow('Unexpected health response');
    }
  });
});
