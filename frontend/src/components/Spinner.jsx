export default function Spinner({ large = false }) {
  return <span className={`spinner${large ? " spinner--lg" : ""}`} aria-label="Loading" />;
}

export function LoadingScreen({ label = "Brewing your experience..." }) {
  return (
    <div className="loading-screen">
      <div>
        <span className="spinner spinner--lg" />
        <span>{label}</span>
      </div>
    </div>
  );
}
