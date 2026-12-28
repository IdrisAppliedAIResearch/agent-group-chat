import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { formatSeconds } from "../lib/format";

// Deterministic waveform bars; the real loudness is not known before playing.
const BARS = [3, 5, 8, 6, 10, 7, 4, 9, 6, 5, 8, 10, 7, 4, 6, 9, 5, 8, 3, 6, 10, 7, 5, 8, 4, 9, 6, 7, 5, 8];

const PLAY = "M8 5v14l11-7z";
const PAUSE = "M6 19h4V5H6v14zm8-14v14h4V5h-4z";

/** The inside of a voice message: play button, waveform to drag along, and length. */
export function VoiceMessage({ src, isOutgoing }: { src: string; isOutgoing: boolean }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [length, setLength] = useState(0);
  const toggle = () => { if (playing) audio.current?.pause(); else void audio.current?.play(); };

  return (
    <div className="flex items-center gap-2 pt-1">
      <audio
        ref={audio}
        src={src}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPosition(0)}
        onTimeUpdate={(event) => setPosition(event.currentTarget.currentTime)}
        onDurationChange={(event) => setLength(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0)}
      />
      <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play"} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-wa-primary text-white hover:bg-wa-primary-hover">
        <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d={playing ? PAUSE : PLAY} /></svg>
      </button>
      <div className="flex min-w-0 flex-col gap-1">
        <div className="relative flex h-5 items-center gap-[2px]">
          {BARS.map((height, index) => (
            <span key={index} className={cn("w-[3px] rounded-full", length > 0 && index < (position / length) * BARS.length ? "bg-wa-read" : isOutgoing ? "bg-white/40" : "bg-wa-icon-lighter/60")} style={{ height: height * 2 }} />
          ))}
          <input
            type="range"
            aria-label="Position"
            min={0}
            max={length || 1}
            step="any"
            value={position}
            onChange={(event) => { if (audio.current) audio.current.currentTime = Number(event.target.value); }}
            className="absolute -inset-y-3 inset-x-0 w-full cursor-pointer opacity-0"
          />
        </div>
        <span className="text-[12px] leading-4 tabular-nums text-wa-bubble-meta">{formatSeconds(playing || position > 0 ? position : length)}</span>
      </div>
    </div>
  );
}
