export function CalifncoMark({ size = 28 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M32 11C32 11 18 26.5 18 37.2C18 45.4 24.3 52 32 52C39.7 52 46 45.4 46 37.2C46 26.5 32 11 32 11Z"
        fill="currentColor"
      />
      <path
        d="M26.5 36.8C26.5 40.7 28.9 43.6 32 44.3"
        stroke="#0284c7"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CalifncoAuthBrand({ subtitle }) {
  return (
    <div className="auth-brand">
      <div className="auth-brand-badge">
        <CalifncoMark size={26} />
      </div>
      <div>
        <div className="auth-brand-title">Califnco Pure Water</div>
        <div className="auth-brand-sub">{subtitle || 'Admin Portal'}</div>
      </div>
    </div>
  );
}
