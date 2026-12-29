import "../styles/brandLogo.css";

function BrandLogo({ variant = "" }) {
  const className = ["brand-logo", variant && `brand-logo--${variant}`]
    .filter(Boolean)
    .join(" ");

  return (
    <svg
      className={className}
      viewBox="0 0 240 72"
      role="img"
      aria-label="Rentify"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        className="brand-logo__house"
        d="M8 30 40 6l32 24M17 24v34h12m34-34v17"
      />
      <path className="brand-logo__window" d="M39 15h7v7h-7zm10 0h7v7h-7zm-10 10h7v7h-7zm10 0h7v7h-7z" />
      <text x="29" y="60">Rentify</text>
    </svg>
  );
}

export default BrandLogo;
