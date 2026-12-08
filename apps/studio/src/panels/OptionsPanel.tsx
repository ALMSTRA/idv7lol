import { useState } from 'react';
import {
  MAX_THEME_OPTIONS,
  defaultValueOf,
  resolveChoices,
  type OptionPatch,
  type OptionValue,
  type ThemeOption,
} from '@idv7lol/theme-schema';
import { flattenComponents, parseColor, toHex } from '@idv7lol/theme-engine';
import { useProjectStore } from '../store/project.js';
import { useUiStore } from '../store/ui.js';
import { useT } from '../i18n/index.js';
import { SIGNAL_OPTIONS } from '../inspector/fields.js';

/** "Dial colour" → "dial-colour", unique among `taken`. */
function slug(text: string, taken: readonly string[], fallback: string): string {
  const base =
    text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .replace(/^[^a-z]+/, '')
      .slice(0, 40) || fallback;
  let id = base;
  for (let i = 2; taken.includes(id); i++) id = `${base}-${i}`;
  return id;
}

/** A field's value as typed: JSON when it reads as JSON (numbers, true, arrays), else text. */
function parseValue(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
const showValue = (v: unknown) => (typeof v === 'string' ? v : JSON.stringify(v));

/**
 * Options inside the theme: choices the driver makes in the car (colours, fields of components)
 * and readout slots (which signal a panel shows). Each option previews here; the validator says
 * when a value would need a layer the theme does not have.
 */
export function OptionsPanel(): JSX.Element {
  const t = useT();
  const theme = useProjectStore((s) => s.theme);
  const patch = useProjectStore((s) => s.patchTheme);
  const preview = useUiStore((s) => s.previewOptions);
  const setPreview = useUiStore((s) => s.setPreviewOption);
  const [open, setOpen] = useState<string | null>(null);
  const options = theme.options ?? [];
  const chosen = resolveChoices(options, preview);
  const flat = flattenComponents(theme.components).map((f) => f.component);
  const bound = flat.filter((c) => c.binding);
  const tokens = Object.keys(Object.values(theme.palettes)[0]?.colors ?? {});

  const save = (list: ThemeOption[]) => patch({ options: list });
  const update = (id: string, change: (o: ThemeOption) => ThemeOption) =>
    save(options.map((o) => (o.id === id ? change(o) : o)));
  const updateValue = (o: ThemeOption, vi: number, change: Partial<OptionValue>) =>
    update(o.id, (x) => ({
      ...x,
      values: x.values.map((v, i) => (i === vi ? { ...v, ...change } : v)),
    }));

  const add = (kind: 'choice' | 'slot') => {
    const ids = options.map((o) => o.id);
    const first = bound[0];
    const label = kind === 'slot' ? t('themeOptions.newSlot') : t('themeOptions.newOption');
    const option: ThemeOption =
      kind === 'slot'
        ? {
            id: slug(label, ids, 'slot'),
            label,
            kind,
            targets: first ? [first.id] : [],
            relabel: true,
            values: [
              {
                id: first?.binding?.signal ?? 'engine.rpm',
                label: first?.name?.slice(0, 40) || (first?.binding?.signal ?? 'engine.rpm'),
                signal: first?.binding?.signal ?? 'engine.rpm',
                colors: {},
                set: [],
              },
            ],
          }
        : {
            id: slug(label, ids, 'option'),
            label,
            kind,
            targets: [],
            relabel: true,
            values: [{ id: 'as-drawn', label: t('themeOptions.asDrawn'), colors: {}, set: [] }],
          };
    save([...options, option]);
    setOpen(option.id);
  };

  return (
    <div className="section">
      <div className="section-title">{t('themeOptions.title')}</div>
      <div className="section-body theme-options">
        <div className="hint" style={{ fontSize: 12, opacity: 0.8, marginBottom: 6 }}>
          {t('themeOptions.hint')}
        </div>
        {!options.length && <div className="empty">{t('themeOptions.none')}</div>}
        {options.map((o) => {
          const isOpen = open === o.id;
          const def = defaultValueOf(o);
          return (
            <div key={o.id} className="option-card" style={{ marginBottom: 8 }}>
              <div className="row" style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                <button className="icon ghost" onClick={() => setOpen(isOpen ? null : o.id)}>
                  {isOpen ? '▾' : '▸'}
                </button>
                <input
                  type="text"
                  value={o.label}
                  maxLength={40}
                  title={`${t('themeOptions.label')} (${o.id})`}
                  onChange={(e) => update(o.id, (x) => ({ ...x, label: e.target.value }))}
                  style={{ flex: 1 }}
                />
                <span className="badge" title={o.id}>
                  {t(o.kind === 'slot' ? 'themeOptions.kindSlot' : 'themeOptions.kindChoice')}
                </span>
                <button
                  className="icon danger"
                  title={t('themeOptions.remove')}
                  onClick={() => save(options.filter((x) => x.id !== o.id))}
                >
                  ×
                </button>
              </div>
              <div className="field">
                <label>{t('themeOptions.preview')}</label>
                <div className="row">
                  <select value={chosen[o.id]} onChange={(e) => setPreview(o.id, e.target.value)}>
                    {o.values.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}
                        {v.id === def ? ` (${t('themeOptions.default')})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {isOpen && (
                <OptionEditor
                  option={o}
                  tokens={tokens}
                  components={flat.map((c) => c.id)}
                  bound={bound.map((c) => c.id)}
                  update={(change) => update(o.id, change)}
                  updateValue={(vi, change) => updateValue(o, vi, change)}
                />
              )}
            </div>
          );
        })}
        <div className="row" style={{ display: 'flex', gap: 4 }}>
          <button disabled={options.length >= MAX_THEME_OPTIONS} onClick={() => add('choice')}>
            {t('themeOptions.addChoice')}
          </button>
          <button
            disabled={options.length >= MAX_THEME_OPTIONS || !bound.length}
            onClick={() => add('slot')}
          >
            {t('themeOptions.addSlot')}
          </button>
        </div>
      </div>
    </div>
  );
}

function OptionEditor({
  option: o,
  tokens,
  components,
  bound,
  update,
  updateValue,
}: {
  option: ThemeOption;
  tokens: string[];
  components: string[];
  bound: string[];
  update: (change: (o: ThemeOption) => ThemeOption) => void;
  updateValue: (vi: number, change: Partial<OptionValue>) => void;
}): JSX.Element {
  const t = useT();
  const def = defaultValueOf(o);
  const valueIds = o.values.map((v) => v.id);
  const addValue = () => {
    if (o.kind === 'slot') {
      const signal = SIGNAL_OPTIONS.find((s) => !valueIds.includes(s.value))?.value ?? 'engine.rpm';
      update((x) => ({
        ...x,
        values: [
          ...x.values,
          { id: signal, label: signal.slice(0, 40), signal, colors: {}, set: [] },
        ],
      }));
    } else {
      const label = `${t('themeOptions.newValue')} ${o.values.length + 1}`;
      update((x) => ({
        ...x,
        values: [...x.values, { id: slug(label, valueIds, 'value'), label, colors: {}, set: [] }],
      }));
    }
  };
  const setPatches = (vi: number, set: OptionPatch[]) => updateValue(vi, { set });

  return (
    <div style={{ paddingLeft: 8, borderLeft: '2px solid var(--border, #333)' }}>
      {o.kind === 'slot' && (
        <div className="field">
          <label>{t('themeOptions.targets')}</label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {bound.map((id) => (
              <label key={id} style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                <input
                  type="checkbox"
                  checked={o.targets.includes(id)}
                  onChange={(e) =>
                    update((x) => ({
                      ...x,
                      targets: e.target.checked
                        ? [...x.targets, id]
                        : x.targets.filter((y) => y !== id),
                    }))
                  }
                />
                {id}
              </label>
            ))}
            <label style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
              <input
                type="checkbox"
                checked={o.relabel}
                onChange={(e) => update((x) => ({ ...x, relabel: e.target.checked }))}
              />
              {t('themeOptions.relabel')}
            </label>
          </div>
        </div>
      )}
      <div className="section-title" style={{ marginTop: 6 }}>
        {t('themeOptions.values')}
      </div>
      {o.values.map((v, vi) => (
        <div key={vi} style={{ marginBottom: 6 }}>
          <div className="row" style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
            <input
              type="radio"
              name={`default-${o.id}`}
              title={t('themeOptions.default')}
              checked={v.id === def}
              onChange={() => update((x) => ({ ...x, default: v.id }))}
            />
            {o.kind === 'slot' && (
              <select
                value={v.signal ?? ''}
                onChange={(e) => {
                  const signal = e.target.value;
                  const id = valueIds.includes(signal) && signal !== v.id ? v.id : signal;
                  update((x) => ({
                    ...x,
                    default: x.default === v.id ? id : x.default,
                    values: x.values.map((y, i) => (i === vi ? { ...y, id, signal } : y)),
                  }));
                }}
                style={{ maxWidth: 140 }}
              >
                {SIGNAL_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            )}
            <input
              type="text"
              value={v.label}
              maxLength={40}
              title={v.id}
              onChange={(e) => updateValue(vi, { label: e.target.value })}
              style={{ flex: 1 }}
            />
            <button
              className="icon ghost"
              title={t('themeOptions.remove')}
              disabled={o.values.length <= 1}
              onClick={() =>
                update((x) => ({
                  ...x,
                  default: x.default === v.id ? undefined : x.default,
                  values: x.values.filter((_, i) => i !== vi),
                }))
              }
            >
              ×
            </button>
          </div>
          {Object.entries(v.colors).map(([token, color]) => (
            <div className="row" key={token} style={{ display: 'flex', gap: 4, paddingLeft: 20 }}>
              <span style={{ minWidth: 80 }}>${token}</span>
              <input
                type="color"
                value={toHex(parseColor(color)).slice(0, 7)}
                onChange={(e) =>
                  updateValue(vi, { colors: { ...v.colors, [token]: e.target.value } })
                }
              />
              <button
                className="icon ghost"
                onClick={() => {
                  const colors = { ...v.colors };
                  delete colors[token];
                  updateValue(vi, { colors });
                }}
              >
                ×
              </button>
            </div>
          ))}
          {v.set.map((p, pi) =>
            Object.entries(p.set).map(([path, value]) => (
              <div
                className="row"
                key={`${pi}-${path}`}
                style={{ display: 'flex', gap: 4, paddingLeft: 20 }}
              >
                <select
                  value={p.component}
                  onChange={(e) =>
                    setPatches(
                      vi,
                      v.set.map((q, i) => (i === pi ? { ...q, component: e.target.value } : q)),
                    )
                  }
                  style={{ flex: '1 1 100%' }}
                >
                  {components.map((id) => (
                    <option key={id} value={id}>
                      {id}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  defaultValue={path}
                  title={t('themeOptions.path')}
                  onBlur={(e) => {
                    const next = e.target.value.trim();
                    if (!next || next === path) return;
                    const set = { ...p.set };
                    delete set[path];
                    set[next] = value;
                    setPatches(
                      vi,
                      v.set.map((q, i) => (i === pi ? { ...q, set } : q)),
                    );
                  }}
                  style={{ flex: '1 1 72px', fontFamily: 'var(--font-mono)' }}
                />
                <input
                  type="text"
                  defaultValue={showValue(value)}
                  title={t('themeOptions.value')}
                  onBlur={(e) =>
                    setPatches(
                      vi,
                      v.set.map((q, i) =>
                        i === pi
                          ? { ...q, set: { ...q.set, [path]: parseValue(e.target.value) } }
                          : q,
                      ),
                    )
                  }
                  style={{ flex: '0 1 56px', fontFamily: 'var(--font-mono)' }}
                />
                <button
                  className="icon ghost"
                  onClick={() => {
                    const set = { ...p.set };
                    delete set[path];
                    setPatches(
                      vi,
                      Object.keys(set).length
                        ? v.set.map((q, i) => (i === pi ? { ...q, set } : q))
                        : v.set.filter((_, i) => i !== pi),
                    );
                  }}
                >
                  ×
                </button>
              </div>
            )),
          )}
          <div className="row" style={{ display: 'flex', gap: 4, paddingLeft: 20 }}>
            <select
              value=""
              onChange={(e) => {
                const token = e.target.value;
                if (token) updateValue(vi, { colors: { ...v.colors, [token]: '#ff3355' } });
              }}
            >
              <option value="">{t('themeOptions.addColor')}</option>
              {tokens
                .filter((tk) => !(tk in v.colors))
                .map((tk) => (
                  <option key={tk} value={tk}>
                    ${tk}
                  </option>
                ))}
            </select>
            <button
              disabled={!components.length}
              onClick={() =>
                setPatches(vi, [
                  ...v.set,
                  {
                    component: (o.kind === 'slot' && o.targets[0]) || components[0]!,
                    set: { opacity: 1 },
                  },
                ])
              }
            >
              {t('themeOptions.addChange')}
            </button>
          </div>
        </div>
      ))}
      <button disabled={o.values.length >= 24} onClick={addValue}>
        {t('themeOptions.addValue')}
      </button>
    </div>
  );
}
