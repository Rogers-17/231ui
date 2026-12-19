'use client';

import { useEffect } from 'react';

/**
 * Registers the 231UI custom elements in the browser, after React has
 * hydrated the page. Loading them in an effect (rather than a top-level
 * import) guarantees the elements never change server-rendered markup before
 * hydration, so React sees exactly what the server sent.
 *
 * Until the script loads, the server-rendered form works as a plain HTML form.
 */
export function Load231UIElements(): null {
  useEffect(() => {
    void import('@231ui/web');
  }, []);
  return null;
}
