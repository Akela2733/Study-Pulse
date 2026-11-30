import { useEffect, useRef, useState } from 'react';

const SAMPLE_SIZE = 144;
const SAMPLE_STEP = 2;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

function createParticles(image) {
  const sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = SAMPLE_SIZE;
  sampleCanvas.height = SAMPLE_SIZE;
  const sampleContext = sampleCanvas.getContext('2d', { willReadFrequently: true });

  if (!sampleContext) {
    console.error('Unable to create a canvas context for the StudyPulse particle image.');
    return [];
  }

  const imageScale = Math.min(
    SAMPLE_SIZE / image.naturalWidth,
    SAMPLE_SIZE / image.naturalHeight,
  );
  const imageWidth = image.naturalWidth * imageScale;
  const imageHeight = image.naturalHeight * imageScale;
  sampleContext.drawImage(
    image,
    (SAMPLE_SIZE - imageWidth) / 2,
    (SAMPLE_SIZE - imageHeight) / 2,
    imageWidth,
    imageHeight,
  );

  const pixels = sampleContext.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE).data;
  const particles = [];

  for (let y = 0; y < SAMPLE_SIZE; y += SAMPLE_STEP) {
    for (let x = 0; x < SAMPLE_SIZE; x += SAMPLE_STEP) {
      const pixel = (y * SAMPLE_SIZE + x) * 4;
      const alpha = pixels[pixel + 3] / 255;
      if (alpha < 0.14) continue;

      particles.push({
        u: (x + 0.5) / SAMPLE_SIZE - 0.5,
        v: (y + 0.5) / SAMPLE_SIZE - 0.5,
        color: `rgb(${pixels[pixel]}, ${pixels[pixel + 1]}, ${pixels[pixel + 2]})`,
        alpha,
        phase: Math.random() * Math.PI * 2,
        speed: 0.7 + Math.random() * 0.35,
        scatterX: Math.random(),
        scatterY: Math.random(),
      });
    }
  }

  particles.forEach((particle, index) => {
    const latitude = 1 - 2 * (index + 0.5) / particles.length;
    const ringRadius = Math.sqrt(Math.max(0, 1 - latitude * latitude));
    const angle = index * GOLDEN_ANGLE;

    particle.sphereX = Math.cos(angle) * ringRadius;
    particle.sphereY = latitude;
    particle.sphereZ = Math.sin(angle) * ringRadius;
  });

  return particles;
}

function smoothStep(value) {
  const amount = Math.min(1, Math.max(0, value));
  return amount * amount * (3 - 2 * amount);
}

