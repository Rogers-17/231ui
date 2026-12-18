type Validatable = HTMLElement & {
  readonly validity: ValidityState;
  readonly disabled?: boolean;
};

const pending = new WeakSet<object>();

function isValidatable(element: Element): element is Validatable {
  return element instanceof HTMLElement && 'validity' in element;
}

/**
 * After a submit attempt (one `invalid` event per invalid control), focuses the
 * first invalid control of the form in DOM order, once. Runs in a later task so
 * the browser's own validation step has finished first.
 */
export function focusFirstInvalidSoon(control: HTMLInputElement | HTMLSelectElement): void {
  const form = control.form;
  const scope: object = form ?? control;
  if (pending.has(scope)) return;
  pending.add(scope);
  setTimeout(() => {
    pending.delete(scope);
    const candidates: Element[] = form ? Array.from(form.elements) : [control];
    const first = candidates.find(
      (element) => isValidatable(element) && !element.disabled && !element.validity.valid,
    );
    if (first instanceof HTMLElement && document.activeElement !== first) first.focus();
  }, 0);
}
