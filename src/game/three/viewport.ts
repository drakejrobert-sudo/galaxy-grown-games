import { Scene, WebGLRenderer, type PerspectiveCamera } from 'three';

interface Disposable { dispose(): void }

/** Resources and the drawing surface are owned by one mounted scene. */
export function createSpaceViewport(width: number, height: number, onContextLoss: () => void) {
  const renderer = new WebGLRenderer({ alpha: false, antialias: true, powerPreference: 'default' });
  const canvas = renderer.domElement;
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.setAttribute('aria-hidden', 'true');
  const scene = new Scene();
  const resources = new Set<Disposable>();
  let observer: ResizeObserver | undefined;
  let parent: HTMLElement | undefined;
  let disposed = false;
  let pixelRatioCap = 1.5;
  let slowTime = 0;
  let currentCamera: PerspectiveCamera | undefined;
  const loseContext = (event: Event) => {
    event.preventDefault();
    onContextLoss();
  };
  canvas.addEventListener('webglcontextlost', loseContext);

  function resize() {
    if (!parent?.clientWidth || !parent.clientHeight) return;
    const size = Math.min(parent.clientWidth / width, parent.clientHeight / height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pixelRatioCap));
    renderer.setSize(Math.round(width * size), Math.round(height * size), false);
  }

  return {
    scene,
    own<T extends Disposable>(resource: T): T {
      resources.add(resource);
      return resource;
    },
    attach(container: HTMLElement) {
      parent = container;
      container.append(canvas);
      resize();
      observer = new ResizeObserver(() => {
        resize();
        if (currentCamera) renderer.render(scene, currentCamera);
      });
      observer.observe(container);
    },
    render(camera: PerspectiveCamera, frameMilliseconds: number) {
      currentCamera = camera;
      slowTime = frameMilliseconds > 25 ? slowTime + frameMilliseconds : 0;
      if (slowTime >= 900 && pixelRatioCap > 0.85) {
        pixelRatioCap = Math.max(0.85, pixelRatioCap - 0.25);
        slowTime = 0;
        resize();
      }
      renderer.render(scene, camera);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      observer?.disconnect();
      parent = undefined;
      currentCamera = undefined;
      canvas.removeEventListener('webglcontextlost', loseContext);
      canvas.remove();
      scene.clear();
      for (const resource of resources) resource.dispose();
      resources.clear();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

export type SpaceViewport = ReturnType<typeof createSpaceViewport>;
