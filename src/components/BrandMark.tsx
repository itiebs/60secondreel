interface BrandMarkProps {
  size?: number;
  className?: string;
}

/**
 * Emerald iOS squircle (~22% radius) with a crisp white-outlined heart + ECG pulse inside.
 */
export function BrandMark({size = 38, className = ''}: BrandMarkProps) {
  const radius = Math.round(size * 0.24);
  return (
    <span
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        background: 'linear-gradient(155deg, #34D399 0%, #10B981 58%, #059669 100%)',
        boxShadow:
          'inset 0 2px 3px rgba(255,255,255,0.5), 0 8px 18px -6px rgba(16,185,129,0.52)',
      }}
      className={`inline-flex shrink-0 items-center justify-center ${className}`}
    >
      <svg
        width={Math.round(size * 0.62)}
        height={Math.round(size * 0.62)}
        viewBox="0 0 32 32"
        fill="none"
      >
        <path
          d="M16 26.8C15.5 26.8 15 26.6 14.6 26.3C9.1 21.8 4.5 17.8 4.5 12.1C4.5 8.1 7.6 5.2 11.4 5.2C13.4 5.2 15.1 6.1 16 7.5C16.9 6.1 18.6 5.2 20.6 5.2C24.4 5.2 27.5 8.1 27.5 12.1C27.5 17.8 22.9 21.8 17.4 26.3C17 26.6 16.5 26.8 16 26.8Z"
          stroke="#FFFFFF"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path
          d="M8.5 15H12.2L14 11.4L16.8 18.2L19 13.8L20.3 15H23.5"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
