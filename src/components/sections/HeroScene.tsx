'use client';

import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Generates a procedural brain-shaped point cloud (two cerebral hemispheres +
 * cerebellum lobes) with spatial edges built ONCE into static BufferGeometries.
 */
function buildBrainNetwork(nodeCount: number, targetEdgeCount: number) {
  const rand = makeRng(20260426);
  const positions = new Float32Array(nodeCount * 3);
  const colors = new Float32Array(nodeCount * 3);
  const phases = new Float32Array(nodeCount);
  const sizes = new Float32Array(nodeCount);

  const cerebellumCount = Math.round(nodeCount * 0.14);
  const hemiCount = nodeCount - cerebellumCount;

  const white = new THREE.Color('#f8fafc');
  const cyan = new THREE.Color('#38e8ff');
  const sky = new THREE.Color('#60a5fa');
  const yellow = new THREE.Color('#facc15');
  const red = new THREE.Color('#f87171');

  const tmp = new THREE.Vector3();

  for (let i = 0; i < nodeCount; i += 1) {
    if (i < hemiCount) {
      const side = i % 2 === 0 ? -1 : 1;
      // Uniform-ish spherical sampling, pushed slightly toward cortex shell
      const u = rand();
      const v = rand();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const shell = Math.pow(rand(), 0.28); // denser near cortex surface

      let x = Math.sin(phi) * Math.cos(theta) * 0.88 * shell;
      let y = Math.cos(phi) * 1.15 * shell;
      let z = Math.sin(phi) * Math.sin(theta) * 1.62 * shell;

      // Subtle cortical fold modulation (gyri/sulci look)
      const fold =
        1 +
        0.09 * Math.sin(z * 5.2 + side) * Math.cos(y * 4.8) +
        0.05 * Math.sin(x * 6.5 + z * 3.4);
      x *= fold;
      y *= fold;
      z *= fold;

      // Flatten medial gap between hemispheres and slightly arch underside
      if (side * x < 0) x *= 0.18;
      y += z > 0 ? 0.08 * z : 0.12 * Math.abs(z) * 0.2;
      if (y < -0.75) y = -0.75 + (y + 0.75) * 0.45;

      tmp.set(side * 0.82 + x, y + 0.18, z + 0.1);
    } else {
      // Compact posterior cerebellum (two lower rear lobes)
      const side = i % 2 === 0 ? -1 : 1;
      const u = rand();
      const v = rand();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const shell = Math.pow(rand(), 0.35);

      const x = Math.sin(phi) * Math.cos(theta) * 0.56 * shell;
      const y = Math.cos(phi) * 0.44 * shell;
      const z = Math.sin(phi) * Math.sin(theta) * 0.58 * shell;

      tmp.set(side * 0.46 + x, -0.82 + y, -1.02 + z);
    }

    positions[i * 3] = tmp.x;
    positions[i * 3 + 1] = tmp.y;
    positions[i * 3 + 2] = tmp.z;

    // Color distribution: mostly white & cyan, a few yellow & red highlights
    const roll = rand();
    const chosen =
      roll < 0.44
        ? white
        : roll < 0.8
        ? cyan
        : roll < 0.91
        ? sky
        : roll < 0.96
        ? yellow
        : red;

    colors[i * 3] = chosen.r;
    colors[i * 3 + 1] = chosen.g;
    colors[i * 3 + 2] = chosen.b;

    phases[i] = rand() * Math.PI * 2;
    sizes[i] = roll >= 0.91 ? 1.38 + rand() * 0.45 : 0.78 + rand() * 0.65;
  }

  // Build edges once (prefer nearby pairs + sparse inter-hemispheric bridge links)
  const edgeSet = new Set<number>();
  const edgeList: [number, number][] = [];

  const maxDistSq = nodeCount > 400 ? 0.56 * 0.56 : 0.86 * 0.86;
  const maxPerNode = nodeCount > 400 ? 5 : 5;
  const deg = new Uint16Array(nodeCount);

  for (let i = 0; i < nodeCount && edgeList.length < targetEdgeCount; i += 1) {
    const ix = positions[i * 3];
    const iy = positions[i * 3 + 1];
    const iz = positions[i * 3 + 2];

    // Check a bounded stride window for fast deterministic build
    for (let k = 1; k <= 36 && edgeList.length < targetEdgeCount; k += 1) {
      const j = (i + k * 7) % nodeCount;
      if (j === i || deg[i] >= maxPerNode || deg[j] >= maxPerNode) continue;
      const dx = positions[j * 3] - ix;
      const dy = positions[j * 3 + 1] - iy;
      const dz = positions[j * 3 + 2] - iz;
      const dSq = dx * dx + dy * dy + dz * dz;
      if (dSq > maxDistSq) continue;

      const a = i < j ? i : j;
      const b = i < j ? j : i;
      const key = a * nodeCount + b;
      if (edgeSet.has(key)) continue;

      edgeSet.add(key);
      edgeList.push([a, b]);
      deg[a] += 1;
      deg[b] += 1;
    }
  }

  // Ensure exact visual density even on sparse pockets by adding nearby fallback links
  let guard = 0;
  while (edgeList.length < targetEdgeCount && guard < targetEdgeCount * 8) {
    guard += 1;
    const i = Math.floor(rand() * nodeCount);
    const j = Math.floor(rand() * nodeCount);
    if (i === j) continue;
    const dx = positions[j * 3] - positions[i * 3];
    const dy = positions[j * 3 + 1] - positions[i * 3 + 1];
    const dz = positions[j * 3 + 2] - positions[i * 3 + 2];
    if (dx * dx + dy * dy + dz * dz > 1.15 * 1.15) continue;
    const a = i < j ? i : j;
    const b = i < j ? j : i;
    const key = a * nodeCount + b;
    if (edgeSet.has(key)) continue;
    edgeSet.add(key);
    edgeList.push([a, b]);
  }

  const linePositions = new Float32Array(edgeList.length * 6);
  const lineT = new Float32Array(edgeList.length * 2);
  const lineSeeds = new Float32Array(edgeList.length * 2);

  for (let e = 0; e < edgeList.length; e += 1) {
    const [a, b] = edgeList[e];
    const seed = rand();

    linePositions[e * 6] = positions[a * 3];
    linePositions[e * 6 + 1] = positions[a * 3 + 1];
    linePositions[e * 6 + 2] = positions[a * 3 + 2];
    linePositions[e * 6 + 3] = positions[b * 3];
    linePositions[e * 6 + 4] = positions[b * 3 + 1];
    linePositions[e * 6 + 5] = positions[b * 3 + 2];

    lineT[e * 2] = 0.0;
    lineT[e * 2 + 1] = 1.0;
    lineSeeds[e * 2] = seed;
    lineSeeds[e * 2 + 1] = seed;
  }

  const pointGeo = new THREE.BufferGeometry();
  pointGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  pointGeo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  pointGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  pointGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
  lineGeo.setAttribute('aT', new THREE.BufferAttribute(lineT, 1));
  lineGeo.setAttribute('aSeed', new THREE.BufferAttribute(lineSeeds, 1));

  return { pointGeo, lineGeo };
}

