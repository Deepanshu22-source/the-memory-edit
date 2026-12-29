"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

function ThreeStudioBackdropInner() {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    let disposed = false;
    let frameId = 0;
    let cleanupScene: (() => void) | null = null;

    const init = () => {
      if (disposed || !container) return;

      const isMobile = window.innerWidth < 768;
      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          alpha: true,
          antialias: false,
          powerPreference: "low-power",
        });
      } catch {
        return;
      }

      const width = window.innerWidth;
      const height = window.innerHeight;
      renderer.setSize(width, height);
      renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, isMobile ? 1 : 1.35)
      );
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
      camera.position.set(0, 0, 14);

      // Warm editorial studio lighting (fast Lambert lighting — zero PBR clearcoat cost)
      const ambientLight = new THREE.AmbientLight(0xfff6f0, 1.45);
      scene.add(ambientLight);

      const keyLight = new THREE.DirectionalLight(0xffe5ea, 1.25);
      keyLight.position.set(6, 9, 10);
      scene.add(keyLight);

      const palette = [0xf4cfd5, 0xf2e3d0, 0xe3daf0, 0xd88d9a, 0xecd2c5];
      const materials: THREE.MeshLambertMaterial[] = [];
      const floatingSheets: {
        mesh: THREE.Mesh;
        baseX: number;
        baseY: number;
        rotSpeedX: number;
        rotSpeedY: number;
        floatSpeed: number;
        phase: number;
      }[] = [];

      const sheetGroup = new THREE.Group();
      scene.add(sheetGroup);

      const sheetGeo = new THREE.PlaneGeometry(0.85, 1.12, 4, 4);
      const posAttr = sheetGeo.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const x = posAttr.getX(i);
        const y = posAttr.getY(i);
        posAttr.setZ(i, Math.sin(x * 2.4) * 0.09 + Math.cos(y * 1.8) * 0.05);
      }
      sheetGeo.computeVertexNormals();

      const sheetCount = isMobile ? 8 : 13;
      for (let i = 0; i < sheetCount; i++) {
        const mat = new THREE.MeshLambertMaterial({
          color: palette[i % palette.length],
          transparent: true,
          opacity: 0.32 + (i % 3) * 0.08,
          side: THREE.DoubleSide,
        });
        materials.push(mat);

        const mesh = new THREE.Mesh(sheetGeo, mat);
        const scale = 0.45 + Math.random() * 0.72;
        mesh.scale.set(scale, scale, scale);

        const baseX = (Math.random() - 0.5) * 20;
        const baseY = (Math.random() - 0.5) * 13;
        const baseZ = -6 + Math.random() * 8;

        mesh.position.set(baseX, baseY, baseZ);
        mesh.rotation.set(
          Math.random() * Math.PI,
          Math.random() * Math.PI,
          Math.random() * Math.PI
        );

        sheetGroup.add(mesh);
        floatingSheets.push({
          mesh,
          baseX,
          baseY,
          rotSpeedX: (Math.random() - 0.5) * 0.004,
          rotSpeedY: (Math.random() - 0.5) * 0.006,
          floatSpeed: 0.35 + Math.random() * 0.45,
          phase: Math.random() * Math.PI * 2,
        });
      }

      const particleCount = isMobile ? 36 : 64;
      const particlePositions = new Float32Array(particleCount * 3);
      for (let i = 0; i < particleCount; i++) {
        particlePositions[i * 3] = (Math.random() - 0.5) * 24;
        particlePositions[i * 3 + 1] = (Math.random() - 0.5) * 16;
        particlePositions[i * 3 + 2] = -8 + Math.random() * 11;
      }
      const particleGeo = new THREE.BufferGeometry();
      particleGeo.setAttribute(
        "position",
        new THREE.BufferAttribute(particlePositions, 3)
      );
      const particleMat = new THREE.PointsMaterial({
        color: 0xd17e8e,
        size: 0.075,
        transparent: true,
        opacity: 0.34,
      });
      const particles = new THREE.Points(particleGeo, particleMat);
      scene.add(particles);

      let targetMouseX = 0;
      let targetMouseY = 0;
      let scrollOffset = 0;

      const handleMouseMove = (e: MouseEvent) => {
        targetMouseX = (e.clientX / window.innerWidth - 0.5) * 2;
        targetMouseY = -(e.clientY / window.innerHeight - 0.5) * 2;
      };

      const handleScroll = () => {
        scrollOffset = window.scrollY * 0.0015;
      };

      const handleResize = () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };

      if (!isMobile) {
        window.addEventListener("mousemove", handleMouseMove, {
          passive: true,
        });
      }
      window.addEventListener("scroll", handleScroll, { passive: true });
      window.addEventListener("resize", handleResize, { passive: true });

      const clock = new THREE.Clock();
      let lastFrameTime = 0;
      const frameInterval = 1000 / 30; // Smooth 30 FPS ambient backdrop frees main thread & GPU for 120Hz UI

      const animate = (now: number) => {
        frameId = requestAnimationFrame(animate);
        if (document.hidden) return;
        if (now - lastFrameTime < frameInterval) return;
        lastFrameTime = now;

        const elapsed = clock.getElapsedTime();

        camera.position.x += (targetMouseX * 1.15 - camera.position.x) * 0.06;
        camera.position.y +=
          (targetMouseY * 0.75 - scrollOffset * 0.6 - camera.position.y) * 0.06;
        camera.lookAt(0, -scrollOffset * 0.4, 0);

        for (const item of floatingSheets) {
          item.mesh.rotation.x += item.rotSpeedX * 1.8;
          item.mesh.rotation.y += item.rotSpeedY * 1.8;
          item.mesh.position.y =
            item.baseY +
            Math.sin(elapsed * item.floatSpeed + item.phase) * 0.55 +
            scrollOffset * 0.45;
          item.mesh.position.x =
            item.baseX +
            Math.cos(elapsed * item.floatSpeed * 0.7 + item.phase) * 0.35;
        }

        particles.rotation.y = elapsed * 0.025;
        renderer.render(scene, camera);
      };

      frameId = requestAnimationFrame(animate);

      cleanupScene = () => {
        cancelAnimationFrame(frameId);
        if (!isMobile) {
          window.removeEventListener("mousemove", handleMouseMove);
        }
        window.removeEventListener("scroll", handleScroll);
        window.removeEventListener("resize", handleResize);
        sheetGeo.dispose();
        for (const m of materials) m.dispose();
        particleGeo.dispose();
        particleMat.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    };

    const ric = (
      window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      }
    ).requestIdleCallback;

    let idleId: number | undefined;
    let timerId: ReturnType<typeof setTimeout> | undefined;

    if (typeof ric === "function") {
      idleId = ric(init, { timeout: 600 });
    } else {
      timerId = setTimeout(init, 250);
    }

    return () => {
      disposed = true;
      if (idleId !== undefined && "cancelIdleCallback" in window) {
        (
          window as Window & { cancelIdleCallback: (id: number) => void }
        ).cancelIdleCallback(idleId);
      }
      if (timerId !== undefined) clearTimeout(timerId);
      cleanupScene?.();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden opacity-85"
    />
  );
}

const ThreeStudioBackdrop = React.memo(ThreeStudioBackdropInner);
export default ThreeStudioBackdrop;
