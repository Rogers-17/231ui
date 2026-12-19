import type { ReactElement } from 'react';
import { RegistrationForm } from './registration-form';

export default function Page(): ReactElement {
  return (
    <main id="main">
      <h1>Register</h1>
      <RegistrationForm />
    </main>
  );
}
