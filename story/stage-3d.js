/* ==========================================================
   D1LDONS TEAM — story/stage-3d.js
   Real Blender 5.3.1 GLB 3D Stage (Three.js WebGL)
   • Loads assets/d1l_artifact.glb (10 named sub-meshes, 2720 tris)
   • Separate vertical Mobile (393x852) and Desktop (1512x945) camera rigs
   • Driven directly by GSAP + ScrollTrigger scrub via window.D1L_STAGE.rig
   • Lightweight mobile GPU budget (capped DPR, no shadow maps, visibility pause)
   ========================================================== */
import * as THREE from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
import { RoomEnvironment } from './vendor/environments/RoomEnvironment.js';

const mode = document.documentElement.dataset.mode === 'desktop' ? 'desktop' : 'mobile';
const isMobile = mode === 'mobile';

const canvas = document.getElementById('stage3d');
const stageWrap = document.getElementById('stageWrap');

// Mutable rig state directly tweened by GSAP + ScrollTrigger scrub
const rig = isMobile
  ? {
      rootX: 0.0,
      rootY: 1.08,
      rootZ: 0.0,
      rootRotX: 0.34,
      rootRotY: -0.26,
      rootRotZ: 0.12,
      rootScale: 0.82,
      camX: 0.0,
      camY: 0.12,
      camZ: 7.75,
      camFov: 44,
      outerRotX: 0.0,
      outerRotZ: 0.0,
      outerScale: 1.0,
      innerRotX: 0.58,
      innerRotY: -0.34,
      innerRotZ: 0.0,
      innerScale: 1.0,
      coreY: 0.0,
      coreZ: 0.0,
      coreScale: 1.0,
      pinsScale: 1.0,
      shardSpread: 1.0,
      shardTriad: 0.0,
      shardZ: 0.0,
      squadAngle: 0.0,
      activeShard: -1,
      signalPulse: 1.0,
      lightAngle: 0.0,
      veilAlpha: 0.24
    }
  : {
      rootX: 1.28,
      rootY: 0.08,
      rootZ: 0.0,
      rootRotX: 0.32,
      rootRotY: -0.34,
      rootRotZ: 0.12,
      rootScale: 1.06,
      camX: 0.0,
      camY: 0.05,
      camZ: 5.75,
      camFov: 36,
      outerRotX: 0.0,
      outerRotZ: 0.0,
      outerScale: 1.0,
      innerRotX: 0.58,
      innerRotY: -0.34,
      innerRotZ: 0.0,
      innerScale: 1.0,
      coreY: 0.0,
      coreZ: 0.0,
      coreScale: 1.0,
      pinsScale: 1.0,
      shardSpread: 1.0,
      shardTriad: 0.0,
      shardZ: 0.0,
      squadAngle: 0.0,
      activeShard: -1,
      signalPulse: 1.0,
      lightAngle: 0.0,
      veilAlpha: 0.20
    };

const stageAPI = {
  mode,
  rig,
  ready: false,
  failed: false,
  modelLoaded: false,
  meshNames: [],
  setRosterFocus(idx) {
    rig.activeShard = idx;
    if (window.gsap) {
      window.gsap.to(rig, {
        squadAngle: idx * (Math.PI / 2),
        duration: 0.75,
        ease: 'power3.out',
        overwrite: 'auto'
      });
    } else {
      rig.squadAngle = idx * (Math.PI / 2);
    }
  },
  getSnapshot() {
    return {
      ready: stageAPI.ready,
      modelLoaded: stageAPI.modelLoaded,
      failed: stageAPI.failed,
      meshCount: stageAPI.meshNames.length,
      rootX: +rig.rootX.toFixed(3),
      rootY: +rig.rootY.toFixed(3),
      rootZ: +rig.rootZ.toFixed(3),
      rootRotX: +rig.rootRotX.toFixed(3),
      rootRotY: +rig.rootRotY.toFixed(3),
      rootScale: +rig.rootScale.toFixed(3),
      outerScale: +rig.outerScale.toFixed(3),
      shardSpread: +rig.shardSpread.toFixed(3),
      camZ: +rig.camZ.toFixed(3)
    };
  }
};

window.D1L_STAGE = stageAPI;

function markFallback(reason) {
  stageAPI.failed = true;
  if (stageWrap) stageWrap.classList.add('is-fallback');
  if (reason) console.warn('[stage-3d]', reason);
}

