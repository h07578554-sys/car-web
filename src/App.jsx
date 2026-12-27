import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Check,
  CircleGauge, Cpu, Menu, MoveUpRight, Orbit, RotateCcw,
  SlidersHorizontal, Wind, X,
} from 'lucide-react';
import SequenceScene from './SequenceScene.jsx';
import {
  artworks, asset, getConfiguration, getExteriorFrames, getGalleryItems, getHeroPoster,
  hasConfiguration, interiorFrames, interiorFrame, paints, responsiveSet,
} from './vehicle.js';

const navItems = [
  ['Home', 'home'], ['Experience', 'experience'], ['Customize', 'customize'],
  ['Performance', 'performance'], ['Gallery', 'gallery'],
];
const defaultPaint = 'phantom-black';
const defaultArt = 'wolf-fury';

function Brand({ footer = false }) {
  return (
    <a className={`brand ${footer ? 'brand--footer' : ''}`} href="#home" aria-label="Velocity X home">
      <img src={asset('brand/velocity-x-360.webp')}
        srcSet={`${asset('brand/velocity-x-360.webp')} 360w, ${asset('brand/velocity-x-720.webp')} 720w, ${asset('brand/velocity-x-1050.webp')} 1050w`}
        sizes="(max-width: 780px) 145px, 166px" width="1050" height="255" alt="Velocity X" />
    </a>
  );
}

function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [active, setActive] = useState('home');
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const marker = (document.querySelector('.site-header')?.offsetHeight || 72) + 100;
      let current = 'home';
      for (const id of ['home', 'experience', 'interior', 'customize', 'performance', 'gallery']) {
        const element = document.getElementById(id);
        if (element && element.getBoundingClientRect().top <= marker) {
          current = id === 'interior' ? 'experience' : id;
        }
      }
      setActive(current);
    };
    const scroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('resize', scroll);
    return () => {
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('resize', scroll);
      cancelAnimationFrame(frame);
    };
  }, []);
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (event) => { if (event.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);
  return (
    <header className="site-header">
      <div className="header-inner">
        <Brand />
        <nav className={`main-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Main navigation">
          {navItems.map(([name, id]) => (
            <a key={id} href={`#${id}`} className={active === id ? 'is-active' : ''}
              aria-current={active === id ? 'location' : undefined} onClick={() => setMenuOpen(false)}>
              {name}
            </a>
          ))}
          <a className="mobile-nav-cta" href="#experience" onClick={() => setMenuOpen(false)}>
            Explore the M4 <ArrowUpRight size={16} />
          </a>
        </nav>
        <a className="header-cta" href="#experience">Explore the M4 <ArrowUpRight size={16} strokeWidth={2} /></a>
        <button className="menu-toggle" type="button" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <X size={23} /> : <Menu size={23} />}
        </button>
      </div>
    </header>
  );
}

function PaintSelector({ value, onChange, compact = false }) {
  const group = useId();
  return (
    <fieldset className={`paint-selector ${compact ? 'paint-selector--compact' : ''}`}>
      <legend className="sr-only">Paint finish</legend>
      {paints.map((paint) => (
        <label className={`paint-option ${value === paint.id ? 'is-selected' : ''}`} key={paint.id}>
          <input className="sr-only" type="radio" name={group} value={paint.id}
            checked={value === paint.id} onChange={() => onChange(paint.id)} />
          <span className="paint-dot" style={{ '--paint': paint.color }} />
          <span className="paint-name">{paint.name}</span>
          <span className="paint-check" aria-hidden="true"><Check size={12} strokeWidth={2.5} /></span>
        </label>
      ))}
    </fieldset>
  );
}

function PreviewNotice({ available, onReset }) {
  if (available) return null;
  return (
    <div className="preview-notice" role="status">
      <p>Preview unavailable. Showing Phantom Black / Wolf Fury.</p>
      <button type="button" onClick={onReset}><RotateCcw size={12} /> Restore supplied setup</button>
    </div>
  );
}

