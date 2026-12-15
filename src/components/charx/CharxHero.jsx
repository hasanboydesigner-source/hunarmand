import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronsDown, ChevronsUp } from 'lucide-react';
import { SplitText } from 'gsap/SplitText';
import { gsap, prefersReducedMotion } from '../../motion/gsap';
import { weaveIn } from '../../motion/weave';
import { deviceCanAfford3D } from '../../three/device';
import { afterFirstIntent, whenIdle } from '../../three/whenIdle';
import './CharxHero.css';

gsap.registerPlugin(SplitText);

const CRAFTS = {
  kulol: { acts: ['loy', 'sir', 'xumdon'], up: true },
  pichoq: { acts: ['temir', 'sayqal', 'dasta'], up: false },
  doppi: { acts: ['mato', 'kashta', 'qolip'], up: true },
};
const CRAFT_IDS = Object.keys(CRAFTS);
const DEFAULT_PHOTO = 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=1200&q=75';
const LAST_KEY = 'charx-last-craft';

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const headerOffset = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height')) || 72;

/** Visits take the crafts in turn: start with the one after last time's. */
function pickStartCraft() {
  try {
    const last = localStorage.getItem(LAST_KEY);
    const next = CRAFT_IDS[(CRAFT_IDS.indexOf(last) + 1) % CRAFT_IDS.length];
    localStorage.setItem(LAST_KEY, next);
    return next;
  } catch {
    return 'kulol';
  }
}

/**
 * «Charx»: the home page's first screen. In front of a carved ganch mehrob a
 * master works: a Rishton potter throws a ko'za, a Chust smith forges a
 * knife, or a do'ppido'z sews a Chust do'ppi. Left alone, the masters take
 * turns; the visitor can take over at any moment, or choose the craft.
 *
 * Modes:
 *   live  – motion allowed: the interactive scene;
 *   still – motion reduced: one rendered frame of the finished piece;
 *   photo – a weak device, or a GPU the renderer rejects: a photograph.
 * The first paint is the copy and the catalogue link only. The scene (and the
 * WebGL context, and its GPU check) is built after the visitor's first move,
 * so none of it delays the page's main text.
 *
 * With motion allowed the stage sits in a taller track and sticks under the
 * header for a short stretch; scrolling through it moves the piece forward.
 * CSS sticky, not a JS pin, so the DOM is never moved after it is painted.
 *
 * @param {{ photo?: string, hasCeramics?: boolean, hasKnives?: boolean, hasDoppi?: boolean }} props
 *   photo: used when there is no 3D; hasCeramics / hasKnives / hasDoppi: whether the
 *   catalogue has those yet, so a closing button never leads to an empty list.
 */
