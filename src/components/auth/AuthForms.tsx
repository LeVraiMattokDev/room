'use client';

import Link from 'next/link';
import { useActionState, useEffect, useState } from 'react';
import { checkUsernameAction, loginAction, resetAction, signupAction, type FormState } from '@/app/actions/auth';
import type { Dict } from '@/lib/i18n/dict';
import { withLegalLinks } from '../LegalLinks';

type T = Dict['auth'];

export function errorText(t: T, code?: string): string | null {
  if (!code) return null;
  if (code in t.errors) return t.errors[code as keyof T['errors']];
  if (code === 'username') return t.usernameHint;
  if (code === 'password') return t.passwordHint;
  if (code === 'email') return t.email;
  if (code === 'resetInvalid') return t.resetInvalid;
  if (code === 'mustAccept') return t.mustAccept;
  return t.errors.generic;
}

export function SignupForm({ t, domain, legal }: { t: T; domain: string; legal: Record<string, string> }) {
  const [state, action, pending] = useActionState<FormState, FormData>(signupAction, null);
  const [username, setUsername] = useState(state?.fields?.username ?? '');
  const [avail, setAvail] = useState<string | null>(null);

  useEffect(() => {
    if (username.length < 3) return setAvail(null);
    const id = setTimeout(async () => setAvail(await checkUsernameAction(username)), 350);
    return () => clearTimeout(id);
  }, [username]);

  const availText =
    avail === 'taken' ? t.errors.taken : avail === 'reserved' ? t.errors.reserved : avail === 'format' ? t.usernameHint : null;

  return (
    <form action={action} className="form-stack" noValidate={false}>
      <div className="field">
        <label htmlFor="username">{t.username}</label>
        <div className="prefixed">
          <span className="mono muted">{domain}/</span>
          <input
            id="username"
            name="username"
            required
            minLength={3}
            maxLength={24}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              setAvail(null);
            }}
            aria-describedby="username-hint"
          />
        </div>
        <p id="username-hint" className={availText ? 'error' : avail === 'ok' ? 'ok' : 'hint'} aria-live="polite">
          {availText ?? (avail === 'ok' ? '✓' : t.usernameHint)}
        </p>
      </div>
      <div className="field">
        <label htmlFor="email">{t.email}</label>
        <input id="email" name="email" type="email" required autoComplete="email" defaultValue={state?.fields?.email} />
      </div>
      <div className="field">
        <label htmlFor="password">{t.password}</label>
        <input id="password" name="password" type="password" required minLength={10} maxLength={200} autoComplete="new-password" aria-describedby="pw-hint" />
        <p id="pw-hint" className="hint">{t.passwordHint}</p>
      </div>
      <label className="check accept">
        <input type="checkbox" name="accept" value="1" required />
        <span>{withLegalLinks(t.acceptTerms, legal)}</span>
      </label>
      {/* honeypot */}
      <div aria-hidden className="hp">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      {state?.error && <p className="error" role="alert">{errorText(t, state.error)}</p>}
      <button type="submit" className="btn" disabled={pending}>
        {t.signupCta}
      </button>
      <p className="muted">
        {t.haveAccount} <Link href="/login">{t.loginCta}</Link>
      </p>
    </form>
  );
}

export function LoginForm({ t, next }: { t: T; next?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(loginAction, null);
  return (
    <form action={action} className="form-stack">
      <input type="hidden" name="next" value={next ?? ''} />
      <div className="field">
        <label htmlFor="email">{t.email}</label>
        <input id="email" name="email" type="email" required autoComplete="email" defaultValue={state?.fields?.email} />
      </div>
      <div className="field">
        <label htmlFor="password">{t.password}</label>
        <input id="password" name="password" type="password" required autoComplete="current-password" />
      </div>
      {state?.error && <p className="error" role="alert">{errorText(t, state.error)}</p>}
      <button type="submit" className="btn" disabled={pending}>
        {t.loginCta}
      </button>
      <p className="muted">
        {t.noAccount} <Link href="/signup">{t.signupCta}</Link>
      </p>
      <p className="hint">{t.forgot}</p>
    </form>
  );
}

export function ResetForm({ t, token }: { t: T; token: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(resetAction, null);
  if (state?.ok)
    return (
      <p className="ok">
        {t.resetDone} <Link href="/login">{t.loginCta}</Link>
      </p>
    );
  return (
    <form action={action} className="form-stack">
      <input type="hidden" name="token" value={token} />
      <div className="field">
        <label htmlFor="password">{t.password}</label>
        <input id="password" name="password" type="password" required minLength={10} autoComplete="new-password" />
        <p className="hint">{t.passwordHint}</p>
      </div>
      {state?.error && <p className="error" role="alert">{errorText(t, state.error)}</p>}
      <button type="submit" className="btn" disabled={pending}>
        {t.resetCta}
      </button>
    </form>
  );
}
