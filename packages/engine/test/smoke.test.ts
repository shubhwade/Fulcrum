import { describe, expect, it } from 'vitest';
import { ENGINE_VERSION } from '../src';

describe('engine', () => {
  it('loads', () => {
    expect(ENGINE_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });
});
