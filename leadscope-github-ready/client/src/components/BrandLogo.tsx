interface BrandLogoProps {
  size?: 'sm' | 'md';
}

export default function BrandLogo({ size = 'sm' }: BrandLogoProps) {
  const boxClass = size === 'md' ? 'h-10 w-10 rounded-xl' : 'h-8 w-8 rounded-lg';
  const svgClass = size === 'md' ? 'h-6 w-6' : 'h-5 w-5';

  return (
    <span
      className={`${boxClass} inline-flex shrink-0 items-center justify-center bg-[#2563EB] text-white shadow-sm`}
      aria-hidden="true"
    >
      {/* Two white figures: person on left handing a paper sheet to person on right */}
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={svgClass}
      >
        {/* Left person head */}
        <circle cx="8" cy="9" r="3" fill="#FFFFFF" />
        {/* Left person body & extending arm */}
        <path
          d="M3.5 23.5C3.5 19.2 5.4 16.5 8.5 16.5C10.4 16.5 11.7 17.3 12.6 18.6L14.5 16.7"
          stroke="#FFFFFF"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M4.2 24.5V19.5C4.2 17.7 5.8 16.5 7.8 16.5C9.5 16.5 10.7 17.4 11.3 19.2L11.7 24.5"
          fill="#FFFFFF"
        />

        {/* Paper sheet handed from left to right */}
        <rect
          x="13.2"
          y="10.2"
          width="6.2"
          height="7.6"
          rx="1"
          fill="#FFFFFF"
          stroke="#2563EB"
          strokeWidth="0.9"
        />
        <line
          x1="14.7"
          y1="12.7"
          x2="17.9"
          y2="12.7"
          stroke="#2563EB"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        <line
          x1="14.7"
          y1="15.1"
          x2="17.3"
          y2="15.1"
          stroke="#2563EB"
          strokeWidth="1.1"
          strokeLinecap="round"
        />

        {/* Right person head */}
        <circle cx="24" cy="9" r="3" fill="#FFFFFF" />
        {/* Right person body & receiving arm */}
        <path
          d="M28.5 23.5C28.5 19.2 26.6 16.5 23.5 16.5C21.6 16.5 20.3 17.3 19.4 18.6L17.9 16.9"
          stroke="#FFFFFF"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M27.8 24.5V19.5C27.8 17.7 26.2 16.5 24.2 16.5C22.5 16.5 21.3 17.4 20.7 19.2L20.3 24.5"
          fill="#FFFFFF"
        />
      </svg>
    </span>
  );
}
