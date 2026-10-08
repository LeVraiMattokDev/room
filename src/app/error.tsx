'use client';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="narrow auth-page" style={{ minHeight: '100svh', alignContent: 'center' }}>
      <h1>Oops</h1>
      <p className="muted">Something went wrong. / Une erreur est survenue.</p>
      <p>
        <button type="button" className="btn btn-ghost" onClick={reset}>Retry / Réessayer</button>
      </p>
    </main>
  );
}
