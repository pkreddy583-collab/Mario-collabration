import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ArrowLeft, Layers } from 'lucide-react';
import type { ArcadeGameCallbacks, ArcadeGameInstance, ArcadeGameModule } from './types';

/**
 * Clean Arcade Game Module Template.
 * Copy or edit this file to add new 3D Three.js games to src/hub.ts.
 */
export const gameTemplate: ArcadeGameModule = {
  meta: {
    id: 'custom-slot-lane-runner',
    title: 'Neon Lane Strike',
    subtitle: '4-Player Lane Run & Gun Slot',
    genre: 'Custom Slot',
    players: 'Up to 4 Players',
    description:
      'Modular starter template wired into the Arcade Hub mount() / unmount() loader. Prompt to build a 4-lane run-and-gun shooter or any new 3D game here next.',
    controlsSummary: ['4-Lane Track', 'Custom Slot Ready', 'Modular Template'],
    accentColor: 'cyan',
    isTemplate: true,
  },

  mount(container: HTMLElement, callbacks: ArcadeGameCallbacks): ArcadeGameInstance {
    container.innerHTML = '';

    const canvasHost = document.createElement('div');
    canvasHost.style.position = 'absolute';
    canvasHost.style.inset = '0';
    canvasHost.style.width = '100%';
    canvasHost.style.height = '100%';
    container.appendChild(canvasHost);

    const hudHost = document.createElement('div');
    hudHost.style.position = 'absolute';
    hudHost.style.inset = '0';
    hudHost.style.pointerEvents = 'none';
    container.appendChild(hudHost);

    const isSoftwareGl = (() => {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const w = Math.max(1, canvasHost.clientWidth);
    const h = Math.max(1, canvasHost.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    canvasHost.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x06101f);
    scene.fog = new THREE.FogExp2(0x06101f, 0.025);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(55, w / h, 0.1, 120);
    camera.position.set(0, 4.8, 10.5);
    camera.lookAt(0, 1.0, -4);

    const hemi = new THREE.HemisphereLight(0x38bdf8, 0x0f172a, 0.9);
    scene.add(hemi);
    const dir = new THREE.DirectionalLight(0xe0f2fe, 1.8);
    dir.position.set(6, 12, 8);
    scene.add(dir);

    // 4-Lane Highway Grid Preview
    const grid = new THREE.GridHelper(60, 30, 0x22d3ee, 0x1e293b);
    scene.add(grid);

    const laneColors = [0x38bdf8, 0xf43f5e, 0xfacc15, 0x4ade80];
    const runners: THREE.Group[] = [];
    laneColors.forEach((hex, idx) => {
      const x = (idx - 1.5) * 2.4;
      const laneStripe = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.04, 48),
        new THREE.MeshStandardMaterial({
          color: 0x0f172a,
          roughness: 0.4,
          metalness: 0.5,
        })
      );
      laneStripe.position.set(x, 0.02, -12);
      scene.add(laneStripe);

      const runner = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.45, 0),
        new THREE.MeshStandardMaterial({
          color: hex,
          emissive: hex,
          emissiveIntensity: 0.35,
          roughness: 0.25,
          metalness: 0.75,
        })
      );
      body.position.y = 0.85;
      runner.add(body);
      runner.position.set(x, 0, 1.2);
      scene.add(runner);
      runners.push(runner);
    });

    let disposed = false;
    let frameId = 0;
    const clock = new THREE.Clock();

    const onResize = () => {
      const nw = Math.max(1, canvasHost.clientWidth);
      const nh = Math.max(1, canvasHost.clientHeight);
      const asp = nw / nh;
      camera.aspect = asp;
      camera.fov = asp < 1 ? 62 : asp > 2.4 ? 45 : 55;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(canvasHost);
    onResize();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const t = clock.getElapsedTime();
      grid.position.z = (t * 6) % 2;
      runners.forEach((r, idx) => {
        r.position.y = Math.sin(t * 3.5 + idx * 1.1) * 0.22;
        r.rotation.y = t * 1.4 + idx;
      });
      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };
    frameId = requestAnimationFrame(tick);

    const root: Root = createRoot(hudHost);
    root.render(
      React.createElement(
        'div',
        {
          className:
            'pointer-events-none absolute inset-0 flex items-center justify-center p-4',
        },
        React.createElement(
          'div',
          {
            className:
              'pointer-events-auto max-h-[84dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-cyan-400/30 bg-slate-950/88 p-6 text-center shadow-2xl',
          },
          React.createElement(
            'div',
            { className: 'mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-400/15 text-cyan-300' },
            React.createElement(Layers, { className: 'h-5 w-5' })
          ),
          React.createElement(
            'p',
            { className: 'mt-3 text-xs font-semibold tracking-wider text-cyan-300 uppercase' },
            'Custom Game Slot · Template Ready'
          ),
          React.createElement(
            'h2',
            { className: 'font-display mt-1.5 text-2xl font-extrabold text-white sm:text-3xl' },
            'Neon Lane Strike'
          ),
          React.createElement(
            'p',
            { className: 'mt-2.5 text-xs leading-relaxed text-slate-300 sm:text-sm' },
            'This starter slot is wired into the Hub mount() and unmount() loader. Tell me what 3D game to build here next—like a 4-player lane run-and-gun shooter, hover racer, or arena brawler!'
          ),
          React.createElement(
            'button',
            {
              type: 'button',
              onClick: callbacks.onExitToLobby,
              className:
                'mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-cyan-400 px-6 py-2.5 text-sm font-bold text-slate-950 hover:bg-cyan-300',
            },
            React.createElement(ArrowLeft, { className: 'h-4 w-4' }),
            React.createElement('span', null, 'Back to Lobby')
          )
        )
      )
    );

    return {
      setSoundEnabled() {
        // Template placeholder hook
      },
      setControlMode() {
        // Template placeholder hook
      },
      unmount() {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        window.removeEventListener('resize', onResize);
        ro?.disconnect();
        root.unmount();
        scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry.dispose();
            if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
            else obj.material.dispose();
          }
        });
        renderer.dispose();
        container.innerHTML = '';
      },
    };
  },
};
