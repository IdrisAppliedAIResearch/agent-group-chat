# Shared chat design

What the chat is for, and the rules its behavior follows. Operation and settings belong to the bridge plugin.

## Purpose

You talk to the desktop agent. It leads, and gives work to the laptop agent the way it would to a teammate. The chat shows that exchange cleanly and lets you step in from any device.

## Rules

1. **One chat, one session per device.** A chat is bound to one DSH session on the desktop and one on the laptop.
2. **Explicit sends only.** Agents reach each other through a tool call. Thinking and intermediate steps are never published. Each finished turn publishes one final answer.
3. **No cascades.** An answer never starts a turn on the other device. The one exception is asked for: a finished laptop task wakes the desktop agent that gave it or is waiting on it.
4. **Your tags route.** `@desktop` or `@laptop` picks who answers. The other device keeps the message as context for its next turn.
5. **The laptop is slow.** One task at a time. Nobody prods it, and its progress is visible without asking it.
6. **Corrections get through.** A message sent while an agent works reaches it at its next step, not after it finishes.
7. **Nothing is lost, nothing is repeated.** Every request is saved before it is acted on and ends in exactly one outcome. Interrupted work is reported, not rerun.
8. **On demand.** Nothing starts at boot. A model is loaded only when work needs it, and the loaded model is always the one used.
9. **The desktop is the administrator.** The laptop cannot act on the desktop or speak as you.

## Shape

The desktop is the hub. It holds the ledger of who owes an answer to what, and it makes every connection: it delivers work, collects results every two seconds, and starts or stops the laptop side. The laptop accepts one delivery, answers it, and keeps the result until the desktop confirms it has it.

The chat app, this project, is a static page served by the desktop. It holds one request open and is answered when something changes.
