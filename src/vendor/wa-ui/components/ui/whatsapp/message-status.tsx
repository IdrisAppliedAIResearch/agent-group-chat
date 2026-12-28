export type MessageStatus = "sending" | "sent" | "delivered" | "read" | "failed";

const CHECK = "M11.071.653a.457.457 0 0 0-.304-.102.493.493 0 0 0-.381.178l-6.19 7.636-2.011-2.175a.463.463 0 0 0-.349-.158.467.467 0 0 0-.338.131.537.537 0 0 0-.14.353.54.54 0 0 0 .13.363l2.39 2.576a.465.465 0 0 0 .349.158.457.457 0 0 0 .368-.189l6.596-8.14a.504.504 0 0 0 .103-.36.516.516 0 0 0-.223-.271z";
const SECOND_CHECK = "M15.071.653a.457.457 0 0 0-.304-.102.493.493 0 0 0-.381.178l-6.19 7.636-1.2-1.298-.728.897 1.58 1.704a.465.465 0 0 0 .349.158.457.457 0 0 0 .368-.189l6.596-8.14a.504.504 0 0 0 .103-.36.516.516 0 0 0-.193-.484z";

const STATUSES: Record<MessageStatus, { label: string; color: string }> = {
  sending: { label: "Waiting", color: "text-wa-bubble-meta" },
  sent: { label: "Sent", color: "text-wa-delivered" },
  delivered: { label: "Delivered", color: "text-wa-delivered" },
  read: { label: "Taken up", color: "text-wa-read" },
  failed: { label: "Failed", color: "text-wa-text-critical" },
};

/** The clock, ticks or red mark at the end of a message's time. */
export function MessageStatusIcon({ status }: { status: MessageStatus }) {
  const { label, color } = STATUSES[status];
  return (
    <span role="img" aria-label={label} title={label} className={`flex w-4 shrink-0 justify-center ${color}`}>
      {status === "sending" ? (
        <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="8" cy="8" r="6.5" /><path d="M8 4.5V8l2.25 1.5" /></svg>
      ) : status === "failed" ? (
        <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" /></svg>
      ) : (
        <svg viewBox="0 0 16 11" width="16" height="11" fill="currentColor"><path d={CHECK} />{status !== "sent" && <path d={SECOND_CHECK} />}</svg>
      )}
    </span>
  );
}
