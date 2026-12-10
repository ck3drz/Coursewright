interface LogoProps {
  className?: string;
}

export function Logo({ className = 'h-9 w-9' }: LogoProps) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-[0.8rem] bg-accent text-paper shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] ${className}`}
    >
      <svg viewBox="0 0 24 24" fill="none" className="h-[62%] w-[62%]" aria-hidden="true">
        <path
          d="M5 6.2A2.2 2.2 0 0 1 7.2 4h9.3A1.5 1.5 0 0 1 18 5.5V18H7.2A2.2 2.2 0 0 0 5 20.2V6.2Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M8.4 8.4h6.2M8.4 11.8h4.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="18.2" cy="5.8" r="1.6" fill="currentColor" />
      </svg>
    </span>
  );
}
