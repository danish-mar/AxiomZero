type DismissFn = () => void;

interface OverlayEntry {
  id: string;
  dismiss: DismissFn;
}

const stack: OverlayEntry[] = [];

/**
 * Push a modal/sheet dismiss handler onto the global overlay stack.
 * Android Back button (and Escape) pops the topmost active overlay first.
 */
export function registerOverlay(id: string, dismiss: DismissFn): () => void {
  const existingIdx = stack.findIndex((entry) => entry.id === id);
  if (existingIdx >= 0) {
    stack.splice(existingIdx, 1);
  }
  stack.push({ id, dismiss });
  return () => {
    const idx = stack.findIndex((entry) => entry.id === id);
    if (idx >= 0) {
      stack.splice(idx, 1);
    }
  };
}

export function dismissTopOverlay(): boolean {
  const top = stack.pop();
  if (!top) return false;
  top.dismiss();
  return true;
}

export function hasOpenOverlay(): boolean {
  return stack.length > 0;
}

export function __clearOverlaysForTests(): void {
  stack.length = 0;
}
