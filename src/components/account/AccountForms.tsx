'use client';

import { useActionState } from 'react';
import { deleteAccountAction, passwordAction, usernameAction } from '@/app/actions/account';
import type { FormState } from '@/app/actions/auth';
import type { Dict } from '@/lib/i18n/dict';
import { errorText } from '../auth/AuthForms';

interface T {
  auth: Dict['auth'];
  account: Dict['account'];
}

function Message({ state, t }: { state: FormState; t: T }) {
  if (state?.ok) return <p className="ok" role="status">{t.account.saved}</p>;
  if (!state?.error) return null;
  const msg =
    state.error === 'activeSubscription' ? t.account.activeSub : state.error === 'confirm' ? t.account.confirmMismatch : errorText(t.auth, state.error);
  return <p className="error" role="alert">{msg}</p>;
}

export function UsernameForm({ t, username, domain }: { t: T; username: string; domain: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(usernameAction, null);
  return (
    <form action={action} className="form-stack">
      <div className="field">
        <label htmlFor="acc-username">{t.account.username}</label>
        <div className="prefixed">
          <span className="mono muted">{domain}/</span>
          <input id="acc-username" name="username" defaultValue={username} required minLength={3} maxLength={24} autoCapitalize="none" spellCheck={false} />
        </div>
        <p className="hint">{t.auth.usernameHint}</p>
      </div>
      <Message state={state} t={t} />
      <button type="submit" className="btn btn-ghost btn-sm" disabled={pending}>{t.account.saveUsername}</button>
    </form>
  );
}

export function PasswordForm({ t }: { t: T }) {
  const [state, action, pending] = useActionState<FormState, FormData>(passwordAction, null);
  return (
    <form action={action} className="form-stack">
      <div className="field">
        <label htmlFor="acc-current">{t.account.currentPassword}</label>
        <input id="acc-current" name="current" type="password" required autoComplete="current-password" />
      </div>
      <div className="field">
        <label htmlFor="acc-next">{t.account.newPassword}</label>
        <input id="acc-next" name="next" type="password" required minLength={10} autoComplete="new-password" />
        <p className="hint">{t.auth.passwordHint}</p>
      </div>
      <Message state={state} t={t} />
      <button type="submit" className="btn btn-ghost btn-sm" disabled={pending}>{t.account.changePassword}</button>
    </form>
  );
}

export function DeleteForm({ t }: { t: T }) {
  const [state, action, pending] = useActionState<FormState, FormData>(deleteAccountAction, null);
  return (
    <form action={action} className="form-stack">
      <p className="muted">{t.account.deleteText}</p>
      <div className="field">
        <label htmlFor="acc-confirm">{t.account.deleteConfirm}</label>
        <input id="acc-confirm" name="confirm" required autoComplete="off" />
      </div>
      <Message state={state} t={t} />
      <button type="submit" className="btn btn-danger btn-sm" disabled={pending}>{t.account.deleteCta}</button>
    </form>
  );
}
