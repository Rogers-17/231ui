// JSX typings for 231UI elements in React 19 (and Next.js). Types only: this
// entry adds no runtime code and 231UI has no React dependency. React 19
// passes unknown attributes on custom elements through to the DOM, so no
// wrapper component is needed.
//
// Activate once per project, for example in src/231ui.d.ts:
//   import type {} from '@231ui/web/react';
import type { DetailedHTMLProps, HTMLAttributes } from 'react';
import type {
  LrCountySelect,
  LrCurrencyInput,
  LrDialog,
  LrDropdown,
  LrPhoneInput,
  LrTabs,
  LrToastRegion,
} from './classes.js';

/** Attributes shared by every 231UI form element. */
export type LrElementProps<T extends HTMLElement> = DetailedHTMLProps<HTMLAttributes<T>, T> & {
  required?: boolean;
  disabled?: boolean;
  'normalized-name'?: string;
};

export type LrPhoneInputProps = LrElementProps<LrPhoneInput> & {
  format?: 'none' | 'international' | 'national';
  'allow-unallocated'?: boolean;
};

export type LrCountySelectProps = LrElementProps<LrCountySelect> & {
  name?: string;
  label?: string;
  placeholder?: string;
};

export type LrCurrencyInputProps = LrElementProps<LrCurrencyInput> & {
  currency?: 'LRD' | 'USD';
  format?: 'none' | 'grouped';
  'allow-negative'?: boolean;
};

/** Attributes of the interactive elements. */
export type LrDialogProps = DetailedHTMLProps<HTMLAttributes<LrDialog>, LrDialog> & {
  'light-dismiss'?: boolean;
};

export type LrDropdownProps = DetailedHTMLProps<HTMLAttributes<LrDropdown>, LrDropdown>;

export type LrTabsProps = DetailedHTMLProps<HTMLAttributes<LrTabs>, LrTabs> & {
  label?: string;
  selected?: number | string;
};

export type LrToastRegionProps = DetailedHTMLProps<HTMLAttributes<LrToastRegion>, LrToastRegion> & {
  'data-msg-close'?: string;
};

declare module 'react' {
  // eslint-disable-next-line @typescript-eslint/no-namespace -- React's JSX namespace must be augmented
  namespace JSX {
    interface IntrinsicElements {
      'lr-phone-input': LrPhoneInputProps;
      'lr-county-select': LrCountySelectProps;
      'lr-currency-input': LrCurrencyInputProps;
      'lr-dialog': LrDialogProps;
      'lr-dropdown': LrDropdownProps;
      'lr-tabs': LrTabsProps;
      'lr-toast-region': LrToastRegionProps;
    }
  }
}
