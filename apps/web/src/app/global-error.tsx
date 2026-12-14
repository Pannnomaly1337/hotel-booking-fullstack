"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0a0711",
          color: "#f3f1f8",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <div style={{ textAlign: "center", padding: "2rem", maxWidth: "28rem" }}>
          <h1 style={{ fontSize: "1.5rem", fontWeight: 700, margin: 0 }}>
            Something went wrong
          </h1>
          <p style={{ marginTop: "0.5rem", color: "#8e8aa0", fontSize: "0.9rem" }}>
            A critical error occurred while loading the app.
          </p>
          <button
            onClick={reset}
            style={{
              marginTop: "1.5rem",
              background: "#8e6ef2",
              color: "#0a0711",
              border: "none",
              borderRadius: "0.75rem",
              padding: "0.65rem 1.3rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