function Hero({ poster, paint, setPaint, available, reset, sourceWidth }) {
  return (
    <section className="hero" id="home" aria-labelledby="hero-title">
      <div className="hero-visual">
        <img src={poster} srcSet={responsiveSet(poster, sourceWidth)} sizes="(max-width: 480px) 127vw, 100vw"
          alt="Black M4 concept with Wolf Fury artwork in a cinematic studio" fetchPriority="high" />
        <div className="hero-shade" />
      </div>
      <div className="hero-copy">
        <div className="eyebrow hero-eyebrow"><span className="red-rule" /> Automotive concept <span className="eyebrow-divider">/</span> 001</div>
        <h1 id="hero-title">Engineered<br />beyond limits<span className="title-period">.</span></h1>
        <p>Power. Precision. Individuality.</p>
      </div>
      <aside className="hero-paint" aria-label="Exterior paint selector">
        <div className="paint-panel-heading">
          <span className="eyebrow">Paint finish</span>
          <SlidersHorizontal size={15} />
        </div>
        <PaintSelector value={paint} onChange={setPaint} compact />
        <PreviewNotice available={available} onReset={reset} />
        <a href="#customize" className="paint-config-link">Configure exterior <ArrowUpRight size={13} /></a>
      </aside>
      <div className="hero-bottom">
        <div className="vehicle-caption">
          <span className="caption-line" />
          <div><span className="eyebrow muted">Featured concept</span><strong>BMW M4 Competition</strong></div>
        </div>
        <a className="scroll-cue" href="#experience"><span className="scroll-icon"><ArrowDown size={16} /></span> Scroll to explore</a>
        <div className="hero-index" aria-label="Chapter 1 of 3">
          <span>01</span><i /><span>03</span>
        </div>
      </div>
    </section>
  );
}

function ArtworkSample({ art }) {
  if (art.id === 'wolf-fury') {
    return <span className="art-sample art-sample--wolf" style={{ backgroundImage: `url("${asset('vehicles/phantom-black/wolf-fury/exterior/125.small.webp')}")` }} />;
  }
  if (art.id === 'horror-claw') {
    return (
      <span className="art-sample art-sample--claw" aria-hidden="true">
        <svg viewBox="0 0 160 70" preserveAspectRatio="xMidYMid slice">
          <path d="M28 70 59 10 55 39 74 4 65 46 52 70ZM60 70 92 7 87 37 106 0 97 44 83 70ZM94 70 125 11 121 38 143 7 131 46 118 70Z" fill="#db2435" />
          <path d="m41 63 25-37-12 34m21 0 22-36-10 35m23 0 23-36-10 34" fill="none" stroke="#ff6870" strokeWidth="1.5" />
        </svg>
      </span>
    );
  }
  return <span className="art-sample art-sample--carbon" aria-hidden="true"><span> X </span></span>;
}

function Customize({ paint, setPaint, art, setArt, available, reset, poster }) {
  const artGroup = useId();
  const chosenPaint = paints.find((item) => item.id === paint);
  const chosenArt = artworks.find((item) => item.id === art);
  return (
    <section className="customize-section section-pad" id="customize">
      <div className="section-heading">
        <div className="eyebrow"><span className="red-rule" /> 03 / Configuration</div>
        <h2>Choose your personality.</h2>
        <p>Explore paint finishes and exterior artwork for your individual concept.</p>
      </div>
      <div className="config-grid">
        <div className="config-preview">
          <img src={poster} alt="Supplied M4 exterior configuration" loading="lazy" />
          <div className="config-preview-caption">
            <span className="eyebrow">Displayed configuration</span>
            <strong>{available ? chosenPaint.name : 'Phantom Black'} / {available ? chosenArt.name : 'Wolf Fury'}</strong>
          </div>
        </div>
        <div className="config-controls">
          <div className="control-title"><span className="eyebrow">01 / Paint finish</span><strong>{chosenPaint.name}</strong></div>
          <PaintSelector value={paint} onChange={setPaint} />
          <div className="control-title artwork-title"><span className="eyebrow">02 / Exterior artwork</span><strong>{chosenArt.name}</strong></div>
          <fieldset className="art-options">
            <legend className="sr-only">Exterior artwork</legend>
            {artworks.map((option) => (
              <label className={`art-option ${art === option.id ? 'is-selected' : ''}`} key={option.id}>
                <input className="sr-only" type="radio" name={artGroup} checked={art === option.id}
                  onChange={() => setArt(option.id)} />
                <ArtworkSample art={option} />
                <span className="art-name">{option.name}</span>
                {art === option.id && <Check className="art-check" size={13} />}
              </label>
            ))}
          </fieldset>
          <p className="control-note">Artwork samples show design direction. Vehicle previews require matching supplied frames.</p>
          <PreviewNotice available={available} onReset={reset} />
        </div>
      </div>
    </section>
  );
}

const engineering = [
  [CircleGauge, 'Performance engineering', 'A focused powertrain concept shaped around responsive driving.'],
  [Wind, 'Aerodynamic design', 'Sculpted surfaces and a low stance give the exterior its purposeful form.'],
  [Orbit, 'Driver-focused technology', 'An immersive interface keeps the essential controls close at hand.'],
  [Cpu, 'Digital cockpit', 'A curved display and considered materials frame the driver environment.'],
];

