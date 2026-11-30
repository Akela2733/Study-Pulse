import { useEffect, useRef, useState } from 'react';

const vertexShaderSource = `#version 300 es
in vec2 a_position;
out vec2 v_uv;

void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}`;

const fragmentShaderSource = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 outColor;

uniform vec2 u_resolution;
uniform vec2 u_pointer;
uniform float u_pointer_active;
uniform float u_time;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.5;
  mat2 rotation = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    value += noise(p) * amplitude;
    p = rotation * p * 2.0 + 13.7;
    amplitude *= 0.5;
  }
  return value;
}

void main() {
  float aspect = u_resolution.x / u_resolution.y;
  vec2 centered = (v_uv - 0.5) * vec2(aspect, 1.0);
  vec2 p = centered * 3.2;
  float time = u_time * 0.13;
  vec2 pointer = (u_pointer - 0.5) * vec2(aspect, 1.0);
  float pointerForce = exp(-dot(centered - pointer, centered - pointer) * 7.0) * u_pointer_active;

  float baseFlow = fbm(p + vec2(time, -time * 0.7));
  vec2 warp = vec2(
    fbm(p + vec2(baseFlow * 2.0, time * 0.4)),
    fbm(p + vec2(-time * 0.35, baseFlow * 2.0))
  );
  warp += normalize(centered - pointer + vec2(0.001)) * pointerForce * 0.38;

  float dye = fbm(p * 1.1 + warp * 2.4 + vec2(time * 0.5, -time * 0.32));
  float detail = fbm(p * 2.6 - warp * 1.7 - time * 0.22);
  float ink = smoothstep(0.34, 0.68, dye + detail * 0.16);
  float edge = 1.0 - smoothstep(0.22, 1.08, length(centered * vec2(0.68, 1.08)));
  float alpha = ink * edge * (0.4 + pointerForce * 0.18);

  vec3 deepBlue = vec3(0.16, 0.34, 0.92);
  vec3 cyan = vec3(0.18, 0.78, 0.92);
  vec3 violet = vec3(0.54, 0.42, 0.98);
  vec3 color = mix(deepBlue, cyan, smoothstep(0.35, 0.72, detail));
  color = mix(color, violet, smoothstep(0.57, 0.82, dye) * 0.55);
  outColor = vec4(color, alpha);
}`;

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) {
    console.error('Unable to allocate a shader for the StudyPulse hero visual.');
    return null;
  }

  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error(`Unable to compile the StudyPulse hero shader: ${gl.getShaderInfoLog(shader)}`);
    gl.deleteShader(shader);
    return null;
  }

  return shader;
}

export default function FluidInkField() {
  const canvasRef = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const hero = canvas?.closest('.sp-hero');
    const gl = canvas?.getContext('webgl2', {
      alpha: true,
      antialias: false,
      powerPreference: 'low-power',
      premultipliedAlpha: false,
    });

    if (!canvas || !hero) return undefined;
    if (!gl) {
      console.warn('WebGL2 is unavailable; using the StudyPulse hero visual fallback.');
      return undefined;
    }

    const vertexShader = compileShader(gl, gl.VERTEX_SHADER, vertexShaderSource);
    const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, fragmentShaderSource);
    if (!vertexShader || !fragmentShader) {
      if (vertexShader) gl.deleteShader(vertexShader);
      if (fragmentShader) gl.deleteShader(fragmentShader);
      return undefined;
    }

    const program = gl.createProgram();
    if (!program) {
      console.error('Unable to allocate a program for the StudyPulse hero visual.');
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
      return undefined;
    }

    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error(`Unable to link the StudyPulse hero visual: ${gl.getProgramInfoLog(program)}`);
      gl.deleteProgram(program);
      return undefined;
    }

    const buffer = gl.createBuffer();
    if (!buffer) {
      console.error('Unable to allocate a buffer for the StudyPulse hero visual.');
      gl.deleteProgram(program);
      return undefined;
    }

    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const positionLocation = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

    const resolutionLocation = gl.getUniformLocation(program, 'u_resolution');
    const pointerLocation = gl.getUniformLocation(program, 'u_pointer');
    const pointerActiveLocation = gl.getUniformLocation(program, 'u_pointer_active');
    const timeLocation = gl.getUniformLocation(program, 'u_time');
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let active = true;
    let visible = true;
    let frame = 0;
    let width = 0;
    let height = 0;
    let pixelRatio = 1;
    let pointerX = 0.5;
    let pointerY = 0.5;
    let pointerActive = 0;

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      const nextWidth = bounds.width;
      const nextHeight = bounds.height;
      const nextPixelRatio = Math.min(window.devicePixelRatio || 1, 1.25);
      if (!nextWidth || !nextHeight) return;
      if (nextWidth === width && nextHeight === height && nextPixelRatio === pixelRatio) return;

      width = nextWidth;
      height = nextHeight;
      pixelRatio = nextPixelRatio;
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(resolutionLocation, width, height);
    };

    const draw = (timestamp) => {
      frame = 0;
      if (!active || !visible) return;

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(timeLocation, motionPreference.matches ? 0 : timestamp * 0.001);
      gl.uniform2f(pointerLocation, pointerX, pointerY);
      gl.uniform1f(pointerActiveLocation, pointerActive);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (!motionPreference.matches) frame = window.requestAnimationFrame(draw);
    };

    const requestDraw = () => {
      if (active && visible && !frame) frame = window.requestAnimationFrame(draw);
    };
    const handlePointerMove = (event) => {
      const bounds = canvas.getBoundingClientRect();
      pointerX = (event.clientX - bounds.left) / bounds.width;
      pointerY = 1 - (event.clientY - bounds.top) / bounds.height;
      pointerActive = pointerX >= 0 && pointerX <= 1 && pointerY >= 0 && pointerY <= 1 ? 1 : 0;
    };
    const handlePointerLeave = () => {
      pointerActive = 0;
    };
    const handleVisibilityChange = () => {
      visible = document.visibilityState === 'visible';
      if (visible) requestDraw();
      else if (frame) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      }
    };
    const resizeObserver = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
        resize();
        requestDraw();
      })
      : null;
    const intersectionObserver = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) requestDraw();
        else if (frame) {
          window.cancelAnimationFrame(frame);
          frame = 0;
        }
      })
      : null;

    resize();
    setReady(true);
    requestDraw();
    resizeObserver?.observe(canvas);
    intersectionObserver?.observe(hero);
    hero.addEventListener('pointermove', handlePointerMove, { passive: true });
    hero.addEventListener('pointerleave', handlePointerLeave);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    if (!resizeObserver) window.addEventListener('resize', resize);

    return () => {
      active = false;
      if (frame) window.cancelAnimationFrame(frame);
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      hero.removeEventListener('pointermove', handlePointerMove);
      hero.removeEventListener('pointerleave', handlePointerLeave);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('resize', resize);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    };
  }, []);

  return (
    <div className="sp-fluid-ink-field" aria-hidden="true">
      {!ready && <span className="sp-fluid-ink-fallback" />}
      <canvas className="sp-fluid-ink-canvas" ref={canvasRef} />
    </div>
  );
}
