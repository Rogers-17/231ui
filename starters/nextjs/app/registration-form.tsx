'use client';

import { getCounties } from '@231ui/core';
import { useActionState, type ReactElement } from 'react';
import { register, type RegisterState } from './actions';

const INITIAL: RegisterState = { status: 'idle' };

// Markup rules for server-rendered 231UI elements (no hydration mismatches):
// - give every control an explicit id (no generated ids);
// - render the error element yourself: <p className="lr-error" data-lr-error hidden />;
// - do not use normalized-name here: it would make the element add a hidden
//   input after the server render. The server action normalizes instead.
// - inputs are uncontrolled (defaultValue); the server action reads FormData.
export function RegistrationForm(): ReactElement {
  const [state, action, pending] = useActionState(register, INITIAL);

  return (
    <>
      <form action={action}>
        <div className="lr-field">
          <label className="lr-label" htmlFor="name">
            Full name
          </label>
          <input className="lr-input" id="name" name="name" autoComplete="name" required />
        </div>

        <lr-phone-input className="lr-field" required>
          <label className="lr-label" htmlFor="phone">
            Phone number
          </label>
          <p className="lr-hint" id="phone-hint">
            For example 0770 123 456.
          </p>
          <input
            className="lr-input lr-input--numeric"
            id="phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            aria-describedby="phone-hint"
            defaultValue=""
          />
          <p className="lr-error" id="phone-error" data-lr-error="" hidden />
        </lr-phone-input>

        <lr-county-select className="lr-field" required>
          <label className="lr-label" htmlFor="county">
            County
          </label>
          <select className="lr-select" id="county" name="county" defaultValue="">
            <option value="">Select a county</option>
            {getCounties().map((county) => (
              <option key={county.code} value={county.code}>
                {county.name}
              </option>
            ))}
          </select>
          <p className="lr-error" id="county-error" data-lr-error="" hidden />
        </lr-county-select>

        <lr-currency-input className="lr-field" required>
          <label className="lr-label" htmlFor="amount">
            Amount
          </label>
          <label className="lr-visually-hidden" htmlFor="currency">
            Currency
          </label>
          <div className="lr-input-group">
            <select className="lr-select" id="currency" name="currency" defaultValue="LRD">
              <option value="LRD">LRD</option>
              <option value="USD">USD</option>
            </select>
            <input
              className="lr-input lr-input--numeric"
              id="amount"
              name="amount"
              inputMode="decimal"
              defaultValue=""
            />
          </div>
          <p className="lr-error" id="amount-error" data-lr-error="" hidden />
        </lr-currency-input>

        <button className="lr-button lr-button--block" type="submit" disabled={pending}>
          Register
        </button>
      </form>

      <h2>What the server validated</h2>
      <output aria-live="polite">
        {state.status === 'idle' && 'Submit the form to see the server-validated values.'}
        {state.status === 'invalid' && state.errors.join('\n')}
        {state.status === 'ok' && state.lines.join('\n')}
      </output>
    </>
  );
}