function Performance() {
  return (
    <section className="performance-section section-pad" id="performance">
      <div className="section-heading performance-heading">
        <div>
          <div className="eyebrow"><span className="red-rule" /> 04 / Engineering</div>
          <h2>Form follows function.</h2>
        </div>
        <p className="concept-badge"><span /> Concept design notes</p>
      </div>
      <div className="engineering-grid">
        {engineering.map(([Icon, title, description], index) => (
          <article className="engineering-card" key={title}>
            <div className="engineering-card-top"><Icon size={29} strokeWidth={1.35} /><span>0{index + 1}</span></div>
            <h3>{title}</h3><p>{description}</p>
          </article>
        ))}
      </div>
      <p className="section-footnote">Concept information for this independent design study. No manufacturer specifications are claimed.</p>
    </section>
  );
}

function DetailStory({ items, onOpen }) {
  return (
    <section className="detail-section section-pad">
      <div className="section-heading">
        <div className="eyebrow"><span className="red-rule" /> Exterior study</div>
        <h2>Details in motion.</h2>
      </div>
      <div className="detail-grid">
        {[0, 3, 2].map((itemIndex, index) => {
          const item = items[itemIndex];
          return (
          <article className="detail-card" key={item.title}>
            <button type="button" className="detail-button" onClick={() => onOpen(itemIndex)}>
              <span className="detail-image"><img src={item.src} srcSet={responsiveSet(item.src, item.width)}
                sizes="(max-width: 480px) 100vw, (max-width: 780px) 50vw, 33vw" alt="" loading="lazy" /></span>
              <span className="detail-label"><span aria-hidden="true">0{index + 1}</span><strong>{item.title}</strong><MoveUpRight size={16} /></span>
            </button>
          </article>
          );
        })}
      </div>
    </section>
  );
}

function Modal({ open, onClose, children, label, className = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog ref={ref} className={`modal ${className}`} aria-label={label}
      onClose={onClose} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      {children}
    </dialog>
  );
}

