"use client";
export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="loading-state">
      <span className="eyebrow">A LITTLE MIX-UP</span>
      <h1>
        Let's try <em>that again.</em>
      </h1>
      <p>Something unexpected happened while loading this page.</p>
      <button className="button button-dark" onClick={() => reset()}>
        Try again
      </button>
    </main>
  );
}
