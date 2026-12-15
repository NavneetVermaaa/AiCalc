const rows = [
  ["AI API cost", "Visible formulas", "Private by design", "ROI & payback", "Free calculators", "SaaS metrics"],
  ["Runway planning", "Marketing returns", "No account needed", "Loan & EMI", "Startup toolkit", "Clear answers"],
  ["CAC · LTV · MRR", "Inputs stay local", "Finance tools", "Budget with confidence", "60+ calculators", "Better decisions"]
];

export default function GridMotionStrip() {
  return (
    <div className="grid-motion-strip" aria-hidden="true">
      {rows.map((row, rowIndex) => (
        <div className="grid-motion-track" key={rowIndex}>
          {[...row, ...row].map((label, index) => (
            <div className="grid-motion-tile" key={`${label}-${index}`}>{label}</div>
          ))}
        </div>
      ))}
    </div>
  );
}