export default function StudyPulseParticleVisual({
  imageSrc,
  intro = false,
  introExiting = false,
  onIntroComplete,
  onIntroDismiss,
}) {
  const canvasRef = useRef(null);
  const targetRef = useRef(0);
  const pressedRef = useRef(false);
  const [held, setHeld] = useState(false);
  const [ready, setReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const setGlobeTarget = (pressed) => {
    pressedRef.current = pressed;
    targetRef.current = pressed ? 1 : 0;
    setHeld(pressed);
  };

  const handlePointerDown = (event) => {
    if (!ready || reducedMotion || intro) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setGlobeTarget(true);
  };

  const handleKeyDown = (event) => {
    if ((event.key === ' ' || event.key === 'Enter') && !event.repeat && ready && !reducedMotion) {
      event.preventDefault();
      setGlobeTarget(true);
    }
  };

  const handleKeyUp = (event) => {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      setGlobeTarget(false);
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const control = canvas?.parentElement;
    if (!canvas || !control) return undefined;

    const context = canvas.getContext('2d');
    if (!context) {
      console.error('Unable to create the StudyPulse particle canvas.');
      if (intro) onIntroComplete?.();
      return undefined;
    }

    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const shouldReduceMotion = motionPreference.matches;
    setReducedMotion(shouldReduceMotion);

    let active = true;
    let visible = true;
    let frame = 0;
    let initialMorphTimer = 0;
    let resizeObserver;
    let intersectionObserver;
    let width = 0;
    let height = 0;
    let pixelRatio = 1;
    let particles = [];
    let morph = intro ? 0 : shouldReduceMotion ? 0 : 1;
    let scattering = false;
    let scatter = 0;
    let velocity = 0;
    let previousTime = 0;

    const image = new Image();

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      const nextWidth = bounds.width;
      const nextHeight = bounds.height;
      const nextPixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      if (!nextWidth || !nextHeight) return;
      if (nextWidth === width && nextHeight === height && nextPixelRatio === pixelRatio) return;

      width = nextWidth;
      height = nextHeight;
      pixelRatio = nextPixelRatio;
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };

    const draw = (timestamp) => {
      if (!active || !visible || !particles.length) {
        frame = 0;
        return;
      }

      const delta = previousTime
        ? Math.min((timestamp - previousTime) / 1000, 0.05)
        : 1 / 60;
      previousTime = timestamp;

      if (!shouldReduceMotion) {
        const acceleration = (targetRef.current - morph) * 90;
        velocity = (velocity + acceleration * delta) * Math.exp(-16 * delta);
        morph = Math.min(1, Math.max(0, morph + velocity * delta));
        if (scattering) scatter = Math.min(1, scatter + delta * 0.9);
      }

      context.clearRect(0, 0, width, height);
      const easedMorph = smoothStep(morph);
      const easedScatter = smoothStep(scatter);
      const centerX = width / 2;
      const centerY = height / 2;
      const imageScale = Math.min(
        width * 0.86 / image.naturalWidth,
        height * 0.86 / image.naturalHeight,
      );
      const imageWidth = image.naturalWidth * imageScale;
      const imageHeight = image.naturalHeight * imageScale;
      const globeRadius = Math.min(width, height) * 0.34;
      const rotation = shouldReduceMotion ? 0 : timestamp * 0.00016;
      const rotationCos = Math.cos(rotation);
      const rotationSin = Math.sin(rotation);
      const particleRadius = Math.max(0.75, Math.min(1.65, Math.min(width, height) / 300));

      for (const particle of particles) {
        const sphereX = particle.sphereX * rotationCos + particle.sphereZ * rotationSin;
        const sphereZ = -particle.sphereX * rotationSin + particle.sphereZ * rotationCos;
        const perspective = 1 + sphereZ * 0.12;
        const imageX = centerX + particle.u * imageWidth;
        const imageY = centerY + particle.v * imageHeight;
        const globeX = centerX + sphereX * globeRadius * perspective;
        const globeY = centerY + particle.sphereY * globeRadius * perspective;
        const driftX = Math.sin(timestamp * 0.001 * particle.speed + particle.phase) * easedMorph;
        const driftY = Math.cos(timestamp * 0.0008 * particle.speed + particle.phase) * easedMorph;
        const x = imageX + (globeX - imageX) * easedMorph + driftX;
        const y = imageY + (globeY - imageY) * easedMorph + driftY;
        const dispersedX = x + (width * particle.scatterX - x) * easedScatter;
        const dispersedY = y + (height * particle.scatterY - y) * easedScatter;

        context.globalAlpha = particle.alpha
          * (0.7 + 0.3 * ((sphereZ + 1) / 2))
          * (1 - smoothStep((scatter - 0.78) / 0.22));
        context.fillStyle = particle.color;
        context.beginPath();
        context.arc(dispersedX, dispersedY, particleRadius, 0, Math.PI * 2);
        context.fill();
      }

      const imageOpacity = 1 - smoothStep(morph / 0.12);
      if (imageOpacity > 0) {
        context.globalAlpha = imageOpacity;
        context.drawImage(
          image,
          centerX - imageWidth / 2,
          centerY - imageHeight / 2,
          imageWidth,
          imageHeight,
        );
      }
      context.globalAlpha = 1;

      if (!shouldReduceMotion) frame = window.requestAnimationFrame(draw);
      else frame = 0;
    };

    const requestDraw = () => {
      if (active && visible && !frame) frame = window.requestAnimationFrame(draw);
    };

    image.onload = () => {
      if (!active) return;
      particles = createParticles(image);
      if (!particles.length) {
        console.error('The StudyPulse particle image did not contain any visible pixels.');
        if (intro) onIntroComplete?.();
        return;
      }

      resize();
      targetRef.current = intro ? 1 : shouldReduceMotion ? 0 : 1;
      setReady(true);
      requestDraw();

      if (intro) {
        initialMorphTimer = window.setTimeout(() => {
          if (!active) return;
          scattering = true;
          initialMorphTimer = window.setTimeout(() => {
            if (active) onIntroComplete?.();
          }, 1700);
        }, 1000);
      } else if (!shouldReduceMotion) {
        initialMorphTimer = window.setTimeout(() => {
          if (active && !pressedRef.current) targetRef.current = 0;
        }, 700);
      }
    };
    image.onerror = () => {
      console.error(`Unable to load the StudyPulse particle image: ${imageSrc}`);
      if (intro) onIntroComplete?.();
    };
    image.src = imageSrc;

    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        resize();
        if (shouldReduceMotion) requestDraw();
      });
      resizeObserver.observe(control);
    } else {
      window.addEventListener('resize', resize);
    }

    if (typeof IntersectionObserver !== 'undefined') {
      intersectionObserver = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) requestDraw();
        else if (frame) {
          window.cancelAnimationFrame(frame);
          frame = 0;
        }
      });
      intersectionObserver.observe(control);
    }

    return () => {
      active = false;
      if (frame) window.cancelAnimationFrame(frame);
      if (initialMorphTimer) window.clearTimeout(initialMorphTimer);
      if (resizeObserver) resizeObserver.disconnect();
      if (intersectionObserver) intersectionObserver.disconnect();
      window.removeEventListener('resize', resize);
      image.onload = null;
      image.onerror = null;
    };
  }, [imageSrc, intro, onIntroComplete]);

  return (
    <div
      className={`sp-particle-stage${intro ? ' is-intro' : ''}${introExiting ? ' is-intro-exiting' : ''}`}
      role={intro ? 'status' : undefined}
      aria-label={intro ? 'Loading StudyPulse' : undefined}
      onTransitionEnd={(event) => {
        if (intro && event.target === event.currentTarget && event.propertyName === 'opacity') {
          onIntroDismiss?.();
        }
      }}
    >
      <button
        className={`sp-particle-control${ready ? ' is-ready' : ''}`}
        type="button"
        aria-label={intro ? undefined : 'Press and hold to form a StudyPulse particle globe'}
        aria-pressed={held}
        disabled={!ready || reducedMotion || intro}
        aria-hidden={intro || undefined}
        onPointerDown={handlePointerDown}
        onPointerUp={() => setGlobeTarget(false)}
        onPointerCancel={() => setGlobeTarget(false)}
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
        onBlur={() => setGlobeTarget(false)}
      >
        <img className="sp-particle-fallback" src={imageSrc} alt="" draggable="false" />
        <canvas className="sp-particle-canvas" ref={canvasRef} aria-hidden="true" />
      </button>
      {!intro && !reducedMotion && <span className="sp-particle-hint">Hold to form a globe</span>}
    </div>
  );
}
