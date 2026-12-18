// JSX typings for 231UI elements. React 19 passes unknown attributes on custom
// elements through to the DOM, so no wrapper package is needed.
import type { LrCountySelect, LrCurrencyInput, LrPhoneInput } from '@231ui/web';
import type { DetailedHTMLProps, HTMLAttributes } from 'react';

type LrElementProps<T extends HTMLElement> = DetailedHTMLProps<HTMLAttributes<T>, T> & {
  required?: boolean;
  disabled?: boolean;
  'normalized-name'?: string;
};

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'lr-phone-input': LrElementProps<LrPhoneInput> & {
        format?: 'none' | 'international' | 'national';
        'allow-unallocated'?: boolean;
      };
      'lr-county-select': LrElementProps<LrCountySelect> & {
        name?: string;
        label?: string;
        placeholder?: string;
      };
      'lr-currency-input': LrElementProps<LrCurrencyInput> & {
        currency?: 'LRD' | 'USD';
        format?: 'none' | 'grouped';
        'allow-negative'?: boolean;
      };
    }
  }
}