export default function CharxHero({ photo = DEFAULT_PHOTO, hasCeramics = true, hasKnives = true, hasDoppi = true }) {
  const { t } = useTranslation();
  const trackRef = useRef(null);
  const stageRef = useRef(null);
  const hostRef = useRef(null);
  const gripRef = useRef(null);
  const copyRef = useRef(null);
  const sceneRef = useRef(null);

  const [motionOk] = useState(() => !prefersReducedMotion());
  const [startCraft] = useState(pickStartCraft);
  // Decided without touching WebGL; the renderer itself checks the GPU later
  // and drops to the photo if it is software or too slow.
  const [mode, setMode] = useState(() => (!deviceCanAfford3D() ? 'photo' : motionOk ? 'live' : 'still'));
  const [ready, setReady] = useState(false);
  const [state, setState] = useState(() => ({
    craft: startCraft,
    act: motionOk ? CRAFTS[startCraft].acts[0] : 'tayyor',
    progress: motionOk ? 0 : 2,
    touched: false,
    attract: true,
  }));

  const { craft, act } = state;
  const acts = CRAFTS[craft].acts;
  const actIndex = acts.indexOf(act);
  const done = act === 'tayyor';
  const k = (key, opts) => t(`home2.charx.${key}`, opts);
  const showPhoto = mode === 'photo';
  const interactive = mode === 'live' && ready;
  // The photo is a ko'za, so its copy is the potter's
  const copyCraft = showPhoto ? 'kulol' : craft;
  const copyAct = showPhoto ? 'tayyor' : act;
  const doneKey = copyCraft === 'kulol' ? 'done' : `${copyCraft}_done`;
  const title = copyAct === 'tayyor' ? k(`${doneKey}_title`) : k(`${copyAct}_title`);
  const text = copyAct === 'tayyor' ? k(`${doneKey}_text`) : k(`${copyAct}_text`);

  // Build the scene after the visitor's first move (or a couple of seconds),
  // at an idle moment, so it never competes with the page's first load.
  useEffect(() => {
    if (mode !== 'live' && mode !== 'still') return undefined;
    let dead = false;
    let scene;
    const build = async () => {
      try {
        const { CharxScene } = await import('../../three/charx/CharxScene');
        if (dead) return;
        scene = new CharxScene(hostRef.current, gripRef.current, {
          craft: startCraft,
          attract: mode === 'live',
          onState: (s) => setState((prev) => (
            prev.craft === s.craft && prev.act === s.act && prev.touched === s.touched && prev.attract === s.attract
              && Math.abs(prev.progress - s.progress) < 0.02 ? prev : s
          )),
          onContextLost: () => setMode('photo'),
        });
        sceneRef.current = scene;
        if (mode === 'still') await scene.still(); else await scene.start();
        if (!dead) { hostRef.current?.classList.add('is-ready'); setReady(true); }
      } catch {
        if (!dead) setMode('photo');
      }
    };
    const cancel = mode === 'still' ? whenIdle(build) : afterFirstIntent(build);
    return () => { dead = true; cancel(); scene?.dispose(); sceneRef.current = null; setReady(false); };
  }, [mode, startCraft]);

  // Scrolling through the sticky track pushes the piece forward (never back).
  useEffect(() => {
    if (!interactive) return undefined;
    let raf = 0;
    const update = () => {
      raf = 0;
      const track = trackRef.current;
      const stage = stageRef.current;
      if (!track || !stage) return;
      const span = track.offsetHeight - stage.offsetHeight;
      if (span <= 0) return;
      const p = clamp01((headerOffset() - track.getBoundingClientRect().top) / span);
      if (p > 0) sceneRef.current?.setScrollFloor(p * 2.05);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    window.addEventListener('scroll', onScroll, { passive: true });
    update();
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, [interactive]);

  // The abr seam under the stage is woven in once, on arrival.
  useLayoutEffect(() => {
    if (!motionOk) return undefined;
    const tween = weaveIn(stageRef.current.querySelector('.cx-band'), { delay: 0.3 });
    return () => tween.revert();
  }, [motionOk]);

  // Headline lines rise from a mask each time the act or craft changes. Not
  // on the first paint: the opening copy is there at once, as the main text.
  const firstAct = useRef(true);
  useLayoutEffect(() => {
    if (firstAct.current) { firstAct.current = false; return undefined; }
    if (!interactive || !copyRef.current) return undefined;
    const ctx = gsap.context(() => {
      const split = SplitText.create('.cx-title', { type: 'lines', mask: 'lines' });
      gsap.from(split.lines, { yPercent: 105, duration: 0.8, stagger: 0.08, ease: 'power3.out' });
      gsap.from('.cx-text', { autoAlpha: 0, y: 10, duration: 0.6, delay: 0.25 });
    }, copyRef);
    return () => ctx.revert();
  }, [act, craft]); // eslint-disable-line react-hooks/exhaustive-deps

  const pct = Math.round(state.progress * 50);
  const valueText = done ? k('value_done') : k('value', { act: k(`${act}_name`), pct });
  const closing = done || showPhoto || mode === 'still';
  const finale = act === acts[2];
  const up = CRAFTS[craft].up;

  const closingCta = {
    kulol: hasCeramics ? { to: '/products?category=keramika', label: k('see_ceramics') } : null,
    pichoq: hasKnives ? { to: '/products?q=pichoq', label: k('see_knives') } : null,
    doppi: hasDoppi ? { to: "/products?q=do'ppi", label: k('see_doppi') } : null,
  }[copyCraft];

  const stage = (
    <section className={`cx-stage is-${copyAct} is-${copyCraft}${showPhoto ? ' cx-stage-photo' : ''}`} ref={stageRef}>
      {showPhoto ? (
        <img className="cx-photo ravoq" src={photo} alt={k('photo_alt')} />
      ) : (
        <>
          <div className="cx-canvas" ref={hostRef} />
          <div
            className="cx-grip"
            ref={gripRef}
            role="slider"
            tabIndex={interactive ? 0 : -1}
            aria-label={k(up ? 'slider_label' : 'slider_label_down')}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            aria-valuetext={valueText}
            aria-disabled={!interactive || finale || done}
          >
            {interactive && !state.touched && !finale && !done && (
              <span className="cx-hint" aria-hidden="true">
                {up ? <ChevronsUp size={18} /> : <ChevronsDown size={18} />} {k(up ? 'hint' : 'hint_down')}
              </span>
            )}
          </div>
        </>
      )}

      <div className="cx-copy" ref={copyRef}>
        {interactive && (
          <div className="cx-crafts" role="group" aria-label={k('craft_label')}>
            {CRAFT_IDS.map((id) => (
              <button
                key={id}
                type="button"
                className="cx-craft"
                aria-pressed={craft === id}
                onClick={() => (craft === id ? sceneRef.current?.takeOver() : sceneRef.current?.switchCraft(id))}
              >
                {k(`craft_${id}`)}
              </button>
            ))}
          </div>
        )}
        {motionOk && !showPhoto && (
          <ol className="cx-acts" aria-label={k('steps_label')}>
            {acts.map((id, i) => (
              <li
                key={id}
                className={i < actIndex || done ? 'is-done' : i === actIndex ? 'is-now' : ''}
                aria-current={i === actIndex ? 'step' : undefined}
              >
                <span className="cx-act-n">{i + 1}</span>{k(`${id}_name`)}
              </li>
            ))}
          </ol>
        )}
        <h1 className="cx-title" key={`t-${copyCraft}-${copyAct}`}>{title}</h1>
        <p className="cx-text" key={`p-${copyCraft}-${copyAct}`}>{text}</p>

        <div className="cx-actions">
          {closing ? (
            <>
              {closingCta
                ? <Link to={closingCta.to} className="btn btn-primary btn-lg">{closingCta.label}</Link>
                : <Link to="/products" className="btn btn-primary btn-lg">{k('to_catalog')}</Link>}
              {interactive && (
                <button type="button" className="btn btn-outline btn-lg" onClick={() => sceneRef.current?.reset()}>{k('again')}</button>
              )}
              {!interactive && closingCta && <Link to="/products" className="cx-skip">{k('to_catalog')}</Link>}
            </>
          ) : (
            <>
              {interactive && !finale && (
                <button type="button" className="btn btn-outline btn-lg" onClick={() => sceneRef.current?.finishForMe()}>{k('auto')}</button>
              )}
              <Link to="/products" className={interactive ? 'cx-skip' : 'btn btn-primary btn-lg'}>{k('to_catalog')}</Link>
            </>
          )}
        </div>
      </div>

      <div className="abr-band cx-band" />
    </section>
  );

  return motionOk ? <div className="cx-track" ref={trackRef}>{stage}</div> : stage;
}
