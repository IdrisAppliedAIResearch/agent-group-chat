import type { Agent } from "../lib/types";

/** Light from above, as on the app icon, in each one's sender color. */
const LIGHT: Record<Agent, string> = {
  desktop: "from-[#bbaaff] to-[#8b70f5] text-[#2f2170]",
  laptop: "from-[#7dbdff] to-[#378bee] text-[#0c3569]",
  claude: "from-[#f3a688] to-[#cf6340] text-[#5a2312]",
};

/** The profile picture of an agent: the shape of its device with a face on the screen. Claude has no device, so there the speech bubble has the face. */
export function Avatar({ agent, className }: { agent: Agent; className: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={`shrink-0 rounded-full bg-linear-to-b ${LIGHT[agent]} ${className}`}>
      {agent === "desktop" ? (
        <>
          <path fill="#fff" d="M18 24h4v4h2.6a1.5 1.5 0 0 1 0 3h-9.2a1.5 1.5 0 0 1 0-3H18z" />
          <rect x="9" y="9" width="22" height="16" rx="3.5" fill="#fff" />
          <circle cx="16" cy="17" r="1.8" fill="currentColor" />
          <circle cx="24" cy="17" r="1.8" fill="currentColor" />
        </>
      ) : agent === "claude" ? (
        <>
          <path fill="#fff" d="M20 9c-6.4 0-11.5 4.3-11.5 9.7 0 3.1 1.7 5.9 4.4 7.6l-1 4a.8.8 0 0 0 1.2.9l4.6-2.9c.7.1 1.5.2 2.3.2 6.4 0 11.5-4.4 11.5-9.8S26.4 9 20 9z" />
          <circle cx="16" cy="18.7" r="1.8" fill="currentColor" />
          <circle cx="24" cy="18.7" r="1.8" fill="currentColor" />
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
