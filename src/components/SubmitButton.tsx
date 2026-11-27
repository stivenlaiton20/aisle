'use client';

import type { ButtonHTMLAttributes } from 'react';
import { useFormStatus } from 'react-dom';

/**
 * A submit button that is disabled while its form is being handled, so a
 * double click cannot send the same change twice.
 */
export function SubmitButton({ disabled, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  const { pending } = useFormStatus();
  return <button type="submit" {...props} disabled={pending || disabled} aria-disabled={pending || disabled} />;
}
