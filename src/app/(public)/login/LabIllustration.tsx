// Animated lab scene for the login hero (test-tube rack, flask, molecule). Pure SVG, no dependencies.
export default function LabIllustration() {
  return (
    <svg className="lc-ill" viewBox="0 0 360 230" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="180" cy="216" rx="165" ry="8" fill="#ffffff14" />
      <g className="lc-fm" stroke="#ffffff88" strokeWidth="2" fill="#ffffff22">
        <circle cx="70" cy="34" r="8" />
        <circle cx="112" cy="20" r="6" />
        <circle cx="140" cy="50" r="9" />
        <path d="M76 31l30-9M117 24l20 20" fill="none" />
      </g>
      <path className="lc-lq" fill="#60a5fa" d="M53 100h22v40a11 11 0 0 1-22 0z" />
      <path className="lc-lq" fill="#34d399" d="M89 88h22v52a11 11 0 0 1-22 0z" />
      <path className="lc-lq" fill="#fbbf24" d="M125 112h22v28a11 11 0 0 1-22 0z" />
      <path className="lc-lq" fill="#f472b6" d="M161 96h22v44a11 11 0 0 1-22 0z" />
      <g stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <rect x="34" y="150" width="148" height="9" rx="4" fill="#ffffff30" />
        <path d="M52 78v62a12 12 0 0 0 24 0V78M88 78v62a12 12 0 0 0 24 0V78M124 78v62a12 12 0 0 0 24 0V78M160 78v62a12 12 0 0 0 24 0V78" />
        <path d="M272 56h36M278 56v50L240 176a10 10 0 0 0 9 16h82a10 10 0 0 0 9-16L302 106V56" />
      </g>
      <path className="lc-lq" fill="#34d399cc" d="M256 146h68l16 30a10 10 0 0 1-9 16h-82a10 10 0 0 1-9-16z" />
      <g fill="#ffffffcc">
        <circle className="lc-bb" cx="285" cy="176" r="4" />
        <circle className="lc-bb" cx="304" cy="168" r="3" style={{ animationDelay: "1s" }} />
        <circle className="lc-bb" cx="272" cy="182" r="3" style={{ animationDelay: "2s" }} />
        <circle className="lc-bb" cx="64" cy="130" r="3" style={{ animationDelay: ".5s" }} />
        <circle className="lc-bb" cx="100" cy="128" r="3" style={{ animationDelay: "1.5s" }} />
      </g>
    </svg>
  );
}