function Gallery({ items, requestedIndex, onRequestHandled }) {
  const [filter, setFilter] = useState('All');
  const [selected, setSelected] = useState(null);
  const filtered = items.filter((item) => filter === 'All' || item.category === filter);
  const current = selected === null ? null : filtered[selected];
  const shift = (direction) => setSelected((index) => (index + direction + filtered.length) % filtered.length);
  useEffect(() => {
    if (requestedIndex !== null) {
      setFilter('All');
      setSelected(requestedIndex);
      onRequestHandled();
    }
  }, [requestedIndex, onRequestHandled]);
  useEffect(() => {
    if (selected === null) return undefined;
    const onKey = (event) => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        setSelected((index) => (index + (event.key === 'ArrowRight' ? 1 : -1) + filtered.length) % filtered.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected, filtered.length]);
  return (
    <section className="gallery-section section-pad" id="gallery">
      <div className="section-heading gallery-heading">
        <div><div className="eyebrow"><span className="red-rule" /> 05 / Gallery</div><h2>The visual archive.</h2></div>
        <div className="gallery-filters" aria-label="Filter gallery">
          {['All', 'Exterior', 'Artwork', 'Interior'].map((name) => (
            <button type="button" key={name} className={filter === name ? 'is-selected' : ''}
              aria-pressed={filter === name} onClick={() => setFilter(name)}>{name}</button>
          ))}
        </div>
      </div>
      <div className="gallery-grid">
        {filtered.map((item, index) => (
          <button className="gallery-card" type="button" key={item.title} onClick={() => setSelected(index)}>
            <span className="gallery-image"><img src={item.src} srcSet={responsiveSet(item.src, item.width)}
              sizes="(max-width: 780px) 50vw, 33vw" alt={item.alt} loading="lazy" /><span className="gallery-open"><ArrowUpRight size={19} /></span></span>
            <span className="gallery-card-caption"><strong>{item.title}</strong><span>{item.category}</span></span>
          </button>
        ))}
      </div>
      <Modal open={Boolean(current)} onClose={() => setSelected(null)} label="Gallery image viewer" className="gallery-modal">
        {current && (
          <div className="modal-content">
            <button className="modal-close" type="button" onClick={() => setSelected(null)} aria-label="Close viewer"><X size={21} /></button>
            <img className="lightbox-image" src={current.src} srcSet={responsiveSet(current.src, current.width)}
              sizes="94vw" alt={current.alt} />
            <div className="lightbox-bar">
              <div><span className="eyebrow">{current.category} / {selected + 1} of {filtered.length}</span><h3>{current.title}</h3></div>
              <div className="lightbox-controls">
                <button type="button" onClick={() => shift(-1)} aria-label="Previous image"><ArrowLeft size={19} /></button>
                <button type="button" onClick={() => shift(1)} aria-label="Next image"><ArrowRight size={19} /></button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}

function FinalSection({ poster }) {
  return (
    <section className="final-section">
      <img src={poster} alt="" loading="lazy" />
      <div className="final-shade" />
      <div className="final-copy">
        <div className="eyebrow"><span className="red-rule" /> Your configuration</div>
        <h2>Make every detail yours.</h2>
        <p>Explore a new expression of automotive individuality.</p>
        <a className="primary-button" href="#customize">Explore the configuration <ArrowUpRight size={17} /></a>
      </div>
    </section>
  );
}

function Footer() {
  const [contact, setContact] = useState(false);
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(message); setCopied(true); }
    catch { setCopied(false); }
  };
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <Brand footer />
        <nav aria-label="Footer navigation">
          {navItems.filter(([name]) => name !== 'Performance').map(([name, id]) => <a key={id} href={`#${id}`}>{name}</a>)}
          <button type="button" onClick={() => { setContact(true); setCopied(false); }}>Contact <ArrowUpRight size={13} /></button>
        </nav>
      </div>
      <div className="footer-bottom">
        <span>VELOCITY X / WebNexa Studio</span>
        <p>Independent concept project. Unofficial and not affiliated with or endorsed by BMW.</p>
      </div>
      <Modal open={contact} onClose={() => setContact(false)} label="Project inquiry" className="contact-modal">
        <div className="contact-content">
          <button className="modal-close" type="button" onClick={() => setContact(false)} aria-label="Close contact"><X size={21} /></button>
          <div className="eyebrow"><span className="red-rule" /> WebNexa Studio</div>
          <h2>Project inquiry</h2>
          <p>Prepare an inquiry to copy or open in your email application.</p>
          <label htmlFor="inquiry">Your message</label>
          <textarea id="inquiry" value={message} onChange={(event) => { setMessage(event.target.value); setCopied(false); }}
            placeholder="Tell us about your project…" rows="5" />
          <div className="contact-actions">
            <button className="primary-button" type="button" disabled={!message.trim()} onClick={copy}>{copied ? 'Copied' : 'Copy inquiry'}</button>
            <a className="text-button" href={`mailto:?subject=${encodeURIComponent('VELOCITY X project inquiry')}&body=${encodeURIComponent(message)}`}>Open email <ArrowUpRight size={15} /></a>
          </div>
          <p className="control-note">Add your studio contact address in your email application.</p>
        </div>
      </Modal>
    </footer>
  );
}

export default function App() {
  const [paint, setPaint] = useState(defaultPaint);
  const [art, setArt] = useState(defaultArt);
  const [requestedIndex, setRequestedIndex] = useState(null);
  const available = hasConfiguration(paint, art);
  const shownPaint = available ? paint : defaultPaint;
  const shownArt = available ? art : defaultArt;
  const frames = useMemo(() => getExteriorFrames(shownPaint, shownArt), [shownPaint, shownArt]);
  const items = useMemo(() => getGalleryItems(shownPaint, shownArt), [shownPaint, shownArt]);
  const poster = getHeroPoster(shownPaint, shownArt);
  const sourceWidth = getConfiguration(shownPaint, shownArt).width || 848;
  const reset = () => { setPaint(defaultPaint); setArt(defaultArt); };
  return (
    <>
      <Header />
      <main>
        <Hero poster={poster} paint={paint} setPaint={setPaint} available={available} reset={reset} sourceWidth={sourceWidth} />
        <SequenceScene id="experience" frames={frames} poster={frames[0]} sourceWidth={sourceWidth} number="01" label="Exterior experience"
          title="A study in motion." description="Scroll to move around the exterior, from the front signature to the rear reveal." />
        <SequenceScene id="interior" frames={interiorFrames} poster={interiorFrame(171)} number="02" label="Interior experience"
          title="Precision in every detail." description="An immersive cockpit designed around the driver." interior />
        <Customize paint={paint} setPaint={setPaint} art={art} setArt={setArt} available={available} reset={reset} poster={poster} />
        <Performance />
        <DetailStory items={items} onOpen={setRequestedIndex} />
        <Gallery items={items} requestedIndex={requestedIndex} onRequestHandled={() => setRequestedIndex(null)} />
        <FinalSection poster={poster} />
      </main>
      <Footer />
    </>
  );
}
