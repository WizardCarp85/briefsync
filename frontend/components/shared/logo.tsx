export function BriefSyncLogo({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect
        x="4"
        y="4"
        width="16"
        height="20"
        rx="3"
        fill="#172554"
        stroke="#3B82F6"
        strokeWidth="1.75"
      />
      <rect
        x="12"
        y="8"
        width="16"
        height="20"
        rx="3"
        fill="#0B0F17"
        stroke="#3B82F6"
        strokeWidth="1.75"
      />
      <path
        d="M16 14H24M16 18H24M16 22H21"
        stroke="#3B82F6"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}
