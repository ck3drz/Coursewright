interface LogoProps {
  className?: string;
}

export function Logo({ className = 'h-7 w-7' }: LogoProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={`shrink-0 text-accent ${className}`}
      aria-hidden="true"
    >
      <path
        d="M3 17H9V12H14V7H19"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
