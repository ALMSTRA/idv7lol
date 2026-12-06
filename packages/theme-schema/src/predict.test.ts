import { describe, expect, it } from 'vitest';
import { BindingSchema, PredictSchema } from './bindings.js';
import { parseTheme } from './parse.js';
import { createComponent, createEmptyTheme } from './factory.js';

describe('binding.predict (predictive needle)', () => {
  it('is absent (off) unless given, so existing themes are unchanged', () => {
    const b = BindingSchema.parse({ signal: 'engine.rpm' });
    expect(b.predict).toBeUndefined();
  });

  it('fills its defaults when present', () => {
    const b = BindingSchema.parse({ signal: 'engine.rpm', predict: {} });
    expect(b.predict).toEqual({ enabled: true, maxLeadMs: 400 });
    expect(PredictSchema.parse({ enabled: false, maxRate: 5000 })).toEqual({
      enabled: false,
      maxLeadMs: 400,
      maxRate: 5000,
    });
  });

  it('rejects leads out of range and keeps schemaVersion 1', () => {
    expect(() => PredictSchema.parse({ maxLeadMs: 5000 })).toThrow();
    expect(() => PredictSchema.parse({ maxRate: -1 })).toThrow();
    const doc = createEmptyTheme({ id: 'predict', name: 'Predict' });
    doc.components.push(
      createComponent('gauge.arc', {
        id: 'revs',
        binding: { signal: 'engine.rpm', predict: { maxLeadMs: 250 } },
      }),
    );
    const r = parseTheme(JSON.parse(JSON.stringify(doc)));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.theme.schemaVersion).toBe(1);
      expect(r.theme.components[0]!.binding!.predict).toEqual({ enabled: true, maxLeadMs: 250 });
    }
  });
});
