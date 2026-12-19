import { useEffect } from 'react';
import {
  getCubeCameraSnapshot,
  projectCubeWallPoint,
  subscribeCubeCamera,
} from '../utils/cubeCameraBridge';

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const smoothstep = (t) => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};

/**
 * Flies off-screen dashboard / profile cards out to the left & right inner
 * walls of the 3D cube and projects them onto the live cube wall plane so
 * they move in lockstep with mouse-driven cube perspective (like notices
 * pinned onto the inner walls of a 3D notice board).
 */
export default function useCubeScrollPlanes(containerRef, enabled = true, layoutKey = 0) {
  useEffect(() => {
    const root = containerRef?.current;
    if (!root || !enabled) return undefined;

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reduceMotion) return undefined;

    let slots = [];
    let viewW = Math.max(1, window.innerWidth);
    let viewH = Math.max(1, window.innerHeight);
    let sideMargin = 0;
    let rafId = 0;
    let lastTs = 0;
    let hasPinned = false;
    const stateMap = new WeakMap();

    const clearPlane = (slot, plane) => {
      plane.style.transform = '';
      plane.style.transformOrigin = '';
      plane.style.opacity = '';
      plane.style.visibility = '';
      plane.style.pointerEvents = '';
      plane.style.willChange = '';
      plane.removeAttribute('data-cube-pinned');
      slot.style.position = '';
      slot.style.zIndex = '';
    };

    const measureSlots = () => {
      viewW = Math.max(1, window.innerWidth);
      viewH = Math.max(1, window.innerHeight);
      const rootRect = root.getBoundingClientRect();
      sideMargin = Math.max(0, (viewW - Math.min(viewW, rootRect.width - 48)) * 0.5);

      const scrollY = window.scrollY;
      const found = root.querySelectorAll('[data-cube-slot]');
      slots = Array.from(found)
        .map((slot, index) => {
          const plane = slot.querySelector('[data-cube-plane]') || slot.firstElementChild;
          if (!plane) return null;
          const rect = slot.getBoundingClientRect();
          if (!stateMap.has(plane)) {
            stateMap.set(plane, {
              ty: 0,
              tx: 0,
              tz: 0,
              rx: 0,
              ry: 0,
              sc: 1,
              op: 1,
              bay: 0,
              active: false,
              pinned: false,
            });
          }
          const itemCenterX = rect.left + rect.width * 0.5;
          const centerOffset = clamp((itemCenterX - viewW * 0.5) / (viewW * 0.5), -1, 1);
          const wallSide =
            centerOffset < -0.08 ? -1 : centerOffset > 0.08 ? 1 : index % 2 === 0 ? -1 : 1;

          return {
            slot,
            plane,
            top: rect.top + scrollY,
            height: rect.height,
            width: Math.max(120, rect.width),
            centerX: itemCenterX,
            wallSide,
          };
        })
        .filter(Boolean);
    };

    const computeWallState = (item, overshoot, direction, scrollY, cam) => {
      const fold = smoothstep(overshoot / 190);
      const bay = Math.max(0, (overshoot - 190) / 300);
      const clampedBay = Math.min(bay, 2.1);
      const bayFade = smoothstep(1 - bay / 2.2);

      if (sideMargin >= 115) {
        const pinScale = clamp((sideMargin * 0.78) / (item.width * 0.42), 0.22, 0.36);
        const perspScale = 1050 / (1050 + 150 + clampedBay * 55);
        const projectedHalfW = item.width * pinScale * perspScale * 0.42 * 0.5;

        // 3D anchor directly on the cube's left/right inner wall
        const wx = item.wallSide * (cam.roomHalfX - 0.16);
        const wz = -0.15 - clampedBay * 1.95;
        const wy = direction * (2.05 - clampedBay * 0.72);
        const projected = projectCubeWallPoint(wx, wy, wz, viewW, viewH);

        const wallPad = Math.max(16, Math.min(44, sideMargin * 0.2));
        const fallbackX =
          item.wallSide < 0
            ? wallPad + projectedHalfW
            : viewW - wallPad - projectedHalfW;
        const fallbackY =
          direction > 0
            ? Math.min(165, viewH * 0.19) + clampedBay * Math.min(115, viewH * 0.13)
            : viewH - Math.min(165, viewH * 0.19) - clampedBay * Math.min(115, viewH * 0.13);

        const rawWallX = projected ? projected.x : fallbackX;
        const wallCenterX =
          item.wallSide < 0
            ? clamp(rawWallX, wallPad + projectedHalfW * 0.7, sideMargin - projectedHalfW - 12)
            : clamp(
                rawWallX,
                viewW - sideMargin + projectedHalfW + 12,
                viewW - wallPad - projectedHalfW * 0.7
              );

        const wallCenterY = projected
          ? clamp(projected.y, 76, viewH - 76)
          : fallbackY;

        const targetTx = wallCenterX - item.centerX;
        const currentCenterY = item.top - scrollY + item.height * 0.5;
        const targetTy = wallCenterY - currentCenterY;

        // Match the live cube wall tilt as the camera moves with the cursor
        const wallRy = -item.wallSide * 65 - cam.pointerX * 7.5;
        const wallRx = direction * 5 - cam.pointerY * 5.5;

        return {
          mode: direction > 0 ? 'top' : 'bottom',
          tx: targetTx * fold,
          ty: targetTy * fold,
          tz: -fold * 150 - clampedBay * 55,
          rx: wallRx * fold,
          ry: wallRy * fold,
          sc: 1 - fold * (1 - pinScale) - clampedBay * 0.03,
          op: (1 - fold * 0.65) * bayFade,
          bay: clampedBay,
          origin: '50% 50%',
        };
      }

      // Narrow / mobile fallback: tuck cleanly onto upper/lower cube rim strictly outside active content
      const targetBottom = 38 - clampedBay * 18;
      const targetTop = viewH - 38 + clampedBay * 18;
      const rectTop = item.top - scrollY;
      const rectBottom = rectTop + item.height;
      const ty = direction > 0 ? (targetBottom - rectBottom) * fold : (targetTop - rectTop) * fold;

      return {
        mode: direction > 0 ? 'top' : 'bottom',
        tx: 0,
        ty,
        tz: -fold * 210 - clampedBay * 60,
        rx: direction * fold * 66 - cam.pointerY * 4 * fold,
        ry: -cam.pointerX * 4 * fold,
        sc: 1 - fold * 0.22 - clampedBay * 0.06,
        op: (1 - fold * 0.74) * bayFade,
        bay: clampedBay,
        origin: direction > 0 ? '50% 100%' : '50% 0%',
      };
    };

    const computeTargetState = (item, scrollY, cam) => {
      const rectTop = item.top - scrollY;
      const rectBottom = rectTop + item.height;

      const topTrigger = Math.min(150, viewH * 0.17);
      const bottomTrigger = viewH - Math.min(150, viewH * 0.17);

      const topGate = clamp((54 - rectTop) / 44, 0, 1);
      if (rectBottom < topTrigger && topGate > 0.001) {
        const overshoot = (topTrigger - rectBottom) * topGate;
        return computeWallState(item, overshoot, 1, scrollY, cam);
      }

      const bottomGate = clamp((rectBottom - (viewH - 18)) / 48, 0, 1);
      if (rectTop > bottomTrigger && bottomGate > 0.001) {
        const overshoot = (rectTop - bottomTrigger) * bottomGate;
        return computeWallState(item, overshoot, -1, scrollY, cam);
      }

      return {
        mode: 'center',
        tx: 0,
        ty: 0,
        tz: 0,
        rx: 0,
        ry: 0,
        sc: 1,
        op: 1,
        bay: 0,
        origin: '50% 50%',
      };
    };

    const applyState = (slot, plane, st, mode, origin) => {
      const settled =
        Math.abs(st.ty) < 0.35 &&
        Math.abs(st.tx) < 0.35 &&
        Math.abs(st.tz) < 0.5 &&
        Math.abs(st.rx) < 0.15 &&
        Math.abs(st.ry) < 0.15 &&
        Math.abs(st.sc - 1) < 0.001 &&
        st.op > 0.995;

      if (settled && mode === 'center') {
        st.pinned = false;
        if (st.active) {
          st.active = false;
          clearPlane(slot, plane);
        }
        slot.style.position = 'relative';
        slot.style.zIndex = '20';
        return;
      }

      st.active = true;
      if (st.op <= 0.015) {
        st.pinned = false;
        plane.style.visibility = 'hidden';
        plane.style.pointerEvents = 'none';
        return;
      }

      plane.style.visibility = 'visible';
      plane.style.willChange = 'transform, opacity';
      plane.style.transformOrigin = origin || '50% 50%';
      plane.style.transform = `translate3d(${st.tx.toFixed(2)}px, ${st.ty.toFixed(2)}px, 0) perspective(1050px) translate3d(0, 0, ${st.tz.toFixed(2)}px) rotateX(${st.rx.toFixed(2)}deg) rotateY(${st.ry.toFixed(2)}deg) scale(${st.sc.toFixed(4)})`;
      plane.style.opacity = st.op.toFixed(3);

      const isPinned = Math.abs(st.ry) > 15 || Math.abs(st.rx) > 18;
      st.pinned = isPinned;
      plane.style.pointerEvents = isPinned ? 'none' : '';
      slot.style.position = 'relative';
      if (isPinned) {
        plane.setAttribute('data-cube-pinned', mode);
        slot.style.zIndex = String(Math.max(1, Math.round(8 - st.bay * 3)));
      } else {
        plane.removeAttribute('data-cube-pinned');
        slot.style.zIndex = '20';
      }
    };

    const syncPinnedToCamera = (cam) => {
      if (!hasPinned) return;
      const scrollY = window.scrollY;
      for (let i = 0; i < slots.length; i++) {
        const item = slots[i];
        const st = stateMap.get(item.plane);
        if (!st || !st.pinned) continue;
        const target = computeTargetState(item, scrollY, cam);
        if (target.mode === 'center') continue;
        // Track live cube camera wall movement 1:1 on the exact same WebGL frame
        if (
          Math.abs(target.tx - st.tx) < 0.05 &&
          Math.abs(target.ty - st.ty) < 0.05 &&
          Math.abs(target.rx - st.rx) < 0.02 &&
          Math.abs(target.ry - st.ry) < 0.02
        ) {
          continue;
        }
        st.tx = target.tx;
        st.ty = target.ty;
        st.rx = target.rx;
        st.ry = target.ry;
        applyState(item.slot, item.plane, st, target.mode, target.origin);
      }
    };

    const applyInitialSnap = () => {
      const scrollY = window.scrollY;
      const cam = getCubeCameraSnapshot();
      let pinnedAny = false;
      for (let i = 0; i < slots.length; i++) {
        const item = slots[i];
        const st = stateMap.get(item.plane);
        const target = computeTargetState(item, scrollY, cam);
        st.ty = target.ty;
        st.tx = target.tx;
        st.tz = target.tz;
        st.rx = target.rx;
        st.ry = target.ry;
        st.sc = target.sc;
        st.op = target.op;
        st.bay = target.bay;
        applyState(item.slot, item.plane, st, target.mode, target.origin);
        if (st.pinned) pinnedAny = true;
      }
      hasPinned = pinnedAny;
    };

    const tick = (ts) => {
      rafId = 0;
      if (document.hidden) return;
      const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 1 / 60;
      lastTs = ts;

      const damp = 1 - Math.exp(-dt * 15);
      const scrollY = window.scrollY;
      const cam = getCubeCameraSnapshot();
      let moving = false;
      let pinnedAny = false;

      for (let i = 0; i < slots.length; i++) {
        const item = slots[i];
        const st = stateMap.get(item.plane);
        const target = computeTargetState(item, scrollY, cam);

        const dTy = target.ty - st.ty;
        const dTx = target.tx - st.tx;
        const dTz = target.tz - st.tz;
        const dRx = target.rx - st.rx;
        const dRy = target.ry - st.ry;
        const dSc = target.sc - st.sc;
        const dOp = target.op - st.op;

        if (
          Math.abs(dTy) > 0.3 ||
          Math.abs(dTx) > 0.3 ||
          Math.abs(dTz) > 0.4 ||
          Math.abs(dRx) > 0.12 ||
          Math.abs(dRy) > 0.12 ||
          Math.abs(dSc) > 0.0008 ||
          Math.abs(dOp) > 0.004
        ) {
          st.ty += dTy * damp;
          st.tx += dTx * damp;
          st.tz += dTz * damp;
          st.rx += dRx * damp;
          st.ry += dRy * damp;
          st.sc += dSc * damp;
          st.op += dOp * damp;
          st.bay = target.bay;
          moving = true;
        } else {
          st.ty = target.ty;
          st.tx = target.tx;
          st.tz = target.tz;
          st.rx = target.rx;
          st.ry = target.ry;
          st.sc = target.sc;
          st.op = target.op;
          st.bay = target.bay;
        }

        applyState(item.slot, item.plane, st, target.mode, target.origin);
        if (st.pinned) pinnedAny = true;
      }

      hasPinned = pinnedAny;

      if (moving) {
        rafId = requestAnimationFrame(tick);
      } else {
        lastTs = 0;
      }
    };

    const wake = () => {
      if (!rafId && !document.hidden) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const onScroll = () => {
      wake();
    };

    const onResize = () => {
      measureSlots();
      wake();
    };

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            measureSlots();
            wake();
          })
        : null;
    ro?.observe(root);

    const unsubCamera = subscribeCubeCamera((cam) => {
      if (!rafId) syncPinnedToCamera(cam);
    });

    measureSlots();
    applyInitialSnap();

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(rafId);
      unsubCamera();
      ro?.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      slots.forEach((item) => clearPlane(item.slot, item.plane));
    };
  }, [containerRef, enabled, layoutKey]);
}
