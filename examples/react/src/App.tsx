import { getCounties } from '@231ui/core';
import type { LrPhoneInput, ValidateEventDetail } from '@231ui/web';
import { useEffect, useRef, useState, type FormEvent, type ReactElement } from 'react';

// Patterns shown here:
// - Inputs are uncontrolled (defaultValue), so React and the element never
//   fight over the value. Read values from FormData on submit.
// - Error elements are rendered by React with `data-lr-error`, so the element
//   reuses them instead of inserting nodes into React-managed markup.
// - `lr-validate` is a custom event: listen with a ref and addEventListener.
export function App(): ReactElement {
  const [renders, setRenders] = useState(1);
  const [phoneState, setPhoneState] = useState<ValidateEventDetail | null>(null);
  const [result, setResult] = useState('Submit the form to see the form data.');
  const phoneRef = useRef<LrPhoneInput>(null);

  useEffect(() => {
    const element = phoneRef.current;
    if (!element) return;
    const onValidate = (event: CustomEvent<ValidateEventDetail>): void => {
      setPhoneState(event.detail);
    };
    element.addEventListener('lr-validate', onValidate);
    return () => element.removeEventListener('lr-validate', onValidate);
  }, []);

  function onSubmit(event: FormEvent<HTMLFormElement>): void {
    // Runs only when every 231UI element is valid; the browser blocks otherwise.
    event.preventDefault();
    const lines: string[] = [];
    new FormData(event.currentTarget).forEach((value, name) => {
      lines.push(`${name} = ${typeof value === 'string' ? value : value.name}`);
    });
    setResult(lines.join('\n'));
  }

  return (
    <main>
      <h1>Payment details</h1>
      <form onSubmit={onSubmit}>
        <lr-phone-input
          ref={phoneRef}
          className="lr-field"
          required
          format="international"
          normalized-name="phone_e164"
        >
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
            defaultValue=""
            aria-describedby="phone-hint"
          />
          <p className="lr-error" data-lr-error="" hidden />
        </lr-phone-input>
        <p className="lr-hint" id="phone-status">
          Phone status:{' '}
          {phoneState ? (phoneState.valid ? 'valid' : phoneState.code) : 'not checked'}
        </p>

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
          <p className="lr-error" data-lr-error="" hidden />
        </lr-county-select>

        <lr-currency-input
          className="lr-field"
          currency="LRD"
          required
          format="grouped"
          normalized-name="amount_decimal"
        >
          <label className="lr-label" htmlFor="amount">
            Amount (LRD)
          </label>
          <input className="lr-input lr-input--numeric" id="amount" name="amount" defaultValue="" />
          <p className="lr-error" data-lr-error="" hidden />
        </lr-currency-input>

        <div className="actions">
          <button className="lr-button" type="submit">
            Continue
          </button>
          <button
            className="lr-button lr-button--secondary"
            type="button"
            onClick={() => setRenders((count) => count + 1)}
          >
            Re-render ({renders})
          </button>
        </div>
      </form>

      <h2>What your server would receive</h2>
      <output aria-live="polite">{result}</output>
    </main>
  );
}
