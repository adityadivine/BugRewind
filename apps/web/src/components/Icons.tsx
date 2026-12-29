interface IconProps {
  size?: number;
  className?: string;
}

export function BrandIcon({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M8.2 3.5L3.7 8L8.2 12.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12.5 3.5L8 8L12.5 12.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HomeIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden="true">
      <path d="M2.5 7.2L8 2.5l5.5 4.7V13a1 1 0 0 1-1 1h-3v-3.8H6.5V14h-3a1 1 0 0 1-1-1V7.2Z" strokeLinejoin="round" />
    </svg>
  );
}

export function BugIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden="true">
      <rect x="5" y="5" width="6" height="8" rx="3" />
      <path d="M6.2 5V3.8a1.8 1.8 0 0 1 3.6 0V5M2.5 8H5m6 0h2.5M3 5l2.1 1.2M13 5l-2.1 1.2M3 12l2.1-1M13 12l-2.1-1" strokeLinecap="round" />
    </svg>
  );
}

export function GridIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden="true">
      <rect x="2" y="2.5" width="12" height="11" rx="1" />
      <path d="M2 6.2h12M2 9.8h12M6 2.5v11M10 2.5v11" />
    </svg>
  );
}

export function TimelineIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden="true">
      <path d="M4.5 2.5v11" strokeLinecap="round" />
      <circle cx="4.5" cy="4.5" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="4.5" cy="8.5" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="4.5" cy="12.2" r="1.4" fill="currentColor" stroke="none" />
      <path d="M7.5 4.5h6M7.5 8.5h4.5M7.5 12.2h5.2" strokeLinecap="round" />
    </svg>
  );
}

export function ClockIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden="true">
      <circle cx="8" cy="8" r="5.5" />
      <path d="M8 4.8V8l2.2 1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function BeakerIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden="true">
      <path d="M6 2.5h4M6.5 2.5v4L3.2 12a1 1 0 0 0 .85 1.5h7.9a1 1 0 0 0 .85-1.5L9.5 6.5v-4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4.8 9.8h6.4" />
    </svg>
  );
}

export function CompareIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden="true">
      <path d="M2.5 5h10M10.5 3l2 2-2 2M13.5 11h-10M5.5 9l-2 2 2 2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function FolderIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden="true">
      <path d="M2 4a1 1 0 0 1 1-1h3.2l1.3 1.5H13a1 1 0 0 1 1 1V12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4Z" strokeLinejoin="round" />
    </svg>
  );
}

export function SearchIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden="true">
      <circle cx="7" cy="7" r="4.3" />
      <path d="M10.2 10.2L13.5 13.5" strokeLinecap="round" />
    </svg>
  );
}

export function SettingsIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden="true">
      <circle cx="8" cy="8" r="2.2" />
      <path d="M8 2.2v1.3m0 9v1.3M2.2 8h1.3m9 0h1.3M3.9 3.9l.9.9m6.4 6.4l.9.9m0-8.2l-.9.9M4.8 11.2l-.9.9" strokeLinecap="round" />
    </svg>
  );
}

export function InfoIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden="true">
      <circle cx="8" cy="8" r="5.5" />
      <path d="M8 7.3v3.2" strokeLinecap="round" />
      <circle cx="8" cy="5.2" r="0.65" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function BookIcon({ size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden="true">
      <path d="M2.5 3.25H6.5C7.3 3.25 8 3.8 8 4.6V12.75C8 12.1 7.3 11.75 6.5 11.75H2.5V3.25Z" strokeLinejoin="round" />
      <path d="M13.5 3.25H9.5C8.7 3.25 8 3.8 8 4.6V12.75C8 12.1 8.7 11.75 9.5 11.75H13.5V3.25Z" strokeLinejoin="round" />
    </svg>
  );
}

export function CrawlingBug() {
  return (
    <span className="crawling-bug-track" aria-hidden="true">
      <svg
        className="crawling-bug"
        width="18"
        height="18"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
      >
        <ellipse cx="8" cy="8.5" rx="2.6" ry="3.6" />
        <path d="M6.6 5.4V4.2a1.4 1.4 0 0 1 2.8 0v1.2" strokeLinecap="round" />
        <path d="M6.8 3.8L5.4 2.4M9.2 3.8l1.4-1.4" strokeLinecap="round" />
        <g className="bug-legs-a">
          <path d="M5.4 7L3 6.2M10.6 8.5L13 8.5M5.6 10.6L3.2 11.8" strokeLinecap="round" />
        </g>
        <g className="bug-legs-b">
          <path d="M10.6 7L13 6.2M5.4 8.5L3 8.5M10.4 10.6l2.4 1.2" strokeLinecap="round" />
        </g>
      </svg>
    </span>
  );
}
