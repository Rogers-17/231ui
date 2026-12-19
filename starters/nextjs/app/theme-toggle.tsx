'use client';

import { useState, type ReactElement } from 'react';

/** Switches 231UI between its light and dark themes (data-lr-theme). */
export function ThemeToggle(): ReactElement {
  const [dark, setDark] = useState(false);

  function toggle(): void {
    const next = !dark;
    document.documentElement.setAttribute('data-lr-theme', next ? 'dark' : 'light');
    setDark(next);
  }

  return (
    <button
      className="lr-button lr-button--secondary lr-button--sm"
      type="button"
      aria-pressed={dark}
      onClick={toggle}
    >
      Dark theme
    </button>
  );
}
