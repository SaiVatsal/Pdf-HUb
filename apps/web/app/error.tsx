"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="wrap">
      <h1>Unable to open this page</h1>
      <button className="primary" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
