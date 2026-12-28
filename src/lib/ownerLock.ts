import type { Approval } from "./types";

/** The lock in front of this page, if there is one. It signs the owner's yes with Face ID or the password. An agent on the PC cannot do that. */
interface OwnerLock { approve(question: { request: string; text: string; device: string; shown: string }): Promise<unknown> }
declare global { interface Window { ownerLock?: OwnerLock } }

/**
 * What goes along with an Allow. A Deny needs nothing: anyone may say no.
 * The bubble shows `owner.text` and nothing else, the lock signs that and whose question it was. So no device can pass off another one's question as its own.
 */
export async function proofFor({ owner, device }: Approval, allow: boolean): Promise<{ proof?: unknown }> {
  return allow && owner && window.ownerLock ? { proof: await window.ownerLock.approve({ ...owner, device, shown: owner.text }) } : {};
}