const NODE_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute vec3 aColor;
  attribute float aPhase;
  attribute float aSize;
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vColor = aColor;
    vTwinkle = 0.62 + 0.38 * sin(uTime * 1.4 + aPhase);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPos;
    float base = aSize * (1.0 + 0.14 * sin(uTime * 1.9 + aPhase));
    gl_PointSize = clamp((base * 22.0 * uPixelRatio) / max(1.0, -mvPos.z), 2.5, 22.0);
  }
`;

const NODE_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    float core = 1.0 - smoothstep(0.0, 0.22, d);
    float halo = (1.0 - smoothstep(0.02, 0.5, d)) * 0.68;
    float alpha = clamp((core + halo) * vTwinkle, 0.0, 1.0);
    gl_FragColor = vec4(vColor * (0.95 + core * 0.6), alpha);
  }
`;

const EDGE_VERT = /* glsl */ `
  attribute float aT;
  attribute float aSeed;
  varying float vT;
  varying float vSeed;

  void main() {
    vT = aT;
    vSeed = aSeed;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const EDGE_FRAG = /* glsl */ `
  uniform float uTime;
  varying float vT;
  varying float vSeed;

  void main() {
    // Travelling light pulse along each edge purely in GLSL (edge0 < edge1!)
    float speed = 0.26 + fract(vSeed * 7.3) * 0.3;
    float head = fract(uTime * speed + vSeed);
    float dist = abs(vT - head);
    dist = min(dist, 1.0 - dist);
    float pulse = 1.0 - smoothstep(0.0, 0.2, dist);

    vec3 baseBlue = vec3(0.14, 0.44, 0.96);
    vec3 pulseCyan = vec3(0.52, 0.95, 1.0);
    vec3 col = mix(baseBlue, pulseCyan, pulse);
    float alpha = 0.22 + pulse * 0.64;
    gl_FragColor = vec4(col, alpha);
  }
