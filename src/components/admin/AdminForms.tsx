'use client';

import { useActionState } from 'react';
import { grantAction, resetLinkAction, type AdminState } from '@/app/actions/admin';

export function GrantForm({ userId, defaultDate, label }: { userId: string; defaultDate: string; label: string }) {
  const [state, action, pending] = useActionState<AdminState, FormData>(grantAction, null);
  return (
    <form action={action} className="admin-inline">
      <input type="hidden" name="userId" value={userId} />
      <input type="date" name="until" defaultValue={defaultDate} required className="input" aria-label={label} />
      <button type="submit" className="btn btn-sm" disabled={pending}>{label}</button>
      {state?.ok && <span className="ok">✓</span>}
      {state?.error && <span className="error">{state.error}</span>}
    </form>
  );
}

export function ResetLinkForm({ userId, label, linkLabel }: { userId: string; label: string; linkLabel: string }) {
  const [state, action, pending] = useActionState<AdminState, FormData>(resetLinkAction, null);
  return (
    <form action={action} className="admin-inline">
      <input type="hidden" name="userId" value={userId} />
      <button type="submit" className="btn btn-ghost btn-sm" disabled={pending}>{label}</button>
      {state?.link && <input className="input mono reset-link" readOnly value={state.link} onFocus={(e) => e.currentTarget.select()} aria-label={linkLabel} />}
    </form>
  );
}
