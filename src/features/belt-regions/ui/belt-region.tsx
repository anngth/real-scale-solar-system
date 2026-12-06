"use client";

import * as THREE from "three";
import { memo, useMemo, useRef, useEffect } from "react";
import { BeltData } from "@/features/belt-regions/data/belt-data";
import { AU_TO_SCENE_UNITS } from "@/utils/physics-constants";

// Scale factor: 1 AU = 1000 units (consistent with planet scaling)
export const AU_TO_UNITS = AU_TO_SCENE_UNITS;

interface BeltRegionProps {
  belt: BeltData;
  showLabel?: boolean;
}

/** Canvas pixels per em; the texture is scaled to the label's size in the scene. */
const LABEL_FONT_PX = 96;
const LABEL_LINE_HEIGHT = 1.4;

/**
 * Draws `text` into a canvas texture: filled in `color` with a thin black outline.
 * Drawn on the main thread with a system font, so it needs no web worker or font
 * download (both blocked by the Content-Security-Policy).
 */
function createLabelTexture(text: string, color: string) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) return null;
  const font = `600 ${LABEL_FONT_PX}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  context.font = font;
  const outline = LABEL_FONT_PX * 0.1;
  canvas.width = Math.ceil(context.measureText(text).width + outline * 2);
  canvas.height = Math.ceil(LABEL_FONT_PX * LABEL_LINE_HEIGHT);

  // Resizing the canvas resets the context state.
  context.font = font;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.lineJoin = "round";
  context.lineWidth = outline;
  context.strokeStyle = "#000000";
  context.strokeText(text, canvas.width / 2, canvas.height / 2);
  context.globalAlpha = 0.9;
  context.fillStyle = color;
  context.fillText(text, canvas.width / 2, canvas.height / 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return { texture, aspect: canvas.width / canvas.height };
}

/**
 * Belt name lying flat on the ecliptic plane, on the near side (negative Z) of the belt.
 * `fontSize` is the height of one em in scene units.
 */
function BeltLabel({
  text,
  radius,
  fontSize,
  color,
}: {
  text: string;
  radius: number;
  fontSize: number;
  color: string;
}) {
  const label = useMemo(() => createLabelTexture(text, color), [text, color]);
  useEffect(() => () => label?.texture.dispose(), [label]);
  if (!label) return null;

  const height = fontSize * LABEL_LINE_HEIGHT;
  return (
    <mesh
      position={[0, 10, -radius]}
      rotation={[-Math.PI / 2, 0, 0]}
      renderOrder={100}
      frustumCulled={false}
    >
      <planeGeometry args={[height * label.aspect, height]} />
      <meshBasicMaterial
        map={label.texture}
        transparent
        depthTest={false}
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

/**
 * BeltRegion component renders a belt region with:
 * 1. Filled ring (RingGeometry) showing the belt area
 * 2. Particle field with randomly distributed points
 * 3. Curved label text showing belt name
 */
export const BeltRegion = memo(function BeltRegion({
  belt,
  showLabel = true,
}: BeltRegionProps) {
  const ringRef = useRef<THREE.Mesh>(null);
  const particlesRef = useRef<THREE.Points>(null);

  // Scale radii from AU to visualization units
  const scaledInnerRadius = belt.innerRadiusAU * AU_TO_UNITS;
  const scaledOuterRadius = belt.outerRadiusAU * AU_TO_UNITS;

  // Create filled ring geometry
  const ringGeometry = useMemo(() => {
    return new THREE.RingGeometry(scaledInnerRadius, scaledOuterRadius, 64);
  }, [scaledInnerRadius, scaledOuterRadius]);

  // Create ring material
  const ringMaterial = useMemo(() => {
    return new THREE.MeshBasicMaterial({
      color: belt.color,
      opacity: belt.opacity,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
  }, [belt.color, belt.opacity]);

  // Create particle positions randomly distributed in the belt region
  const particleGeometry = useMemo(() => {
    const positions = new Float32Array(belt.particleCount * 3);
    const colors = new Float32Array(belt.particleCount * 3);
    const baseColor = new THREE.Color(belt.color);

    // Generate random values inside useMemo
    const randomValues = Array.from({ length: belt.particleCount * 4 }, () =>
      Math.random(),
    );

    for (let i = 0; i < belt.particleCount; i++) {
      const randomIndex = i * 4;
      const angle = randomValues[randomIndex] * Math.PI * 2;
      const radiusRange = scaledOuterRadius - scaledInnerRadius;
      const radius =
        scaledInnerRadius + randomValues[randomIndex + 1] * radiusRange;

      const x = Math.cos(angle) * radius;
      const y = (randomValues[randomIndex + 2] - 0.5) * radiusRange * 0.05;
      const z = Math.sin(angle) * radius;

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      const colorVariation = 0.8 + randomValues[randomIndex + 3] * 0.4;
      colors[i * 3] = baseColor.r * colorVariation;
      colors[i * 3 + 1] = baseColor.g * colorVariation;
      colors[i * 3 + 2] = baseColor.b * colorVariation;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return geometry;
  }, [belt.particleCount, belt.color, scaledInnerRadius, scaledOuterRadius]);

  // Create particle material
  const particleMaterial = useMemo(() => {
    return new THREE.PointsMaterial({
      size: belt.particleSize,
      vertexColors: true,
      transparent: true,
      opacity: 0.6,
      sizeAttenuation: true,
      depthWrite: false,
    });
  }, [belt.particleSize]);

  // Set render order and rotate ring to lie on ecliptic plane
  useEffect(() => {
    if (ringRef.current) {
      ringRef.current.renderOrder = -2;
      ringRef.current.rotation.x = -Math.PI / 2;
    }
    if (particlesRef.current) {
      particlesRef.current.renderOrder = -1;
    }
  }, []);

  // Cleanup geometries and materials on unmount
  useEffect(() => {
    return () => {
      ringGeometry.dispose();
      ringMaterial.dispose();
      particleGeometry.dispose();
      particleMaterial.dispose();
    };
  }, [ringGeometry, ringMaterial, particleGeometry, particleMaterial]);

  // Calculate label parameters
  const labelRadius = (scaledInnerRadius + scaledOuterRadius) / 2;
  const labelFontSize = (scaledOuterRadius - scaledInnerRadius) * 0.25;

  return (
    <group name={`belt-${belt.id}`}>
      {/* Filled ring showing belt area */}
      <mesh ref={ringRef} geometry={ringGeometry} material={ringMaterial} />
      {/* Particle field */}
      <points
        ref={particlesRef}
        geometry={particleGeometry}
        material={particleMaterial}
      />
      {/* Belt name label */}
      {showLabel && (
        <BeltLabel
          text={belt.name}
          radius={labelRadius}
          fontSize={labelFontSize}
          color={belt.color}
        />
      )}
    </group>
  );
});
