import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COMMUNITY, TEMPLATES, TEMPLATE_THEME_IDS, loadLargeTemplates } from './templates.js';

describe('templates', () => {
  it('offers every bundled theme, the large ones once loaded', async () => {
    const large = await loadLargeTemplates();
    const ids = new Set([...TEMPLATES, ...large].map((t) => t.id));
    const bundled = readdirSync(new URL('../../../../themes/', import.meta.url), {
      withFileTypes: true,
    })
      .filter((d) => d.isDirectory() && d.name !== 'community' && d.name !== 'examples')
      .map((d) => d.name);
    for (const id of bundled) expect(ids, id).toContain(id);
  });

  it('loads VDO Classic M with its pictures and knows its id before', async () => {
    expect(TEMPLATE_THEME_IDS.has('vdo-classic-m')).toBe(true);
    const vdo = (await loadLargeTemplates()).find((t) => t.id === 'vdo-classic-m');
    expect(vdo?.theme.name).toBe('VDO Classic M');
    expect(Object.keys(vdo?.theme.assets ?? {}).length).toBeGreaterThan(0);
    expect(vdo?.community).toBe(false);
  });

  it('knows every community theme by its id without loading it', async () => {
    const dir = new URL('../../../../themes/community/', import.meta.url);
    const folders = readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory());
    expect(COMMUNITY.length).toBe(folders.length);
    for (const { name } of folders) {
      const doc = JSON.parse(readFileSync(new URL(`${name}/theme.json`, dir), 'utf8')) as {
        id: string;
      };
      expect(doc.id).toBe(name);
      expect(TEMPLATE_THEME_IDS.has(name)).toBe(true);
    }
    const aero = await COMMUNITY.find((t) => t.id === 'ct-aero')!.load();
    expect(aero?.community).toBe(true);
    expect(aero?.theme.id).toBe('ct-aero');
  });
});
