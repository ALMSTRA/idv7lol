import { useEffect, useRef, useState } from 'react';
import type { Theme } from '@idv7lol/theme-schema';
import { EngineState, ThemeEngine, type ImageResolver } from '@idv7lol/theme-engine';
import { SignalBus } from '@idv7lol/vehicle-signals';
import {
  COMMUNITY,
  TEMPLATES,
  blankTemplate,
  loadLargeTemplates,
  type Template,
} from '../lib/templates.js';
import { thumbImages } from '../lib/thumbImages.js';
import { useT } from '../i18n/index.js';
import { isTauri, recentFiles } from '../host/files.js';

const thumbBus = new SignalBus();
thumbBus.set('vehicle.speed', 112);
thumbBus.set('engine.rpm', 4300);
thumbBus.set('transmission.gear', '4');
thumbBus.set('transmission.mode', 'S');
thumbBus.set('fuel.level', 62);
thumbBus.set('engine.oil.temp', 96);
thumbBus.set('engine.coolant.temp', 90);
thumbBus.set('engine.boost', 0.8);
thumbBus.set('vehicle.range', 410);
thumbBus.set('electrical.battery.voltage', 14.1);
thumbBus.set('environment.outside.temp', 18.5);
thumbBus.set('drive.mode', 'COMFORT');
thumbBus.set('vehicle.odometer', 48213);
thumbBus.set('fuel.consumption.average', 7.4);
const thumbEngine = new ThemeEngine(new EngineState(thumbBus, 0));

/** A small still of a theme with sample values. */
export function Thumb({ theme }: { theme: Theme }): JSX.Element {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const scale = 480 / theme.layout.width;
    c.width = 480;
    c.height = Math.round(theme.layout.height * scale);
    const ctx = c.getContext('2d')!;
    ctx.scale(scale, scale);
    const draw = (images?: ImageResolver) => {
      const now = performance.now() + 5000; // past the load animations
      for (const id of thumbBus.ids()) thumbBus.set(id, thumbBus.get(id)!.value, now);
      thumbEngine.render(ctx, theme, now, { images });
    };
    draw();
    if (!Object.values(theme.assets).some((a) => a.data)) return;
    let live = true;
    void thumbImages(theme).then((images) => live && draw(images));
    return () => {
      live = false;
    };
  }, [theme]);
  return <canvas ref={ref} />;
}

/** A community theme's card: its file loads when the card is about to come into view. */
function CommunityCard({
  entry,
  onPick,
}: {
  entry: (typeof COMMUNITY)[number];
  onPick: (theme: Theme) => void;
}): JSX.Element | null {
  const ref = useRef<HTMLButtonElement>(null);
  const [tp, setTp] = useState<Template | null | undefined>(undefined);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let live = true;
    const seen = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        seen.disconnect();
        void entry.load().then((l) => live && setTp(l));
      },
      { rootMargin: '300px' },
    );
    seen.observe(el);
    return () => {
      live = false;
      seen.disconnect();
    };
  }, [entry]);
  if (tp === null) return null;
  return (
    <button
      ref={ref}
      className="template-card"
      onClick={() => void entry.load().then((l) => l && onPick(l.theme))}
    >
      <div className="thumb">{tp && <Thumb theme={tp.theme} />}</div>
      <strong>{tp?.name ?? entry.id}</strong>
      <small>{tp?.description}</small>
    </button>
  );
}

export function WelcomeDialog({
  onPick,
  onOpen,
  onOpenRecent,
  onClose,
}: {
  onPick: (theme: Theme) => void;
  onOpen: () => void;
  onOpenRecent: (path: string) => void;
  onClose: () => void;
}): JSX.Element {
  const t = useT();
  const recent = isTauri ? recentFiles() : [];
  // the templates with pictures inside come in a moment later, at the head of the list
  const [large, setLarge] = useState<Template[]>([]);
  useEffect(() => {
    let live = true;
    void loadLargeTemplates().then((l) => live && setLarge(l));
    return () => {
      live = false;
    };
  }, []);
  const all = [...large, ...TEMPLATES];
  const card = (tp: Template) => (
    <button key={tp.id} className="template-card" onClick={() => onPick(tp.theme)}>
      <div className="thumb">
        <Thumb theme={tp.theme} />
      </div>
      <strong>{tp.name}</strong>
      <small>{tp.description}</small>
    </button>
  );
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="welcome-head">
          <img src="/logo.png" alt="idv7lol" />
          <div>
            <h2>{t('welcome.title')}</h2>
            <p className="lead">{t('welcome.lead')}</p>
          </div>
        </div>
        <div className="template-grid">
          {all.map(card)}
          <button className="template-card" onClick={() => onPick(blankTemplate())}>
            <div className="thumb" />
            <strong>{t('welcome.blank')}</strong>
            <small>{t('welcome.blankDesc')}</small>
          </button>
        </div>
        {COMMUNITY.length > 0 && (
          <>
            <div className="template-section">
              {t('welcome.community')}
              <small>{t('welcome.communityNote')}</small>
            </div>
            <div className="template-grid">
              {COMMUNITY.map((c) => (
                <CommunityCard key={c.id} entry={c} onPick={onPick} />
              ))}
            </div>
          </>
        )}
        {recent.length > 0 && (
          <>
            <h4 style={{ margin: '16px 0 6px' }}>{t('welcome.recent')}</h4>
            <div style={{ display: 'grid', gap: 4 }}>
              {recent.map((p) => (
                <button
                  key={p}
                  className="ghost"
                  style={{ justifyContent: 'flex-start' }}
                  onClick={() => onOpenRecent(p)}
                >
                  {p}
                </button>
              ))}
            </div>
          </>
        )}
        <div className="actions">
          <button onClick={onOpen}>{t('welcome.open')}</button>
          <button className="ghost" onClick={onClose}>
            {t('welcome.cancel')}
          </button>
        </div>
      </div>
    </div>
  );
}
