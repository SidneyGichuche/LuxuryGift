import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { ThemePalette } from '../data/catalog';

interface BalloonFlightCanvasProps {
  theme: ThemePalette;
}

/** High-resolution realistic latex teardrop balloon via LatheGeometry */
function createRealisticBalloonGeo(scale = 1): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.045 * scale, 0.0),
    new THREE.Vector2(0.025 * scale, 0.055 * scale),
    new THREE.Vector2(0.08 * scale, 0.14 * scale),
    new THREE.Vector2(0.19 * scale, 0.28 * scale),
    new THREE.Vector2(0.32 * scale, 0.48 * scale),
    new THREE.Vector2(0.41 * scale, 0.72 * scale),
    new THREE.Vector2(0.43 * scale, 0.96 * scale),
    new THREE.Vector2(0.38 * scale, 1.18 * scale),
    new THREE.Vector2(0.27 * scale, 1.34 * scale),
    new THREE.Vector2(0.12 * scale, 1.43 * scale),
    new THREE.Vector2(0.0, 1.455 * scale),
  ];
  const geo = new THREE.LatheGeometry(pts, 40);
  geo.computeVertexNormals();
  return geo;
}

/** Pillow-beveled glossy foil heart geometry */
function createFoilHeartGeo(scale = 1): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, -0.52 * scale);
  s.bezierCurveTo(0.26 * scale, -0.32 * scale, 0.68 * scale, 0.08 * scale, 0.56 * scale, 0.44 * scale);
  s.bezierCurveTo(0.46 * scale, 0.68 * scale, 0.14 * scale, 0.68 * scale, 0, 0.42 * scale);
  s.bezierCurveTo(-0.14 * scale, 0.68 * scale, -0.46 * scale, 0.68 * scale, -0.56 * scale, 0.44 * scale);
  s.bezierCurveTo(-0.68 * scale, 0.08 * scale, -0.26 * scale, -0.32 * scale, 0, -0.52 * scale);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.18 * scale,
    bevelEnabled: true,
    bevelSegments: 10,
    steps: 2,
    bevelSize: 0.11 * scale,
    bevelThickness: 0.14 * scale,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

/** Soft organic curled satin ribbon hanging from a balloon knot */
function createRibbonTailGeo(length = 2.6, amp = 0.09): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(amp * 0.6, -length * 0.25, 0.04),
    new THREE.Vector3(-amp, -length * 0.55, -0.05),
    new THREE.Vector3(amp * 0.8, -length * 0.82, 0.03),
    new THREE.Vector3(-amp * 0.4, -length, -0.02),
  ]);
  return new THREE.TubeGeometry(curve, 24, 0.009, 6, false);
}

