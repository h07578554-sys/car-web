import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, MoveHorizontal } from 'lucide-react';
import { effectiveFrameWidth, frameForDevice, responsiveSet } from './vehicle.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

// Keep decoding bounded and retain only the frames closest to the current position.
class FrameCache {
  constructor(urls, onFrame, compact, sourceWidth) {
    this.urls = urls;
    this.onFrame = onFrame;
    this.sourceWidth = sourceWidth;
    const decodedWidth = effectiveFrameWidth(sourceWidth);
    this.limit = decodedWidth > 1920 ? 4 : decodedWidth > 1280 ? 8 : compact ? 14 : 26;
    this.radius = decodedWidth > 1920 ? 1 : decodedWidth > 1280 ? 3 : compact ? 4 : 8;
    this.concurrency = decodedWidth > 1920 ? 2 : 4;
    this.loaded = new Map();
    this.pending = new Set();
    this.failed = new Set();
    this.target = 0;
    this.closed = false;
    this.active = true;
  }

  request(index) {
    this.target = index;
    this.pump();
  }

  pump() {
    if (this.closed || !this.active) return;
    const candidates = [this.target];
    for (let d = 1; d <= this.radius; d++) {
      candidates.push(this.target + d, this.target - d);
    }
    for (const index of candidates) {
      if (this.pending.size >= this.concurrency) break;
      if (index < 0 || index >= this.urls.length || this.loaded.has(index) ||
          this.pending.has(index) || this.failed.has(index)) continue;
      this.pending.add(index);
      const img = new Image();
      img.decoding = 'async';
      img.onload = async () => {
        try { await img.decode(); } catch { /* The loaded image remains drawable. */ }
        if (this.closed) return;
        this.pending.delete(index);
        if (!this.active) return;
        this.loaded.set(index, img);
        if (this.loaded.size > this.limit) {
          const farthest = [...this.loaded.keys()].sort(
            (a, b) => Math.abs(b - this.target) - Math.abs(a - this.target)
          )[0];
          this.loaded.delete(farthest);
        }
        this.onFrame();
        this.pump();
      };
      img.onerror = () => {
        this.pending.delete(index);
        this.failed.add(index);
        if (!this.closed) this.pump();
      };
      img.src = frameForDevice(this.urls[index], this.sourceWidth);
    }
  }

  nearest() {
    let best = null;
    for (const [index, image] of this.loaded) {
      if (!best || Math.abs(index - this.target) < Math.abs(best.index - this.target)) {
        best = { index, image };
      }
    }
    return best;
  }

  close() {
    this.closed = true;
    this.loaded.clear();
  }
}

export default function SequenceScene({ id, frames, poster, number, label, title, description, interior = false, sourceWidth = 848 }) {
  const trackRef = useRef(null);
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const progressRef = useRef(null);
  const countRef = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const track = trackRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) return undefined;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const compact = window.matchMedia('(max-width: 700px)').matches;
    let near = false;
    let scheduled = 0;
    let lastDrawn = -1;
    let painted = false;
    let alive = true;
    let width = 0;
    let height = 0;

    const schedule = () => {
      if (!scheduled && alive) scheduled = requestAnimationFrame(update);
    };

    const cache = new FrameCache(frames, schedule, compact, sourceWidth);

    function resize() {
      const rect = stage.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      const nextWidth = Math.max(1, Math.round(rect.width * ratio));
      const nextHeight = Math.max(1, Math.round(rect.height * ratio));
      if (nextWidth !== width || nextHeight !== height) {
        width = nextWidth;
        height = nextHeight;
        canvas.width = width;
        canvas.height = height;
        lastDrawn = -1;
        if (painted) { painted = false; setReady(false); }
      }
      schedule();
    }

    function update() {
      scheduled = 0;
      if (!near || reduced.matches) return;
      const rect = track.getBoundingClientRect();
      const header = document.querySelector('.site-header')?.offsetHeight || 0;
      const travel = Math.max(1, rect.height - stage.offsetHeight);
      const progress = clamp((header - rect.top) / travel, 0, 1);
      const target = Math.round(progress * (frames.length - 1));
      cache.request(target);
      const closest = cache.nearest();
      if (closest && closest.index !== lastDrawn && width && height) {
        const image = closest.image;
        const fit = width / height < 1.25 ? Math.min : Math.max;
        const scale = fit(width / image.naturalWidth, height / image.naturalHeight);
        const w = image.naturalWidth * scale;
        const h = image.naturalHeight * scale;
        context.fillStyle = '#08090b';
        context.fillRect(0, 0, width, height);
        context.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
        lastDrawn = closest.index;
        if (!painted) { painted = true; setReady(true); }
      }
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${progress})`;
      if (countRef.current) countRef.current.textContent = `${String(target + 1).padStart(3, '0')} / ${String(frames.length).padStart(3, '0')}`;
    }

    const observer = new IntersectionObserver(([entry]) => {
      const wasNear = near;
      near = entry.isIntersecting && entry.intersectionRatio >= 0.005;
      cache.active = near;
      if (near && !wasNear) {
        resize();
        sizeObserver.observe(stage);
        window.addEventListener('scroll', schedule, { passive: true });
        window.addEventListener('resize', schedule);
      } else if (!near && wasNear) {
        cache.loaded.clear();
        sizeObserver.disconnect();
        window.removeEventListener('scroll', schedule);
        window.removeEventListener('resize', schedule);
      }
    }, { rootMargin: '0px', threshold: 0.005 });
    observer.observe(track);
    const sizeObserver = new ResizeObserver(resize);
    reduced.addEventListener('change', schedule);

    return () => {
      alive = false;
      cache.close();
      observer.disconnect();
      sizeObserver.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      reduced.removeEventListener('change', schedule);
      cancelAnimationFrame(scheduled);
    };
  }, [frames, sourceWidth]);

  return (
    <section id={id} className={`scene-track ${interior ? 'scene-track--interior' : ''}`} ref={trackRef} aria-label={label}>
      <div className="scene-stage" ref={stageRef}>
        <img className="scene-poster" src={poster} srcSet={responsiveSet(poster, sourceWidth)} sizes="100vw" alt="" loading="lazy" />
        <canvas ref={canvasRef} className={`scene-canvas ${ready ? 'is-ready' : ''}`} aria-hidden="true" />
        <div className="scene-shade" />
        <div className="scene-topline">
          <span className="eyebrow"><span className="red-rule" /> {number} / {label}</span>
          <span className="scene-instruction"><MoveHorizontal size={15} /> Scroll to scrub</span>
        </div>
        <div className="scene-caption">
          <span className="eyebrow muted">VELOCITY X / {interior ? 'INTERIOR' : 'EXTERIOR'}</span>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        <div className="scene-progress" aria-hidden="true">
          <span ref={countRef}>001 / {String(frames.length).padStart(3, '0')}</span>
          <div className="progress-track"><i ref={progressRef} /></div>
          <ArrowDown size={16} />
        </div>
      </div>
    </section>
  );
}
