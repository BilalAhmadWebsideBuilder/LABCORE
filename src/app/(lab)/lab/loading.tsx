export default function LabLoading() {
  return (
    <div style={{ padding: 20, display: "grid", gap: 14 }}>
      <h1 className="sr-only">Loading laboratory workspace</h1>
      <div className="stats">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="st" style={{ minHeight: 74, opacity: 0.6 }} />
        ))}
      </div>
      <div className="card" style={{ minHeight: 260, opacity: 0.6 }} />
    </div>
  );
}
