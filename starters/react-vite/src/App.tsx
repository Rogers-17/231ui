import { getCounties } from '@231ui/core';
import { useState, type FormEvent, type ReactElement } from 'react';

// Patterns used here (see INSTALL.md in the 231UI artifact folder):
// - Inputs are uncontrolled (defaultValue): React and the element never fight
//   over the value. Read values from FormData on submit.
// - Error elements are rendered by React with `data-lr-error`, so 231UI reuses
//   them instead of inserting nodes into React-managed markup.
// - Labels use htmlFor/id; hints are linked with aria-describedby.
export function App(): ReactElement {
  const [dark, setDark] = useState(false);
  const [result, setResult] = useState('Submit the form to see the form data.');

  function toggleTheme(): void {
    const next = !dark;
    document.documentElement.setAttribute('data-lr-theme', next ? 'dark' : 'light');
    setDark(next);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>): void {
    // Runs only when every 231UI element is valid; the browser blocks otherwise.
    // Replace this with a request to your server, which must re-validate.
    event.preventDefault();
    const lines: string[] = [];
    new FormData(event.currentTarget).forEach((value, name) => {
      lines.push(`${name} = ${typeof value === 'string' ? value : value.name}`);
    });
    setResult(lines.join('\n'));
  }

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to the form
      </a>
      <header className="site-header">
        <p className="site-name">Your app</p>
        <button
          className="lr-button lr-button--secondary lr-button--sm"
          type="button"
          aria-pressed={dark}
          onClick={toggleTheme}
        >
          Dark theme
        </button>
      </header>

      <main id="main">
        <h1>Register</h1>
        <form onSubmit={onSubmit}>
          <div className="lr-field">
            <label className="lr-label" htmlFor="name">
              Full name
            </label>
            <input className="lr-input" id="name" name="name" autoComplete="name" required />
          </div>

          <lr-phone-input className="lr-field" required normalized-name="phone_e164">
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
            <p className="lr-error" data-lr-error="" hidden />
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
            <p className="lr-error" data-lr-error="" hidden />
          </lr-county-select>

          <lr-currency-input className="lr-field" required normalized-name="amount_decimal">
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
            <p className="lr-error" data-lr-error="" hidden />
          </lr-currency-input>

          <button className="lr-button lr-button--block" type="submit">
            Register
          </button>
        </form>

        <h2>What your server would receive</h2>
        <output aria-live="polite">{result}</output>
      </main>
    </>
  );
}