if (!canvas) {
  markFallback('Canvas #stage3d not found');
} else {
  let renderer = null;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
      stencil: false,
      depth: true
    });
  } catch (err) {
    markFallback('WebGL init failed: ' + err.message);
  }

  if (renderer) {
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = isMobile ? 1.18 : 1.24;
    renderer.shadowMap.enabled = false;

    const scene = new THREE.Scene();

    // Lightweight monochrome Studio PMREM for crisp liquid-chrome & obsidian reflections
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new RoomEnvironment();
      const envRT = pmrem.fromScene(envScene, 0.04);
      scene.environment = envRT.texture;
      scene.environmentIntensity = isMobile ? 0.62 : 0.72;
      pmrem.dispose();
    } catch (e) {
      // Non-fatal; directional rig still lights the sculpture cleanly
    }

    const camera = new THREE.PerspectiveCamera(rig.camFov, 1, 0.1, 60);
    camera.position.set(rig.camX, rig.camY, rig.camZ);

    // High-contrast monochrome chiaroscuro lighting rig
    const ambient = new THREE.AmbientLight(0xd8dde6, 0.28);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.8);
    keyLight.position.set(4.5, 5.2, 4.0);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xeef2fa, 2.2);
    rimLight.position.set(-4.2, 2.4, -4.6);
    scene.add(rimLight);

    const underFill = new THREE.PointLight(0xb8c0cc, 1.15, 16);
    underFill.position.set(0, -3.2, 2.8);
    scene.add(underFill);

    // Subtle monochrome atmospheric telemetry dust (single draw call)
    const particleCount = isMobile ? 84 : 168;
    const pPos = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const radius = 2.4 + Math.random() * 5.2;
      const theta = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * 9.5;
      pPos[i * 3] = Math.cos(theta) * radius;
      pPos[i * 3 + 1] = y;
      pPos[i * 3 + 2] = Math.sin(theta) * radius - 1.4;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xd9dce2,
      size: isMobile ? 0.032 : 0.028,
      transparent: true,
      opacity: 0.42,
      depthWrite: false
    });
    const dustField = new THREE.Points(pGeo, pMat);
    scene.add(dustField);

    // Container for the Blender GLB sculpture
    const pivot = new THREE.Group();
    scene.add(pivot);

    const parts = {
      root: null,
      core: null,
      signal: null,
      cage: null,
      armors: [],
      outer: null,
      inner: null,
      pins: null,
      shards: []
    };
    const shardBasePos = [];

    // Load sleek dark-obsidian Mk.I GLB (with native zero-clipping concentric radii)
    const loader = new GLTFLoader();
    loader.load(
      './assets/d1l_artifact.glb?v=4',
      (gltf) => {
        const model = gltf.scene;
        parts.root = model;

        model.traverse((obj) => {
          if (obj.name) stageAPI.meshNames.push(obj.name);
          if (obj.isMesh && obj.material) {
            if (obj.name === 'Core_Monolith') {
              obj.material.color.setHex(0x090a0c);
              obj.material.metalness = 0.72;
              obj.material.roughness = 0.20;
            } else if (obj.name === 'Core_Armor_Ribs') {
              obj.material.color.setHex(0xbcc2cc);
              obj.material.metalness = 0.96;
              obj.material.roughness = 0.16;
            } else if (obj.name === 'Core_Signal_Band') {
              obj.material.color.setHex(0xf5f7fa);
              obj.material.emissive.setHex(0xffffff);
              obj.material.emissiveIntensity = 1.75;
            } else if (obj.name === 'Outer_Azimuth_Ring') {
              obj.material.color.setHex(0x4c5058);
              obj.material.metalness = 0.94;
              obj.material.roughness = 0.18;
            } else if (obj.name === 'Inner_Gyro_Ring') {
              obj.material.color.setHex(0xeef1f6);
              obj.material.metalness = 1.0;
              obj.material.roughness = 0.08;
            } else if (obj.name === 'Sight_Axis_Pins') {
              obj.material.color.setHex(0xf4f6fa);
              obj.material.emissive.setHex(0xe8ecf2);
              obj.material.emissiveIntensity = 0.95;
            } else if (obj.name.startsWith('Shard_')) {
              obj.material.metalness = 0.94;
              obj.material.roughness = 0.15;
              obj.material.emissive = new THREE.Color(0x111216);
              obj.material.emissiveIntensity = 0.0;
            }
          }
        });

        parts.core = model.getObjectByName('Core_Monolith') || null;
        parts.signal = model.getObjectByName('Core_Signal_Band') || null;
        parts.outer = model.getObjectByName('Outer_Azimuth_Ring') || null;
        parts.inner = model.getObjectByName('Inner_Gyro_Ring') || null;
        parts.pins = model.getObjectByName('Sight_Axis_Pins') || null;

        ['Shard_1', 'Shard_2', 'Shard_3', 'Shard_4'].forEach((name) => {
          const sh = model.getObjectByName(name);
          if (sh) {
            parts.shards.push(sh);
            shardBasePos.push(sh.position.clone());
          }
        });

        pivot.add(model);
        stageAPI.modelLoaded = true;
        stageAPI.ready = true;
        if (stageWrap) stageWrap.classList.add('is-ready');
        window.dispatchEvent(new CustomEvent('d1l:stage-ready'));
      },
      undefined,
      (err) => {
        markFallback('GLB load failed: ' + (err && err.message ? err.message : String(err)));
      }
    );

    // Viewport sizing — immune to iOS Safari dynamic address-bar micro-jumps & adapts to any screen aspect
    let lastW = 0;
    let lastH = 0;
    let aspectScaleZ = 1.0;
    function resize(force) {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      if (!force && isMobile && w === lastW && Math.abs(h - lastH) < 120) return;
      lastW = w;
      lastH = h;
      const maxDpr = isMobile ? 1.5 : 2.0;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
      renderer.setSize(w, h, false);
      const aspect = w / h;
      camera.aspect = aspect;
      // Keep 3D artifact comfortably framed on ultra-narrow (320px) and ultrawide (21:9) screens
      aspectScaleZ = isMobile
        ? Math.max(0.88, Math.min(1.22, (393 / 852) / Math.max(0.35, aspect)))
        : Math.max(0.92, Math.min(1.18, (1512 / 945) / Math.max(1.0, aspect)));
      camera.fov = rig.camFov;
      camera.updateProjectionMatrix();
    }
    resize(true);
    window.addEventListener('resize', () => resize(false), { passive: true });
    window.addEventListener('orientationchange', () => setTimeout(() => resize(true), 120));

    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      markFallback('WebGL context lost');
    });

    // Subtle pointer tilt ONLY on fine desktop pointers (touch uses scroll/swipe/tap)
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    if (!isMobile && window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
      window.addEventListener(
        'pointermove',
        (e) => {
          pointer.tx = (e.clientX / window.innerWidth - 0.5) * 0.24;
          pointer.ty = (e.clientY / window.innerHeight - 0.5) * 0.16;
        },
        { passive: true }
      );
    }

    const veilEl = document.getElementById('stageVeil');
    let rafId = 0;
    let t = 0;
    let prevNow = performance.now();

    function renderLoop(now) {
      rafId = 0;
      if (document.hidden || stageAPI.failed) return;

      const dt = Math.min(0.05, (now - prevNow) / 1000);
      prevNow = now;
      t += dt;

      // Smooth desktop pointer ease
      pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 4.5);
      pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 4.5);

      // Update camera from scrubbed GSAP rig
      if (Math.abs(camera.fov - rig.camFov) > 0.05) {
        camera.fov = rig.camFov;
        camera.updateProjectionMatrix();
      }
      camera.position.set(
        rig.camX + pointer.x * 0.45,
        rig.camY - pointer.y * 0.35,
        rig.camZ * aspectScaleZ
      );
      camera.lookAt(rig.camX * 0.35, rig.camY * 0.35, 0);

      // Dynamic monochrome lighting sweep tied to scroll
      const la = rig.lightAngle + t * 0.12;
      keyLight.position.set(Math.cos(la) * 5.2, 4.6 + Math.sin(la * 0.7) * 1.1, Math.sin(la) * 4.6 + 2.5);
      rimLight.position.set(-Math.cos(la) * 4.6, 2.2, -Math.sin(la) * 4.2 - 2.0);

      // Update dust depth parallax
      dustField.rotation.y = t * 0.025 + rig.rootRotY * 0.22;
      dustField.position.y = -rig.rootY * 0.45;

      // Update Blender Mk.II artifact hierarchy (native non-intersecting concentric radii baked in Blender!)
      const breathe = Math.sin(t * 1.15) * 0.055;
      pivot.position.set(rig.rootX, rig.rootY + breathe, rig.rootZ);
      pivot.rotation.set(
        rig.rootRotX + pointer.y * 0.55,
        rig.rootRotY + t * 0.12 + pointer.x * 0.65,
        rig.rootRotZ
      );
      pivot.scale.setScalar(rig.rootScale);

      if (parts.core) {
        parts.core.position.set(0, rig.coreY * 0.5, rig.coreZ);
        parts.core.scale.setScalar(rig.coreScale);
        parts.core.rotation.y = -t * 0.16;
      }

      // Articulated armor shields breathe & vent radially outward (strictly staying well inside R=0.78 inner ring!)
      if (parts.armors.length) {
        const vent = 0.018 + 0.022 * (0.5 + 0.5 * Math.sin(t * 1.4)) + Math.max(0, rig.shardSpread - 1.0) * 0.045;
        const clampedVent = Math.min(0.085, vent);
        for (let i = 0; i < parts.armors.length; i++) {
          const a = parts.armors[i];
          a.mesh.position.set(Math.cos(a.angle) * clampedVent, 0, -Math.sin(a.angle) * clampedVent);
        }
      }

      if (parts.signal && parts.signal.material) {
        const pulse = 1.45 + 0.65 * Math.sin(t * 2.1) * rig.signalPulse;
        parts.signal.material.emissiveIntensity = Math.max(0.5, pulse);
      }

      if (parts.outer) {
        parts.outer.rotation.set(rig.outerRotX, 0, rig.outerRotZ + rig.squadAngle + t * 0.18);
        parts.outer.scale.setScalar(rig.outerScale);
      }

      if (parts.inner) {
        parts.inner.rotation.set(
          rig.innerRotX + Math.sin(t * 0.55) * 0.08,
          rig.innerRotY - t * 0.26,
          rig.innerRotZ - rig.squadAngle * 0.5
        );
        parts.inner.scale.setScalar(rig.innerScale);
      }

      if (parts.pins) {
        parts.pins.rotation.set(rig.outerRotX, 0, rig.outerRotZ + rig.squadAngle + t * 0.18);
        parts.pins.scale.setScalar(rig.pinsScale);
      }

      // 4 Player Shards: orbital spread + triad formation (S3) + active player highlight (S4)
      for (let i = 0; i < parts.shards.length; i++) {
        const sh = parts.shards[i];
        const base = shardBasePos[i];
        const orbitAngle = rig.squadAngle + t * 0.22 + i * (Math.PI / 2);
        const isActive = rig.activeShard === i;

        // Triad formation in Section 3 (3 confirmed Replay 2026 players arc up, 4th steps back)
        const triadBlend = rig.shardTriad;
        const spread = rig.shardSpread;

        let tx = base.x * spread;
        let ty = base.y * spread + Math.sin(t * 1.4 + i * 1.57) * 0.07;
        let tz = base.z * spread + rig.shardZ;

        if (triadBlend > 0.001) {
          if (i < 3) {
            const arcA = (i - 1) * 0.85;
            const ax = Math.sin(arcA) * 1.55;
            const ay = Math.cos(arcA) * 0.85 + 0.25;
            const az = 0.45;
            tx = THREE.MathUtils.lerp(tx, ax, triadBlend);
            ty = THREE.MathUtils.lerp(ty, ay, triadBlend);
            tz = THREE.MathUtils.lerp(tz, az, triadBlend);
          } else {
            tx = THREE.MathUtils.lerp(tx, 0.0, triadBlend);
            ty = THREE.MathUtils.lerp(ty, -0.95, triadBlend);
            tz = THREE.MathUtils.lerp(tz, -1.85, triadBlend);
          }
        }

        // Rotate shard coordinates with squadAngle for interactive roster spin
        const cosA = Math.cos(rig.squadAngle);
        const sinA = Math.sin(rig.squadAngle);
        const rx = tx * cosA - tz * sinA;
        const rz = tx * sinA + tz * cosA + (isActive ? 0.42 : 0);

        sh.position.set(rx, ty, rz);
        sh.rotation.set(t * 0.4 + i, orbitAngle * 0.6, Math.sin(t + i) * 0.35);

        const targetScale = isActive ? 1.28 : (triadBlend > 0.5 && i === 3 ? 0.62 : 1.0);
        sh.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), Math.min(1, dt * 6));

        if (sh.material && sh.material.emissive) {
          const targetEmissive = isActive ? 0.95 : 0.06;
          sh.material.emissiveIntensity += (targetEmissive - sh.material.emissiveIntensity) * Math.min(1, dt * 6);
        }
      }

      if (veilEl) {
        veilEl.style.opacity = String(rig.veilAlpha.toFixed(3));
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(renderLoop);
    }

    function startLoop() {
      if (!rafId && !document.hidden && !stageAPI.failed) {
        prevNow = performance.now();
        rafId = requestAnimationFrame(renderLoop);
      }
    }

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) startLoop();
    });

    startLoop();
  }
}
