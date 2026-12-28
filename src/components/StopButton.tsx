import { useState } from "react";
import { Square } from "lucide-react";
import { DEVICES } from "../lib/devices";
import type { Device } from "../lib/types";

export type OnStop = (device: Device) => Promise<void>;

/** A round button beside what it stops, like the forward button next to a WhatsApp photo. */
export function StopButton({ device, onStop }: { device: Device; onStop: OnStop }) {
  const [busy, setBusy] = useState(false);
  const label = `Stop the ${DEVICES[device].name.toLowerCase()}`;
  const stop = async () => {
    setBusy(true);
    await onStop(device);
    setBusy(false);
  };
  return (
    <button type="button" onClick={() => void stop()} disabled={busy} aria-label={label} title={label} className="group flex size-11 shrink-0 items-center justify-center self-center disabled:opacity-50">
      <span className="flex size-8 items-center justify-center rounded-full bg-wa-bubble-incoming text-wa-icon-default transition-colors group-hover:text-wa-text-critical"><Square size={11} fill="currentColor" aria-hidden="true" /></span>
    </button>
  );
}
