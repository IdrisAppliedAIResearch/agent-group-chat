import { cn } from "@/lib/utils";

/** Three bouncing dots, in the current text color. */
export function TypingDots({ small = false }: { small?: boolean }) {
  return (
    <span aria-hidden="true" className={cn("flex items-center", small ? "gap-[3px]" : "gap-1")}>
      {["0s", "0.2s", "0.4s"].map((animationDelay) => (
        <span key={animationDelay} className={cn("animate-wa-typing-bounce rounded-full bg-current", small ? "size-1" : "size-[7px]")} style={{ animationDelay }} />
      ))}
    </span>
  );
}
