import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { publishCubeCamera, clearCubeCamera } from '../utils/cubeCameraBridge';
import './CubeRoomBackground.css';

const ROOM_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vNormalDir;

  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPosition.xyz;
    vNormalDir = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const ROOM_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec3 vWorldPos;
  varying vec3 vNormalDir;

  uniform float uTime;
  uniform vec3 uRoomHalf;
  uniform vec3 uBgColor;
  uniform vec3 uMinorColor;
  uniform vec3 uMajorColor;
  uniform vec3 uAccentColor;
  uniform vec3 uAccentBright;
  uniform vec3 uHitPos;
  uniform float uHitStrength;
  uniform vec3 uPulsePos;
  uniform float uPulseAge;
  uniform float uPulseActive;

  // Screen-space anti-aliased grid line helper
  float gridLine(vec2 coord, float spacing, float thickness) {
    vec2 scaled = coord / spacing;
    vec2 grid = abs(fract(scaled - 0.5) - 0.5) / max(fwidth(scaled), vec2(0.0001));
    float line = min(grid.x, grid.y);
    return 1.0 - smoothstep(thickness - 0.6, thickness + 0.6, line);
  }

  // Subtle intersection dots at major grid nodes
  float gridNode(vec2 coord, float spacing, float radius) {
    vec2 cell = fract(coord / spacing + 0.5) - 0.5;
    vec2 distPx = abs(cell) / max(fwidth(coord / spacing), vec2(0.0001));
    float d = length(distPx);
    return 1.0 - smoothstep(radius, radius + 1.2, d);
  }

  void main() {
    vec3 absN = abs(vNormalDir);

    // Choose planar coordinates matching the wall orientation so grid cells align seamlessly at all corners
    vec2 uvPlane;
    vec2 wallBounds;
    if (absN.y > 0.5) {
      // Floor & Ceiling
      uvPlane = vWorldPos.xz;
      wallBounds = uRoomHalf.xz;
    } else if (absN.x > 0.5) {
      // Left & Right walls
      uvPlane = vWorldPos.zy;
      wallBounds = uRoomHalf.zy;
    } else {
      // Back wall
      uvPlane = vWorldPos.xy;
      wallBounds = uRoomHalf.xy;
    }

    float minorGrid = gridLine(uvPlane, 0.85, 0.95);
    float majorGrid = gridLine(uvPlane, 3.4, 1.35);
    float nodes = gridNode(uvPlane, 3.4, 2.0);

    // Highlight the 3D corner seams of the cube room
    vec2 distToEdge = max(wallBounds - abs(uvPlane), vec2(0.0));
    float minEdge = min(distToEdge.x, distToEdge.y);
    float cornerSeam = 1.0 - smoothstep(0.0, 0.14, minEdge);
    float cornerHalo = exp(-minEdge * 3.8);

    // Ambient breathing wave sweeping slowly from front to back
    float ambientWave = 0.5 + 0.5 * sin(vWorldPos.z * 0.45 - uTime * 0.85);

    // Mouse raycast spotlight & illuminated cells on the interior walls
    float dHit = distance(vWorldPos, uHitPos);
    float cursorGlow = exp(-(dHit * dHit) / 9.5) * uHitStrength;
    float cursorLineBoost = exp(-(dHit * dHit) / 4.2) * uHitStrength;

    // Subtle quantized cell highlight under the cursor
    vec2 cellId = floor(uvPlane / 0.85);
    vec2 hitPlane = (absN.y > 0.5) ? uHitPos.xz : ((absN.x > 0.5) ? uHitPos.zy : uHitPos.xy);
    vec2 hitCell = floor(hitPlane / 0.85);
    float cellMatch = step(length(cellId - hitCell), 0.5) * step(dHit, 2.4) * uHitStrength;

    // Depth fade toward the front opening and deep center
    float depthNorm = clamp((uRoomHalf.z - vWorldPos.z) / (uRoomHalf.z * 2.0), 0.0, 1.0);
    float frontFade = smoothstep(-0.4, 4.2, uRoomHalf.z - vWorldPos.z);

    // Base architectural wall tone
    vec3 color = uBgColor;
    color = mix(color, uMinorColor, minorGrid * (0.48 + 0.08 * ambientWave));
    color = mix(color, uMajorColor, majorGrid * 0.72);

    // Subtle architectural corner seams
    color += uAccentColor * (cornerSeam * 0.1 + cornerHalo * 0.015);

    // Whisper-soft cursor interaction on grid lines & cell
    color += uAccentColor * (cursorGlow * 0.03 + minorGrid * cursorLineBoost * 0.14 + majorGrid * cursorLineBoost * 0.22);
    color += uAccentBright * (nodes * (0.04 + cursorLineBoost * 0.16) + cellMatch * 0.022);

    // Subtle click ripple across cube faces (skip math when inactive)
    if (uPulseActive > 0.5) {
      float dPulse = distance(vWorldPos, uPulsePos);
      float ringRadius = uPulseAge * 13.5;
      float ringDelta = dPulse - ringRadius;
      float ringBand = exp(-(ringDelta * ringDelta) * 2.36) * exp(-uPulseAge * 1.45);
      color += uAccentBright * ringBand * (0.035 + minorGrid * 0.18 + majorGrid * 0.28);
    }

    // Atmospheric distance fade into deep obsidian at the open front rim
    float rimDim = mix(0.32, 1.0, frontFade);
    float backAmbient = mix(1.0, 0.88, depthNorm * 0.3);
    color = mix(uBgColor, color, rimDim * backAmbient);

    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

const PALETTES = {
  default: {
    bg: '#09090b',
    minor: '#17171b',
    major: '#232329',
    accent: '#4b5568',
    accentBright: '#64748b',
    voxel: '#383842',
  },
  shadow: {
    bg: '#09090b',
    minor: '#1b1518',
    major: '#2b1e24',
    accent: '#9f1239',
    accentBright: '#be123c',
    voxel: '#5c2b3a',
  },
};

export default function CubeRoomBackground({ accentMode = 'default' }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const accentRef = useRef(accentMode);

  useEffect(() => {
    accentRef.current = accentMode;
  }, [accentMode]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      canvas.style.display = 'none';
      return undefined;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);
    let viewW = Math.max(1, window.innerWidth);
    let viewH = Math.max(1, window.innerHeight);
    renderer.setSize(viewW, viewH, false);

    const scene = new THREE.Scene();
    const initialPalette = PALETTES[accentRef.current] || PALETTES.default;
    scene.background = new THREE.Color(initialPalette.bg);

    const camera = new THREE.PerspectiveCamera(66, viewW / viewH, 0.1, 60);
    camera.position.set(0, 0, 5.2);

    const getRoomHalf = (aspect) => ({
      x: THREE.MathUtils.clamp(5.6 * Math.max(1, aspect * 0.68), 5.6, 8.2),
      y: 4.9,
      z: 6.4,
    });

    const roomHalf = getRoomHalf(camera.aspect);

    const uniforms = {
      uTime: { value: 0 },
      uRoomHalf: { value: new THREE.Vector3(roomHalf.x, roomHalf.y, roomHalf.z) },
      uBgColor: { value: new THREE.Color(initialPalette.bg) },
      uMinorColor: { value: new THREE.Color(initialPalette.minor) },
      uMajorColor: { value: new THREE.Color(initialPalette.major) },
      uAccentColor: { value: new THREE.Color(initialPalette.accent) },
      uAccentBright: { value: new THREE.Color(initialPalette.accentBright) },
      uHitPos: { value: new THREE.Vector3(0, 0, -roomHalf.z) },
      uHitStrength: { value: 0 },
      uPulsePos: { value: new THREE.Vector3(0, 0, -roomHalf.z) },
      uPulseAge: { value: 10 },
      uPulseActive: { value: 0 },
    };

    const roomMaterial = new THREE.ShaderMaterial({
      vertexShader: ROOM_VERTEX_SHADER,
      fragmentShader: ROOM_FRAGMENT_SHADER,
      uniforms,
      side: THREE.FrontSide,
    });

    const wallMeshes = [];
    const wallSpecs = [
      { key: 'back', rot: [0, 0, 0] },
      { key: 'floor', rot: [-Math.PI / 2, 0, 0] },
      { key: 'ceiling', rot: [Math.PI / 2, 0, 0] },
      { key: 'left', rot: [0, Math.PI / 2, 0] },
      { key: 'right', rot: [0, -Math.PI / 2, 0] },
    ];

    const roomGroup = new THREE.Group();
    scene.add(roomGroup);

    const unitPlane = new THREE.PlaneGeometry(1, 1);
    wallSpecs.forEach((spec) => {
      const mesh = new THREE.Mesh(unitPlane, roomMaterial);
      mesh.rotation.set(...spec.rot);
      mesh.userData.wallKey = spec.key;
      roomGroup.add(mesh);
      wallMeshes.push(mesh);
    });

    const layoutRoomWalls = (half) => {
      roomHalf.x = half.x;
      roomHalf.y = half.y;
      roomHalf.z = half.z;
      uniforms.uRoomHalf.value.set(half.x, half.y, half.z);
      wallMeshes.forEach((mesh) => {
        const key = mesh.userData.wallKey;
        if (key === 'back') {
          mesh.position.set(0, 0, -half.z);
          mesh.scale.set(half.x * 2, half.y * 2, 1);
        } else if (key === 'floor') {
          mesh.position.set(0, -half.y, 0);
          mesh.scale.set(half.x * 2, half.z * 2, 1);
        } else if (key === 'ceiling') {
          mesh.position.set(0, half.y, 0);
          mesh.scale.set(half.x * 2, half.z * 2, 1);
        } else if (key === 'left') {
          mesh.position.set(-half.x, 0, 0);
          mesh.scale.set(half.z * 2, half.y * 2, 1);
        } else if (key === 'right') {
          mesh.position.set(half.x, 0, 0);
          mesh.scale.set(half.z * 2, half.y * 2, 1);
        }
      });
    };
    layoutRoomWalls(roomHalf);

    // Subtle peripheral wireframe mini-cubes inside the outer cube corners
    const voxelGroup = new THREE.Group();
    scene.add(voxelGroup);

    const baseBoxGeo = new THREE.BoxGeometry(1, 1, 1);
    const edgesGeo = new THREE.EdgesGeometry(baseBoxGeo);
    const voxelMaterial = new THREE.LineBasicMaterial({
      color: new THREE.Color(initialPalette.voxel),
      transparent: true,
      opacity: 0.12,
    });
    const voxelCoreMaterial = new THREE.MeshBasicMaterial({
      color: new THREE.Color(initialPalette.accent),
      transparent: true,
      opacity: 0.012,
      depthWrite: false,
    });

    const voxelSpecs = [
      { pos: [-4.6, 2.9, -3.2], size: 0.72, speed: 0.28, phase: 0.2 },
      { pos: [4.8, 2.7, -3.8], size: 0.64, speed: -0.24, phase: 1.4 },
      { pos: [-4.9, -2.6, -2.5], size: 0.58, speed: 0.21, phase: 2.3 },
      { pos: [4.5, -2.7, -2.9], size: 0.78, speed: -0.19, phase: 3.1 },
      { pos: [-3.4, 0.4, -5.2], size: 0.46, speed: 0.33, phase: 0.9 },
      { pos: [3.6, -0.3, -5.1], size: 0.5, speed: -0.29, phase: 4.2 },
    ];

    const voxels = voxelSpecs.map((cfg) => {
      const holder = new THREE.Group();
      holder.position.set(...cfg.pos);
      holder.scale.setScalar(cfg.size);

      const wire = new THREE.LineSegments(edgesGeo, voxelMaterial);
      const core = new THREE.Mesh(baseBoxGeo, voxelCoreMaterial);
      holder.add(core);
      holder.add(wire);
      voxelGroup.add(holder);

      return { holder, cfg };
    });

    const targetPointer = new THREE.Vector2(0, 0);
    const dampedPointer = new THREE.Vector2(0, 0);
    const raycaster = new THREE.Raycaster();
    const raycastNdc = new THREE.Vector2(0, 0);
    const hitTarget = new THREE.Vector3(0, 0, -roomHalf.z);
    const hitCurrent = new THREE.Vector3(0, 0, -roomHalf.z);
    let pointerInside = false;
    let raycastDirty = false;
    let hitStrengthCurrent = 0;
    let scrollTarget = 0;
    let scrollCurrent = 0;
    let maxScroll = Math.max(1, document.documentElement.scrollHeight - viewH);

    const targetColors = {
      minor: new THREE.Color(initialPalette.minor),
      major: new THREE.Color(initialPalette.major),
      accent: new THREE.Color(initialPalette.accent),
      accentBright: new THREE.Color(initialPalette.accentBright),
      voxel: new THREE.Color(initialPalette.voxel),
    };

    const handlePointerMove = (e) => {
      const nx = (e.clientX / viewW) * 2 - 1;
      const ny = -(e.clientY / viewH) * 2 + 1;
      targetPointer.set(nx, ny);
      raycastNdc.set(nx, ny);
      pointerInside = true;
      raycastDirty = true;
    };

    const handlePointerLeave = () => {
      pointerInside = false;
      targetPointer.set(0, 0);
    };

    const handlePointerDown = (e) => {
      if (reduceMotion) return;
      const nx = (e.clientX / viewW) * 2 - 1;
      const ny = -(e.clientY / viewH) * 2 + 1;
      raycastNdc.set(nx, ny);
      raycaster.setFromCamera(raycastNdc, camera);
      const hits = raycaster.intersectObjects(wallMeshes, false);
      if (hits.length > 0) {
        uniforms.uPulsePos.value.copy(hits[0].point);
        uniforms.uPulseAge.value = 0;
        uniforms.uPulseActive.value = 1;
      }
    };

    const handleScroll = () => {
      scrollTarget = THREE.MathUtils.clamp(window.scrollY / maxScroll, 0, 1);
    };

    const updateBounds = () => {
      maxScroll = Math.max(1, document.documentElement.scrollHeight - viewH);
      handleScroll();
    };

    const handleResize = () => {
      viewW = Math.max(1, window.innerWidth);
      viewH = Math.max(1, window.innerHeight);
      camera.aspect = viewW / viewH;
      camera.updateProjectionMatrix();
      renderer.setSize(viewW, viewH, false);
      layoutRoomWalls(getRoomHalf(camera.aspect));
      updateBounds();
    };

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(updateBounds)
        : null;
    resizeObserver?.observe(document.documentElement);

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize);

    handleScroll();

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      if (document.hidden) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.elapsedTime;

      const nextPalette = PALETTES[accentRef.current] || PALETTES.default;
      targetColors.minor.set(nextPalette.minor);
      targetColors.major.set(nextPalette.major);
      targetColors.accent.set(nextPalette.accent);
      targetColors.accentBright.set(nextPalette.accentBright);
      targetColors.voxel.set(nextPalette.voxel);

      const colorDamp = 1 - Math.exp(-dt * 6);
      uniforms.uMinorColor.value.lerp(targetColors.minor, colorDamp);
      uniforms.uMajorColor.value.lerp(targetColors.major, colorDamp);
      uniforms.uAccentColor.value.lerp(targetColors.accent, colorDamp);
      uniforms.uAccentBright.value.lerp(targetColors.accentBright, colorDamp);
      voxelMaterial.color.lerp(targetColors.voxel, colorDamp);
      voxelCoreMaterial.color.lerp(targetColors.accent, colorDamp);

      if (!reduceMotion) {
        uniforms.uTime.value = elapsed;

        const damp = 1 - Math.exp(-dt * 5.2);
        dampedPointer.lerp(targetPointer, damp);
        scrollCurrent = THREE.MathUtils.lerp(scrollCurrent, scrollTarget, 1 - Math.exp(-dt * 4.5));

        const idleX = Math.sin(elapsed * 0.25) * 0.14;
        const idleY = Math.cos(elapsed * 0.2) * 0.1;

        camera.position.x = dampedPointer.x * 1.15 + idleX;
        camera.position.y = dampedPointer.y * 0.85 - scrollCurrent * 0.95 + idleY;
        camera.position.z = 5.2 - scrollCurrent * 0.85;
        camera.lookAt(
          dampedPointer.x * 0.42,
          dampedPointer.y * 0.32 - scrollCurrent * 0.55,
          -2.4
        );
        camera.updateMatrixWorld();

        // Publish live cube camera state so wall-pinned notices move 1:1 with the cube walls
        publishCubeCamera(camera, roomHalf, dampedPointer.x, dampedPointer.y);

        if (raycastDirty) {
          raycastDirty = false;
          raycaster.setFromCamera(raycastNdc, camera);
          const hits = raycaster.intersectObjects(wallMeshes, false);
          if (hits.length > 0) {
            hitTarget.copy(hits[0].point);
          }
        }

        hitCurrent.lerp(hitTarget, 1 - Math.exp(-dt * 10));
        uniforms.uHitPos.value.copy(hitCurrent);
        hitStrengthCurrent = THREE.MathUtils.lerp(
          hitStrengthCurrent,
          pointerInside ? 1.0 : 0.25,
          1 - Math.exp(-dt * 5)
        );
        uniforms.uHitStrength.value = hitStrengthCurrent;

        if (uniforms.uPulseActive.value > 0.5) {
          uniforms.uPulseAge.value += dt;
          if (uniforms.uPulseAge.value > 2.6) {
            uniforms.uPulseActive.value = 0;
          }
        }

        voxels.forEach(({ holder, cfg }) => {
          holder.rotation.x = elapsed * cfg.speed + cfg.phase + dampedPointer.y * 0.35;
          holder.rotation.y = elapsed * (cfg.speed * 1.25) + cfg.phase + dampedPointer.x * 0.35;
          holder.position.y = cfg.pos[1] + Math.sin(elapsed * 0.65 + cfg.phase) * 0.18;
        });
      } else {
        camera.position.set(0, 0, 5.2);
        camera.lookAt(0, 0, -2.4);
        camera.updateMatrixWorld();
        publishCubeCamera(camera, roomHalf, 0, 0);
        uniforms.uHitStrength.value = 0;
        uniforms.uPulseActive.value = 0;
      }

      renderer.render(scene, camera);
    };

    const handleVisibilityChange = () => {
      if (!document.hidden && !rafId) {
        clock.getDelta();
        rafId = requestAnimationFrame(animate);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    animate();
    canvas.classList.add('is-ready');

    return () => {
      cancelAnimationFrame(rafId);
      canvas.classList.remove('is-ready');
      clearCubeCamera();
      resizeObserver?.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mouseleave', handlePointerLeave);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);

      unitPlane.dispose();
      baseBoxGeo.dispose();
      edgesGeo.dispose();
      roomMaterial.dispose();
      voxelMaterial.dispose();
      voxelCoreMaterial.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="cube-room-backdrop"
      data-accent={accentMode}
      aria-hidden="true"
    >
      <div className="cube-room-fallback" data-accent={accentMode}>
        <div className="cube-room-fallback__walls">
          <div className="cube-room-fallback__grid" />
        </div>
      </div>
      <canvas ref={canvasRef} className="cube-room-canvas" />
      <div className="cube-room-vignette" />
    </div>
  );
}
