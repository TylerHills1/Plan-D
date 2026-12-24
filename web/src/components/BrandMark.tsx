export type BrandVariant = 'light' | 'dark';

type BrandMarkProps = {
  variant?: BrandVariant;
  className?: string;
};

const LOCKUP_SRC: Record<BrandVariant, string> = {
  light: '/logo-light-transparent.png',
  dark: '/logo-dark-transparent.png',
};

export function BrandMark({ variant = 'light', className = '' }: BrandMarkProps) {
  return (
    <img
      src={LOCKUP_SRC[variant]}
      alt="PLAN-D"
      draggable={false}
      className={`h-auto w-44 object-contain select-none pointer-events-none sm:w-52 ${className}`}
    />
  );
}
