interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className = 'w-7 h-7' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="8" fill="#131B2E" stroke="#334155" strokeWidth="1" />
      <path
        d="M9.5 9.5H19.5C21.1569 9.5 22.5 10.8431 22.5 12.5C22.5 13.7623 21.7204 14.8428 20.6167 15.2849C22.0226 15.6578 23.0588 16.9377 23.0588 18.459C23.0588 20.4146 21.4734 22 19.5179 22H9.5V9.5Z"
        stroke="url(#br-grad)"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <path d="M13 13.2H18.2" stroke="#22D3EE" strokeWidth="2" strokeLinecap="round" />
      <path d="M13 18.2H18.8" stroke="#A78BFA" strokeWidth="2" strokeLinecap="round" />
      <defs>
        <linearGradient id="br-grad" x1="9" y1="9" x2="23" y2="22" gradientUnits="userSpaceOnUse">
          <stop stopColor="#22D3EE" />
          <stop offset="1" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>
    </svg>
  );
}
