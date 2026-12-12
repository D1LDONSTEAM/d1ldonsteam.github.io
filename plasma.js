/* ==========================================================
   D1LDONS TEAM — plasma.js
   Volumetric Monochrome Plasma (WebGL2, 2-pass raymarched)
   Sculptural liquid-silver luminance model (100% pure B&W)
   DOM hooks: .sky container, #plasmaCanvas (canvas.sky-plasma),
              .sky.no-webgl graceful CSS fallback
   ========================================================== */
(function () {
  'use strict';

  function init() {
    /* ── Найти контейнер и canvas ── */
    var container = document.querySelector('.sky');
    var canvas = document.getElementById('plasmaCanvas') || document.querySelector('canvas.sky-plasma');
    if (!container) return;
    if (!canvas) {
      container.classList.add('no-webgl');
      return;
    }

    function activateFallback(reason) {
      container.classList.add('no-webgl');
      if (reason) console.warn('[plasma.js]', reason);
    }

    /* ── Режим паузы и конфигурация ── */
    var isPaused = !!(
      (window.D1L_DATA && window.D1L_DATA.PAUSE_MODE) ||
      window.D1L_PAUSE
    );

    var CFG = {
      speed:            isPaused ? 0.78 : 1.0,
      direction:        'reverse', // 'forward' | 'reverse' | 'pingpong'
      scale:            1.05,
      twist:            1.08,
      wave:             1.05,
      softness:         0.48,
      shine:            1.20,
      brightness:       1.08,
      grain:            0.024,
      quality:          0.75,
      mouseInteractive: true,
      intro:            true,
      fade:             0.0,
      opacity:          isPaused ? 0.76 : 0.80,
      paused:           false
    };

    /* Облегчённый режим для мобильных / saveData / явного класса .lite */
    var nav = navigator || {};
    var conn = nav.connection || {};
    var LITE = document.documentElement.classList.contains('lite') ||
      (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
      !!conn.saveData;
    if (LITE) CFG.quality = 0.55;

    var MAX_VOLUME_PIXELS = LITE ? 720000 : 1600000;
    var INTRO_SECONDS     = 0.95;
    var WAVE_TIME_PERIOD  = Math.PI * 1000; // exact integer cycles for 0.24x and 0.90x waves

    /* ── WebGL2 контекст ── */
    var gl = null;
    try {
      gl = canvas.getContext('webgl2', {
        alpha: true,
        premultipliedAlpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'high-performance'
      });
    } catch (e) {}

    if (!gl) {
      activateFallback('WebGL2 не поддерживается — включён CSS fallback');
      return;
    }

    /* ── Шейдеры (WebGL2 / GLSL ES 3.00) ── */
    var QUAD_VERTEX = [
      '#version 300 es',
      'in vec2 aPosition;',
      'void main() {',
      '  gl_Position = vec4(aPosition, 0.0, 1.0);',
      '}'
    ].join('\n');

    /* Pass 1: 3D volumetric raymarch -> encodes density (R), band (G), chroma (B) */
    var VOLUME = [
      '#version 300 es',
      'precision highp float;',
      'uniform vec2  uView;',
      'uniform vec2  uScale;',
      'uniform float uZoom;',
      'uniform float uTime;',
      'uniform float uTwist;',
      'uniform float uWave;',
      'uniform float uSharpness;',
      'uniform vec2  uOrbit;',
      'uniform float uDither;',
      'out vec4 outColor;',

      'float hash(vec2 p) {',
      '  p = fract(p * vec2(123.34, 456.21));',
      '  p += dot(p, p + 45.32);',
      '  return fract(p.x * p.y);',
      '}',

      'void main() {',
      '  vec2 c  = (gl_FragCoord.xy * uScale - 0.5 * uView) / uZoom;',
      '  vec3 rd = normalize(vec3(c, uView.y));',
      '  vec3 ro = vec3(0.0, 0.0, -4.0);',
      '  float cy = cos(uOrbit.x); float sy = sin(uOrbit.x);',
      '  float cx = cos(uOrbit.y); float sx = sin(uOrbit.y);',
      '  mat3 orbit = mat3(cy, 0.0, -sy,  0.0, 1.0, 0.0,  sy, 0.0, cy)',
      '             * mat3(1.0, 0.0, 0.0,  0.0, cx, sx,  0.0, -sx, cx);',
      '  ro = orbit * ro;',
      '  rd = orbit * rd;',

      '  float z = 0.0, density = 0.0, band = 0.0, chroma = 0.0;',
      '  for (int i = 0; i < 60; i++) {',
      '    vec3 p = ro + rd * z;',
      '    vec3 s = p;',
      '    float d = p.y - uTime;',
      '    p.x += uWave * (1.0 + p.y) * sin(d + p.x * 0.1) * cos(0.34 * d + p.x * 0.05);',
      '    vec2 q = p.xz *= mat2(cos(p.y * uTwist + vec4(0.0, 11.0, 33.0, 0.0) - uTime));',
      '    float shell = abs(sqrt(length(q * q)) - 0.25 * (5.0 + s.y)) / 3.0;',
      '    float stepLength = shell + 0.0008;',
      '    z += stepLength;',
      '    float phase  = s.y + p.z * 0.5 + s.z - length(s - p);',
      '    float weight = (1.0 + sin(phase + 8.0)) * exp(-shell * uSharpness) * stepLength;',
      '    density += weight;',
      '    band    += weight * (0.5 + 0.5 * sin(phase * 0.5 + 1.0));',
      '    chroma  += weight * (0.5 + 0.5 * cos(phase * 0.34 + s.y * 0.65 - uTime * 0.35));',
      '  }',

      '  vec3 encoded = sqrt(vec3(density, band, chroma) / (1.0 + vec3(density, band, chroma)));',
      '  vec3 ditherNoise = vec3(',
      '    hash(gl_FragCoord.xy),',
      '    hash(gl_FragCoord.yx + 17.0),',
      '    hash(gl_FragCoord.xy * 0.73 + 31.0)',
      '  ) - 0.5;',
      '  encoded = clamp(encoded + ditherNoise * uDither, 0.0, 1.0);',
      '  outColor = vec4(encoded, 1.0);',
      '}'
    ].join('\n');

    /* Pass 2: Sculptural pure-monochrome volumetric composite + cursor swirl & bloom */
    var COMPOSITE = [
      '#version 300 es',
      'precision highp float;',
      'uniform sampler2D uVolume;',
      'uniform vec2  uResolution;',
      'uniform float uGain;',
      'uniform float uShine;',
      'uniform float uPresence;',
      'uniform float uGrain;',
      'uniform float uFade;',
      'uniform float uOpacity;',
      'uniform float uTime;',
      'uniform vec3  uHeat;',
      'out vec4 outColor;',

      'float hash(vec2 p) {',
      '  p = fract(p * vec2(123.34, 456.21));',
      '  p += dot(p, p + 45.32);',
      '  return fract(p.x * p.y);',
      '}',

      'float smootherstep(float edge, float x) {',
      '  float t = clamp(x / max(edge, 0.0001), 0.0, 1.0);',
      '  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);',
      '}',

      'void main() {',
      '  vec2 safeRes = max(uResolution, vec2(1.0));',
      '  vec2 uv = gl_FragCoord.xy / safeRes;',

      /* Cursor heat & silky localized fluid swirl */
      '  vec2 aspect  = vec2(safeRes.x / safeRes.y, 1.0);',
      '  vec2 pOffset = (gl_FragCoord.xy - uHeat.xy) / safeRes.y;',
      '  float dist2  = dot(pOffset, pOffset);',
      '  float heat   = uHeat.z * exp(-dist2 / 0.065);',
      '  float halo   = uHeat.z * exp(-dist2 / 0.19);',

      '  float swirlAmt = heat * 0.22;',
      '  float cs = cos(swirlAmt);',
      '  float sn = sin(swirlAmt);',
      '  vec2 swirled = mat2(cs, -sn, sn, cs) * pOffset;',
      '  vec2 sampleUv = clamp(uv + (swirled - pOffset) / aspect * 0.35, 0.001, 0.999);',

      /* Decode 3-channel volumetric buffer: density (R), band (G), chroma phase (B) */
      '  vec3 encoded = clamp(texture(uVolume, sampleUv).rgb, 0.0, 0.9995);',
      '  encoded *= encoded;',
      '  vec3 volume = encoded / (1.0 - encoded);',

      '  float rawDensity = volume.r;',
      '  float density = rawDensity * uGain * uPresence * (1.0 + heat * 0.48);',
      '  float band    = clamp(volume.g / max(rawDensity, 0.00001), 0.0, 1.0);',
      '  float chroma  = clamp(volume.b / max(rawDensity, 0.00001), 0.0, 1.0);',

      /* Flowing liquid-silver lighting wave across the 3D shell */
      '  float wave = sin(',
      '    uv.x * 3.6 - uv.y * 2.1 + 0.35',
      '    + uTime * 0.24',
      '    + (chroma - 0.5) * 2.6',
      '    + (band - 0.5) * 1.7',
      '    + heat * 0.55',
      '  );',
      '  float shimmer = 0.5 + 0.5 * wave;',

      /* Sculptural graphite valleys -> liquid-silver midtones -> gleaming metallic crests */
      '  float ridge    = smoothstep(0.22, 0.80, band);',
      '  float contour  = smoothstep(0.25, 0.95, chroma);',
      '  float graphite = mix(0.14, 0.54, ridge) * mix(0.72, 1.18, contour);',
      '  float crest    = smoothstep(0.46, 0.82, band) * mix(0.38, 1.0, shimmer);',
      '  float albedo   = mix(graphite, 1.02, crest * 0.78);',

      /* Keep faint outer wisps grounded in dark charcoal rather than hazy gray */
      '  float wispAnchor = smoothstep(0.05, 0.52, density);',
      '  albedo *= mix(0.38, 1.0, wispAnchor);',

      /* Specular silver ridge shine, razor-sharp hot filaments & reactive cursor bloom */
      '  float filamentBase = smoothstep(0.48, 0.84, band * 0.68 + contour * 0.32);',
      '  float filamentMask = filamentBase * filamentBase * mix(0.55, 1.40, shimmer);',
      '  float specular     = (mix(0.28, 1.55, crest) + filamentMask * 1.9) * density * density * uShine;',
      '  float cursorPulse  = 0.86 + 0.14 * sin(uTime * 0.9);',
      '  float cursorBloom  = halo * (0.11 + rawDensity * 0.48) * uPresence * cursorPulse;',

      '  float lumHdr = albedo * density + specular + cursorBloom;',
      '  float level  = 1.0 - exp(-lumHdr);',
      '  float hot    = smoothstep(0.62, 1.75, lumHdr);',

      /* Preserve deep obsidian voids so white Hero typography stays razor-sharp */
      '  float voidCarve   = smoothstep(0.04, 0.34, level);',
      '  float shapedLevel = level * mix(0.09, 1.0, voidCarve);',

      '  float edge = uFade * 0.5;',
      '  float edgeMask = smootherstep(edge, uv.x) * smootherstep(edge, 1.0 - uv.x)',
      '                 * smootherstep(edge, uv.y) * smootherstep(edge, 1.0 - uv.y);',

      '  float grain = (hash(gl_FragCoord.xy + fract(mod(uTime, 100.0) * 7.31) * 113.0) - 0.5) * uGrain;',

      /* Sculptural monochrome tone curve: obsidian troughs, liquid silver body, chalk-white cores */
      '  float val = shapedLevel > 0.0 ? pow(shapedLevel, 0.64) : 0.0;',
      '  val = mix(val, smoothstep(0.03, 0.97, val), 0.34);',
      '  val = clamp(mix(val, 1.0, hot * shapedLevel * 0.70), 0.0, 1.0);',
      '  val = clamp(val + grain * shapedLevel, 0.0, 1.0);',

      /* Preserve crisp white filament peaks while keeping clean edge fade and alpha */
      '  float peakLift = hot * shapedLevel * (1.0 - uOpacity) * 0.55 * smoothstep(0.0, 0.15, uOpacity);',
      '  float mono = clamp((val * uOpacity + peakLift) * edgeMask, 0.0, 1.0);',

      '  outColor = vec4(vec3(mono), mono);',
      '}'
    ].join('\n');

    /* ── Компиляция шейдеров ── */
    function compileShader(type, src) {
      var s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.error('[plasma.js] shader error:', gl.getShaderInfoLog(s));
        gl.deleteShader(s);
        return null;
      }
      return s;
    }

    function linkProgram(fragSrc) {
      var vs = compileShader(gl.VERTEX_SHADER, QUAD_VERTEX);
      var fs = compileShader(gl.FRAGMENT_SHADER, fragSrc);
      var prog = gl.createProgram();
      if (!vs || !fs || !prog) {
        if (vs) gl.deleteShader(vs);
        if (fs) gl.deleteShader(fs);
        if (prog) gl.deleteProgram(prog);
        return null;
      }
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.bindAttribLocation(prog, 0, 'aPosition');
      gl.linkProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        console.error('[plasma.js] link error:', gl.getProgramInfoLog(prog));
        gl.deleteProgram(prog);
        return null;
      }
      var uniforms = {};
      var n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
      for (var i = 0; i < n; i++) {
        var info = gl.getActiveUniform(prog, i);
        if (info) uniforms[info.name] = gl.getUniformLocation(prog, info.name);
      }
      return { program: prog, uniforms: uniforms };
    }

    var floatTargets = !!(
      gl.getExtension('EXT_color_buffer_float') ||
      gl.getExtension('EXT_color_buffer_half_float')
    );
    var volumeProg    = linkProgram(VOLUME);
    var compositeProg = linkProgram(COMPOSITE);
    if (!volumeProg || !compositeProg) {
      activateFallback('Ошибка компиляции шейдеров — включён CSS fallback');
      return;
    }

    /* ── VAO + полноэкранный треугольник ── */
    var vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    /* ── Framebuffer для volume-прохода ── */
    var fbTexture   = gl.createTexture();
    var framebuffer = gl.createFramebuffer();
    var fbTarget    = { width: 0, height: 0 };

    function sizeTarget(w, h) {
      if (fbTarget.width === w && fbTarget.height === h) return true;
      fbTarget.width  = w;
      fbTarget.height = h;
      gl.bindTexture(gl.TEXTURE_2D, fbTexture);
      if (floatTargets) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      } else {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      }
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fbTexture, 0);
      if (floatTargets && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        floatTargets = false;
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      }
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        contextLost = true;
        activateFallback('Не удалось инициализировать FBO — включён CSS fallback');
        return false;
      }
      return true;
    }

    /* ── Состояние анимации и орбиты ── */
    var reduceMotion = !!(
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
    var view    = { width: 1, height: 1, volW: 1, volH: 1 };
    var pointer = { x: 0, y: 0, inside: false };
    var state   = {
      clock:    0,
      intro:    (CFG.intro && !reduceMotion) ? 0.18 : 1,
      yaw:      0,
      pitch:    0,
      yawVel:   0,
      pitchVel: 0,
      heat:     0,
      heatX:    0,
      heatY:    0
    };
    var rafId = 0, last = 0, visible = true, contextLost = false;

    function timeOf() {
      var t = state.clock * 0.4;
      if (CFG.direction === 'reverse') return -t;
      if (CFG.direction !== 'pingpong') return t;
      var span = 10;
      var seg  = (state.clock % span) / span;
      var ease = seg * seg * (3 - 2 * seg);
      return (Math.floor(state.clock / span) % 2 === 0 ? ease : 1 - ease) * span * 0.4;
    }

    /* ── Двухпроходный рендер ── */
    function render() {
      if (contextLost) return;
      var presence = state.intro * state.intro * (3 - 2 * state.intro);

      gl.bindVertexArray(vao);
      if (!sizeTarget(view.volW, view.volH)) return;

      /* — Pass 1: Volume — */
      var vU = volumeProg.uniforms;
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.viewport(0, 0, fbTarget.width, fbTarget.height);
      gl.useProgram(volumeProg.program);
      gl.uniform2f(vU.uView,      view.width, view.height);
      gl.uniform2f(vU.uScale,     view.width / fbTarget.width, view.height / fbTarget.height);
      gl.uniform1f(vU.uZoom,      CFG.scale);
      gl.uniform1f(vU.uTime,      timeOf() + (1 - presence) * 1.4);
      gl.uniform1f(vU.uTwist,     CFG.twist);
      gl.uniform1f(vU.uWave,      0.4 * CFG.wave);
      gl.uniform1f(vU.uSharpness, 100 - CFG.softness * 90);
      gl.uniform2f(vU.uOrbit,     state.yaw, state.pitch);
      gl.uniform1f(vU.uDither,    floatTargets ? 0 : 1 / 255);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      /* — Pass 2: Composite — */
      var cU = compositeProg.uniforms;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(compositeProg.program);
      gl.uniform2f(cU.uResolution, canvas.width, canvas.height);
      gl.uniform1f(cU.uGain,       5.4 * CFG.brightness);
      gl.uniform1f(cU.uShine,      0.060 * CFG.shine);
      gl.uniform1f(cU.uPresence,   presence);
      gl.uniform1f(cU.uGrain,      CFG.grain);
      gl.uniform1f(cU.uFade,       CFG.fade);
      gl.uniform1f(cU.uOpacity,    CFG.opacity);
      gl.uniform1f(cU.uTime,       state.clock % WAVE_TIME_PERIOD);
      gl.uniform3f(
        cU.uHeat,
        (state.heatX * canvas.width) / view.width,
        ((view.height - state.heatY) * canvas.height) / view.height,
        state.heat
      );
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fbTexture);
      gl.uniform1i(cU.uVolume, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    /* ── Анимационный цикл ── */
    function wake() {
      if (!contextLost && !rafId && visible && !document.hidden) {
        rafId = requestAnimationFrame(frame);
      }
    }

    function frame(now) {
      rafId = 0;
      if (contextLost || !visible || document.hidden) return;

      var dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;

      if (!CFG.paused && !reduceMotion) state.clock += dt * CFG.speed;

      if (!CFG.intro || reduceMotion) {
        state.intro = 1;
      } else if (state.intro < 1) {
        state.intro = Math.min(1, state.intro + dt / INTRO_SECONDS);
      }

      var engaged   = CFG.mouseInteractive && pointer.inside && !reduceMotion;
      var goalYaw   = engaged ? (pointer.x / view.width  - 0.5) * 0.9  : 0;
      var goalPitch = engaged ? (pointer.y / view.height - 0.5) * 0.18 : 0;

      state.yawVel   += (40 * (goalYaw   - state.yaw)   - 11 * state.yawVel)   * dt;
      state.pitchVel += (40 * (goalPitch - state.pitch) - 11 * state.pitchVel) * dt;
      state.yaw   += state.yawVel   * dt;
      state.pitch += state.pitchVel * dt;

      state.heat  += ((engaged ? 1 : 0) - state.heat) * (1 - Math.exp(-dt * (engaged ? 4.5 : 2.2)));
      state.heatX += (pointer.x - state.heatX) * (1 - Math.exp(-dt * 9));
      state.heatY += (pointer.y - state.heatY) * (1 - Math.exp(-dt * 9));

      render();

      var settling = state.intro < 1
        || Math.abs(goalYaw - state.yaw) > 0.0005
        || Math.abs(state.yawVel) > 0.0005
        || Math.abs(goalPitch - state.pitch) > 0.0005
        || Math.abs(state.pitchVel) > 0.0005
        || Math.abs((engaged ? 1 : 0) - state.heat) > 0.002;

      if ((!CFG.paused && !reduceMotion) || settling) {
        rafId = requestAnimationFrame(frame);
      } else {
        last = 0;
      }
    }

    /* ── Resize ── */
    function resize() {
      var w     = Math.max(1, container.clientWidth);
      var h     = Math.max(1, container.clientHeight);
      var ratio = Math.min(window.devicePixelRatio || 1, LITE ? 1 : 2);
      view.width    = w;
      view.height   = h;
      canvas.width  = Math.max(1, Math.round(w * ratio));
      canvas.height = Math.max(1, Math.round(h * ratio));

      var sc = CFG.quality;
      if (w * h * sc * sc > MAX_VOLUME_PIXELS) {
        sc = Math.sqrt(MAX_VOLUME_PIXELS / (w * h));
      }
      view.volW = Math.max(1, Math.round(w * sc));
      view.volH = Math.max(1, Math.round(h * sc));

      render();
      wake();
    }

    /* ── События ── */
    canvas.addEventListener('webglcontextlost', function () {
      contextLost = true;
      activateFallback('WebGL2 контекст потерян — включён CSS fallback');
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    });

    if (CFG.mouseInteractive && !reduceMotion) {
      window.addEventListener('pointermove', function (e) {
        var rect = container.getBoundingClientRect();
        pointer.x = e.clientX - rect.left;
        pointer.y = e.clientY - rect.top;
        pointer.inside = pointer.x >= 0 && pointer.y >= 0
                      && pointer.x <= rect.width && pointer.y <= rect.height;
        if (pointer.inside && state.heat < 0.01) {
          state.heatX = pointer.x;
          state.heatY = pointer.y;
        }
        wake();
      }, { passive: true });

      document.documentElement.addEventListener('pointerleave', function () {
        pointer.inside = false;
        wake();
      });
    }

    document.addEventListener('visibilitychange', function () {
      last = 0;
      wake();
    });

    if ('ResizeObserver' in window) {
      new ResizeObserver(resize).observe(container);
    } else {
      window.addEventListener('resize', resize);
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries.some(function (e) { return e.isIntersecting; });
        if (visible) {
          last = 0;
          wake();
        }
      }).observe(container);
    }

    container.classList.remove('no-webgl');
    resize();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
