import { RefObject, useCallback, useEffect, useState } from 'react';

interface FullscreenDocument extends Document {
  webkitFullscreenElement?: Element | null;
  mozFullScreenElement?: Element | null;
  msFullscreenElement?: Element | null;
  webkitFullscreenEnabled?: boolean;
  mozFullScreenEnabled?: boolean;
  msFullscreenEnabled?: boolean;
  webkitExitFullscreen?: () => Promise<void> | void;
  mozCancelFullScreen?: () => Promise<void> | void;
  msExitFullscreen?: () => Promise<void> | void;
}

interface FullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
  mozRequestFullScreen?: () => Promise<void> | void;
  msRequestFullscreen?: () => Promise<void> | void;
}

function getNativeFullscreenElement(): Element | null {
  if (typeof document === 'undefined') return null;
  const doc = document as FullscreenDocument;
  return (
    doc.fullscreenElement ??
    doc.webkitFullscreenElement ??
    doc.mozFullScreenElement ??
    doc.msFullscreenElement ??
    null
  );
}

export function isNativeFullscreenSupported(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as FullscreenDocument;
  const root = document.documentElement as FullscreenElement;
  const enabled =
    doc.fullscreenEnabled ??
    doc.webkitFullscreenEnabled ??
    doc.mozFullScreenEnabled ??
    doc.msFullscreenEnabled;
  const hasFn =
    typeof root.requestFullscreen === 'function' ||
    typeof root.webkitRequestFullscreen === 'function' ||
    typeof root.mozRequestFullScreen === 'function' ||
    typeof root.msRequestFullscreen === 'function';
  return enabled !== false && hasFn;
}

function fireResize(): void {
  window.dispatchEvent(new Event('resize'));
  window.setTimeout(() => window.dispatchEvent(new Event('resize')), 80);
  window.setTimeout(() => window.dispatchEvent(new Event('resize')), 240);
}

function syncFallbackClasses(active: boolean): void {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('verdant-fs-fallback', active);
  document.body?.classList.toggle('verdant-fs-fallback', active);
}

async function tryNativeRequestOnElement(el: FullscreenElement): Promise<boolean> {
  if (typeof el.requestFullscreen === 'function') {
    try {
      await el.requestFullscreen({ navigationUI: 'hide' });
      if (getNativeFullscreenElement()) return true;
    } catch {
      // Retry without FullscreenOptions (required on some Android WebViews / older engines)
      try {
        await el.requestFullscreen();
        if (getNativeFullscreenElement()) return true;
      } catch {
        // Fall through to vendor prefixes
      }
    }
  }
  if (typeof el.webkitRequestFullscreen === 'function') {
    try {
      await el.webkitRequestFullscreen();
      if (getNativeFullscreenElement()) return true;
    } catch {
      // Continue
    }
  }
  if (typeof el.mozRequestFullScreen === 'function') {
    try {
      await el.mozRequestFullScreen();
      if (getNativeFullscreenElement()) return true;
    } catch {
      // Continue
    }
  }
  if (typeof el.msRequestFullscreen === 'function') {
    try {
      await el.msRequestFullscreen();
      if (getNativeFullscreenElement()) return true;
    } catch {
      // Continue
    }
  }
  return Boolean(getNativeFullscreenElement());
}

export interface FullscreenController {
  isFullscreen: boolean;
  isNative: boolean;
  isFallback: boolean;
  enter: () => Promise<void>;
  exit: () => Promise<void>;
  toggle: () => Promise<void>;
}

/**
 * Cross-browser Fullscreen manager for desktop, mobile, Android WebViews, and embedded web views.
 * Tries multi-element native Fullscreen API without brittle options first, then gracefully
 * activates an edge-to-edge locked-viewport theater mode when native fullscreen is blocked.
 */
export function useFullscreen(targetRef?: RefObject<HTMLElement | null>): FullscreenController {
  const [isNative, setIsNative] = useState<boolean>(() => Boolean(getNativeFullscreenElement()));
  const [isFallback, setIsFallback] = useState<boolean>(false);

  useEffect(() => {
    const syncNative = () => {
      const active = Boolean(getNativeFullscreenElement());
      setIsNative(active);
      if (active) {
        setIsFallback(false);
        syncFallbackClasses(false);
      }
      fireResize();
    };

    document.addEventListener('fullscreenchange', syncNative);
    document.addEventListener('webkitfullscreenchange', syncNative);
    document.addEventListener('mozfullscreenchange', syncNative);
    document.addEventListener('MSFullscreenChange', syncNative);
    return () => {
      document.removeEventListener('fullscreenchange', syncNative);
      document.removeEventListener('webkitfullscreenchange', syncNative);
      document.removeEventListener('mozfullscreenchange', syncNative);
      document.removeEventListener('MSFullscreenChange', syncNative);
      syncFallbackClasses(false);
    };
  }, []);

  const enter = useCallback(async () => {
    if (getNativeFullscreenElement()) {
      setIsNative(true);
      setIsFallback(false);
      syncFallbackClasses(false);
      fireResize();
      return;
    }

    if (isNativeFullscreenSupported()) {
      const candidates: FullscreenElement[] = [];
      const pushUnique = (el: HTMLElement | null | undefined) => {
        if (el && !candidates.includes(el as FullscreenElement)) {
          candidates.push(el as FullscreenElement);
        }
      };
      pushUnique(targetRef?.current);
      pushUnique(document.documentElement);
      pushUnique(document.body);

      for (const el of candidates) {
        const ok = await tryNativeRequestOnElement(el);
        if (ok) {
          setIsNative(true);
          setIsFallback(false);
          syncFallbackClasses(false);
          fireResize();
          return;
        }
      }

      // Give WebKit / Android Chrome one animation frame to update fullscreenElement if resolved async
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      if (getNativeFullscreenElement()) {
        setIsNative(true);
        setIsFallback(false);
        syncFallbackClasses(false);
        fireResize();
        return;
      }
    }

    // Embedded iframe / iOS Safari fallback: lock viewport edge-to-edge & collapse address bar
    syncFallbackClasses(true);
    setIsFallback(true);
    try {
      window.scrollTo(0, 1);
    } catch {
      // Ignore scroll restriction in iframes
    }
    fireResize();
  }, [targetRef]);

  const exit = useCallback(async () => {
    const doc = document as FullscreenDocument;
    if (getNativeFullscreenElement()) {
      try {
        if (typeof doc.exitFullscreen === 'function') {
          await doc.exitFullscreen();
        } else if (typeof doc.webkitExitFullscreen === 'function') {
          await doc.webkitExitFullscreen();
        } else if (typeof doc.mozCancelFullScreen === 'function') {
          await doc.mozCancelFullScreen();
        } else if (typeof doc.msExitFullscreen === 'function') {
          await doc.msExitFullscreen();
        }
      } catch {
        // Ignore exit failures
      }
    }
    syncFallbackClasses(false);
    setIsNative(false);
    setIsFallback(false);
    fireResize();
  }, []);

  const toggle = useCallback(async () => {
    if (getNativeFullscreenElement() || isFallback) {
      await exit();
    } else {
      await enter();
    }
  }, [enter, exit, isFallback]);

  return {
    isFullscreen: isNative || isFallback,
    isNative,
    isFallback,
    enter,
    exit,
    toggle,
  };
}
