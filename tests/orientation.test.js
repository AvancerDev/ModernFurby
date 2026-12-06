import { describe, expect, it } from 'vitest';
import { resolveUpsideDown } from '../src/ui/orientation.js';
import { getState, migrateState, resetSave } from '../src/state/store.js';

describe('Phone/Tablet 180° upside-down policy', () => {
  it('auto mode flips ONLY phones & tablets (coarse pointer), never desktop/laptop', () => {
    expect(resolveUpsideDown('auto', true)).toBe(true);
    expect(resolveUpsideDown('auto', false)).toBe(false);
    expect(resolveUpsideDown(undefined, true)).toBe(true);
    expect(resolveUpsideDown(undefined, false)).toBe(false);
  });

  it('honours explicit on/off overrides from the ⟲180° button or Settings', () => {
    expect(resolveUpsideDown('off', true)).toBe(false);
    expect(resolveUpsideDown('on', true)).toBe(true);
    expect(resolveUpsideDown('on', false)).toBe(true);
    expect(resolveUpsideDown('off', false)).toBe(false);
  });

  it('defaults saves to auto and normalizes invalid persisted values back to auto', () => {
    resetSave();
    expect(getState().settings.upsideDown).toBe('auto');
    const migrated = migrateState({ version: 2, settings: { upsideDown: 'bogus' } });
    expect(migrated.settings.upsideDown).toBe('auto');
    const v1 = migrateState({ version: 1 });
    expect(v1.settings.upsideDown).toBe('auto');
  });
});
