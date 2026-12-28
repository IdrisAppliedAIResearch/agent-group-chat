import type { Device } from "../lib/types";

/** Light from above, as on the app icon, in each device's sender color. */
const LIGHT: Record<Device, string> = {
  desktop: "from-[#bbaaff] to-[#8b70f5] text-[#2f2170]",
  laptop: "from-[#7dbdff] to-[#378bee] text-[#0c3569]",
};

/** The profile picture of a device: its shape with a face on the screen. */
export function Avatar({ device, className }: { device: Device; className: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={`shrink-0 rounded-full bg-linear-to-b ${LIGHT[device]} ${className}`}>
      {device === "desktop" ? (
        <>
          <path fill="#fff" d="M18 24h4v4h2.6a1.5 1.5 0 0 1 0 3h-9.2a1.5 1.5 0 0 1 0-3H18z" />
          <rect x="9" y="9" width="22" height="16" rx="3.5" fill="#fff" />
          <circle cx="16" cy="17" r="1.8" fill="currentColor" />
          <circle cx="24" cy="17" r="1.8" fill="currentColor" />
        </>
      ) : (
        <>
          <rect x="11" y="11.5" width="18" height="13.5" rx="3" fill="#fff" />
          <rect x="6.5" y="26.5" width="27" height="3" rx="1.5" fill="#fff" />
          <circle cx="16.7" cy="18.3" r="1.8" fill="currentColor" />
          <circle cx="23.3" cy="18.3" r="1.8" fill="currentColor" />
        </>
      )}
    </svg>
  );
}
