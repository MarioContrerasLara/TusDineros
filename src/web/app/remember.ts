// Choices remembered by this browser. It can refuse storage, for example in a strict private mode.
// The app then works, but forgets the choice when the page is closed.

export function recall(name: string): string | null {
  try {
    return localStorage.getItem(name);
  } catch {
    return null;
  }
}

export function remember(name: string, value: string) {
  try {
    localStorage.setItem(name, value);
  } catch {
    // Nothing to do: see above.
  }
}