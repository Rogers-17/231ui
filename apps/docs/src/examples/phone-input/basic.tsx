// React 19 or Next.js (in a 'use client' component). Register the elements
// once, after hydration, e.g. in your root layout: see the React and Next.js
// guides. Types: add `import type {} from '@231ui/web/react';` once.
import type { ReactElement } from 'react';

export function PhoneField(): ReactElement {
  return (
    <lr-phone-input className="lr-field" required>
      <label className="lr-label" htmlFor="phone">
        Phone number
      </label>
      <p className="lr-hint" id="phone-hint">
        For example 0770 123 456.
      </p>
      <input
        className="lr-input"
        id="phone"
        name="phone"
        aria-describedby="phone-hint"
        defaultValue=""
      />
      <p className="lr-error" id="phone-error" data-lr-error="" hidden />
    </lr-phone-input>
  );
}