/** Curled organic rose petal shape */
function createCurledPetalGeo(): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(0.24, 0.2, 4, 4);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const r2 = x * x * 12 + y * y * 10;
    pos.setZ(i, r2 * 0.14 - Math.abs(x) * 0.12);
    const scaleX = y > 0 ? 1 - y * 1.1 : 1 + y * 2.2;
    pos.setX(i, x * Math.max(0.25, scaleX));
  }
  geo.computeVertexNormals();
  return geo;
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function BalloonFlightCanvas({ theme }: BalloonFlightCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const themeRef = useRef<ThemePalette>(theme);
  const themeChangedAtRef = useRef<number>(0);

  useEffect(() => {
    if (themeRef.current.id !== theme.id) {
      themeChangedAtRef.current = performance.now();
    }
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const width = window.innerWidth;
    const height = window.innerHeight;
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
    camera.position.set(0, 0, 9.4);

    const hemi = new THREE.HemisphereLight(0xfff4f0, 0x2a1820, 0.9);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff2e8, 2.3);
    key.position.set(5, 7, 6);
    scene.add(key);

    const rimPink = new THREE.DirectionalLight(0xf392c4, 1.4);
    rimPink.position.set(-6, 3, -4);
    scene.add(rimPink);

    const fillGold = new THREE.DirectionalLight(0xebd0a2, 0.95);
    fillGold.position.set(4, -3, 3);
    scene.add(fillGold);

    const darkLatexMat = new THREE.MeshPhysicalMaterial({
      color: themeRef.current.balloonDarkHex,
      roughness: 0.15,
      metalness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.55,
      transparent: true,
      opacity: 0,
    });
    const accentLatexMat = new THREE.MeshPhysicalMaterial({
      color: themeRef.current.balloonAccentHex,
      roughness: 0.14,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.07,
      envMapIntensity: 1.45,
      transparent: true,
      opacity: 0,
    });
    const foilHeartMat = new THREE.MeshPhysicalMaterial({
      color: themeRef.current.foilHex,
      roughness: 0.13,
      metalness: 0.92,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.65,
      transparent: true,
      opacity: 0,
    });
    const ribbonMat = new THREE.MeshStandardMaterial({
      color: 0xe6cda6,
      metalness: 0.55,
      roughness: 0.35,
      transparent: true,
      opacity: 0,
    });
    const petalMat = new THREE.MeshPhysicalMaterial({
      color: themeRef.current.petalHex,
      roughness: 0.52,
      metalness: 0.02,
      sheen: 0.9,
      sheenColor: new THREE.Color(0xffd7e5),
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
    });

    const latexGeo = createRealisticBalloonGeo(1.0);
    const heartGeo = createFoilHeartGeo(1.02);
    const ribbonGeo = createRibbonTailGeo(2.8, 0.11);
    const petalGeo = createCurledPetalGeo();

    interface BalloonActor {
      group: THREE.Group;
      start: [number, number, number];
      mid: [number, number, number];
      end: [number, number, number];
      scale: number;
      phase: number;
      rotY: number;
      tiltZ: number;
    }

    // Choreographed to glide gracefully down the edges past the bouquet into the bedroom reveal
    const actors: BalloonActor[] = [
      {
        group: new THREE.Group(),
        start: [5.4, 3.6, 0.8],
        mid: [4.2, -0.35, 1.4],
        end: [5.6, -3.9, 0.3],
        scale: 1.24,
        phase: 0.2,
        rotY: -0.35,
        tiltZ: -0.09,
      },
      {
        group: new THREE.Group(),
        start: [-5.1, 3.3, -0.2],
        mid: [-4.15, -0.1, 1.1],
        end: [-5.4, -3.7, -0.4],
        scale: 1.14,
        phase: 1.4,
        rotY: 0.32,
        tiltZ: 0.1,
      },
      {
        group: new THREE.Group(),
        start: [4.6, 2.4, 1.8],
        mid: [2.8, -1.35, 2.2],
        end: [-4.4, -3.8, 0.5],
        scale: 0.88,
        phase: 2.3,
        rotY: -0.25,
        tiltZ: -0.12,
      },
      {
        group: new THREE.Group(),
        start: [-4.2, 4.1, -0.8],
        mid: [-3.5, 0.6, 0.7],
        end: [-5.6, -3.1, -0.8],
        scale: 1.05,
        phase: 3.1,
        rotY: 0.4,
        tiltZ: 0.11,
      },
      {
        group: new THREE.Group(),
        start: [4.4, 4.2, -0.9],
        mid: [4.55, 0.9, -0.2],
        end: [6.0, -2.5, -1.2],
        scale: 0.98,
        phase: 4.5,
        rotY: -0.15,
        tiltZ: -0.07,
      },
    ];

    actors.forEach((a, i) => {
      const isHeart = i === 2;
      const bodyMat = isHeart ? foilHeartMat : i % 2 === 0 ? darkLatexMat : accentLatexMat;
      const mesh = new THREE.Mesh(isHeart ? heartGeo : latexGeo, bodyMat);
      mesh.scale.setScalar(a.scale);
      if (!isHeart) {
        mesh.position.y = -0.65 * a.scale;
      }
      a.group.add(mesh);

      const rib = new THREE.Mesh(ribbonGeo, ribbonMat);
      rib.position.y = isHeart ? -0.55 * a.scale : -0.65 * a.scale;
      a.group.add(rib);

      a.group.position.set(...a.start);
      scene.add(a.group);
    });

    const petalCount = 22;
    const petalsMesh = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
    const petalSeeds = Array.from({ length: petalCount }, (_, idx) => {
      const s = (idx + 1) * 1.6180339;
      const frac = (n: number) => n - Math.floor(n);
      return {
        x: (frac(s * 7.3) - 0.5) * 12,
        y: (frac(s * 13.7) - 0.5) * 9,
        z: -2.2 + frac(s * 5.9) * 4.2,
        speed: 0.28 + frac(s * 3.1) * 0.35,
        phase: frac(s * 11.3) * Math.PI * 2,
        scale: 0.65 + frac(s * 2.7) * 0.72,
      };
    });
    scene.add(petalsMesh);

    let rawScrollProgress = 0;
    let smoothScroll = 0;
    let targetMouseX = 0;
    let targetMouseY = 0;
    let smoothMouseX = 0;
    let smoothMouseY = 0;

    const updateScrollTarget = () => {
      const vh = Math.max(1, window.innerHeight);
      rawScrollProgress = THREE.MathUtils.clamp(window.scrollY / (vh * 2.1), 0, 1.4);
    };
    const onPointerMove = (e: PointerEvent) => {
      targetMouseX = (e.clientX / window.innerWidth) * 2 - 1;
      targetMouseY = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    updateScrollTarget();
    window.addEventListener('scroll', updateScrollTarget, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('resize', onResize);

    const _dummy = new THREE.Object3D();
    const _targetDark = new THREE.Color();
    const _targetAccent = new THREE.Color();
    const _targetFoil = new THREE.Color();
    const _targetPetal = new THREE.Color();

    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 6);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 6);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += reducedMotion ? 0 : dt;

      smoothScroll = THREE.MathUtils.damp(smoothScroll, rawScrollProgress, 5.2, dt);
      smoothMouseX = THREE.MathUtils.damp(smoothMouseX, targetMouseX, 3.8, dt);
      smoothMouseY = THREE.MathUtils.damp(smoothMouseY, targetMouseY, 3.8, dt);

      _targetDark.setHex(themeRef.current.balloonDarkHex);
      _targetAccent.setHex(themeRef.current.balloonAccentHex);
      _targetFoil.setHex(themeRef.current.foilHex);
      _targetPetal.setHex(themeRef.current.petalHex);
      const cLerp = Math.min(1, dt * 4.5);
      darkLatexMat.color.lerp(_targetDark, cLerp);
      accentLatexMat.color.lerp(_targetAccent, cLerp);
      foilHeartMat.color.lerp(_targetFoil, cLerp);
      petalMat.color.lerp(_targetPetal, cLerp);

      // Keep the hero carousel pure at top; reveal glossy 3D balloons framing #setup edges, then gently fade before #packages
      const fadeIn = THREE.MathUtils.smoothstep(smoothScroll, 0.14, 0.34);
      const fadeOut = 1 - THREE.MathUtils.smoothstep(smoothScroll, 0.78, 1.08);
      const alpha = fadeIn * fadeOut;

      // Subtle tactile lift pulse whenever user clicks a colour palette swatch
      const pulseElapsed = (now - themeChangedAtRef.current) / 1000;
      const pulseBoost =
        pulseElapsed >= 0 && pulseElapsed < 0.75
          ? Math.sin((pulseElapsed / 0.75) * Math.PI) * 0.24
          : 0;

      darkLatexMat.opacity = alpha * 0.96;
      accentLatexMat.opacity = alpha * 0.96;
      foilHeartMat.opacity = alpha * 0.98;
      ribbonMat.opacity = alpha * 0.62;
      petalMat.opacity = alpha * 0.85;

      const isNarrow = window.innerWidth < 768;
      const xScale = isNarrow ? 0.68 : 1.12;

      const t = THREE.MathUtils.clamp((smoothScroll - 0.08) / 0.92, 0, 1);
      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        let bx: number;
        let by: number;
        let bz: number;
        if (t < 0.5) {
          const u = THREE.MathUtils.smoothstep(t * 2, 0, 1);
          bx = THREE.MathUtils.lerp(a.start[0], a.mid[0], u);
          by = THREE.MathUtils.lerp(a.start[1], a.mid[1], u);
          bz = THREE.MathUtils.lerp(a.start[2], a.mid[2], u);
        } else {
          const u = THREE.MathUtils.smoothstep((t - 0.5) * 2, 0, 1);
          bx = THREE.MathUtils.lerp(a.mid[0], a.end[0], u);
          by = THREE.MathUtils.lerp(a.mid[1], a.end[1], u);
          bz = THREE.MathUtils.lerp(a.mid[2], a.end[2], u);
        }

        const swayX = Math.sin(elapsed * 0.7 + a.phase) * 0.14;
        const swayY = Math.cos(elapsed * 0.9 + a.phase) * 0.16;

        a.group.position.set(
          bx * xScale + swayX + smoothMouseX * (0.28 + i * 0.04),
          by + swayY + pulseBoost + smoothMouseY * 0.18,
          bz,
        );
        a.group.rotation.y = a.rotY + Math.sin(elapsed * 0.45 + a.phase) * 0.24 + smoothMouseX * 0.22;
        a.group.rotation.z = a.tiltZ + Math.cos(elapsed * 0.65 + a.phase) * 0.08 + t * 0.09 * (i % 2 === 0 ? -1 : 1);
        a.group.rotation.x = Math.sin(elapsed * 0.4 + a.phase) * 0.06;
      }

      for (let i = 0; i < petalCount; i++) {
        const p = petalSeeds[i];
        const yFall = ((p.y - elapsed * p.speed - smoothScroll * 5.2 + 12) % 9) - 4.5;
        const xDrift = p.x + Math.sin(elapsed * 0.8 + p.phase) * 0.42 + smoothMouseX * 0.22;
        _dummy.position.set(xDrift, yFall, p.z);
        _dummy.rotation.set(
          elapsed * 0.6 + p.phase,
          elapsed * 0.45 + p.phase * 1.4,
          Math.sin(elapsed + p.phase) * 0.7,
        );
        _dummy.scale.setScalar(p.scale);
        _dummy.updateMatrix();
        petalsMesh.setMatrixAt(i, _dummy.matrix);
      }
      petalsMesh.instanceMatrix.needsUpdate = true;

      if (alpha > 0.01) {
        renderer.render(scene, camera);
      } else {
        renderer.clear();
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('scroll', updateScrollTarget);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      latexGeo.dispose();
      heartGeo.dispose();
      ribbonGeo.dispose();
      petalGeo.dispose();
      darkLatexMat.dispose();
      accentLatexMat.dispose();
      foilHeartMat.dispose();
      ribbonMat.dispose();
      petalMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
    />
  );
}
