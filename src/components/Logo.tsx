interface LogoProps {
  className?: string;
  /** wordmark — «*поинтер» целиком; mark — только звёздочка для узких мест. */
  variant?: 'wordmark' | 'mark';
}

/** Логотип «*поинтер»: звёздочка как `*ptr` в коде, слово в Unbounded. */
export function Logo({ className = '', variant = 'wordmark' }: LogoProps) {
  if (variant === 'mark') {
    return (
      <span aria-hidden="true" className={`text-accent ${className}`} style={{ fontFamily: 'var(--font-logo)' }}>
        *
      </span>
    );
  }
  return (
    <span className={`inline-flex items-baseline text-ink ${className}`} style={{ fontFamily: 'var(--font-logo)' }}>
      <span aria-hidden="true" className="mr-px text-accent">*</span>
      <span className="text-[17px] font-medium tracking-tight">поинтер</span>
    </span>
  );
}