`;

interface BrainNetworkProps {
  mouseRef: MutableRefObject<{ x: number; y: number }>;
  isMobile: boolean;
}

function BrainNetwork({ mouseRef, isMobile }: BrainNetworkProps) {
  const groupRef = useRef<THREE.Group>(null);
  const smoothed = useRef({ x: 0, y: 0 });

  const { pointGeo, lineGeo, pointMat, lineMat } = useMemo(() => {
    const nodeCount = isMobile ? 250 : 600;
    const edgeCount = isMobile ? 500 : 1200;
    const geos = buildBrainNetwork(nodeCount, edgeCount);

    const pMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.5) },
      },
      vertexShader: NODE_VERT,
      fragmentShader: NODE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const lMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: EDGE_VERT,
      fragmentShader: EDGE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    return {
      pointGeo: geos.pointGeo,
      lineGeo: geos.lineGeo,
      pointMat: pMat,
      lineMat: lMat,
    };
  }, [isMobile]);

  useEffect(() => {
    return () => {
      pointGeo.dispose();
      lineGeo.dispose();
      pointMat.dispose();
      lineMat.dispose();
    };
  }, [pointGeo, lineGeo, pointMat, lineMat]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.getElapsedTime();

    // Update shader time uniform only — ZERO per-frame JS loops or allocations
    pointMat.uniforms.uTime.value = t;
    lineMat.uniforms.uTime.value = t;

    const k = Math.min(1, dt * 3.0);
    smoothed.current.x += (mouseRef.current.x - smoothed.current.x) * k;
    smoothed.current.y += (mouseRef.current.y - smoothed.current.y) * k;

    if (groupRef.current) {
      groupRef.current.rotation.y = 0.55 + t * 0.08 + smoothed.current.x * 0.14;
      groupRef.current.rotation.x = 0.12 - smoothed.current.y * 0.09;
    }
  });

  const scale = isMobile ? 0.88 : 1.18;

  return (
    <group ref={groupRef} scale={scale} position={[0, 0.05, 0]}>
      <lineSegments geometry={lineGeo} material={lineMat} frustumCulled={false} />
      <points geometry={pointGeo} material={pointMat} frustumCulled={false} />
    </group>
  );
}

export interface HeroSceneProps {
  mouseRef: MutableRefObject<{ x: number; y: number }>;
  isMobile: boolean;
  active: boolean;
  onContextLost: () => void;
}

export function HeroScene({
  mouseRef,
  isMobile,
  active,
  onContextLost,
}: HeroSceneProps) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={active ? 'always' : 'demand'}
      camera={{ position: [0, 0.15, 5.4], fov: 40 }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      }}
      onCreated={({ gl }) => {
        const canvas = gl.domElement;
        const handleLost = (e: Event) => {
          e.preventDefault();
          onContextLost();
        };
        canvas.addEventListener('webglcontextlost', handleLost, { once: true });
      }}
      style={{ background: 'transparent' }}
    >
      <BrainNetwork mouseRef={mouseRef} isMobile={isMobile} />
    </Canvas>
  );
}
