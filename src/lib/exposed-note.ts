import type { FlagId } from "./flags";

/* A phone number or home address in a breach is not a trick of its own, so it gets no scam pattern and never changes
   which patterns a report picks. It is the fuel for several (the fake bank call, SIM swap), so the report adds one
   fixed note: assume the detail is already out there, so a caller who knows it proves nothing, and guard what does
   matter. Written in code from the flags only; it never names the number or the address. Pure, so it is tested. */
export function exposedNote(flags: readonly FlagId[]): string | null {
  const phone = flags.includes("phone-number-exposed");
  const address = flags.includes("home-address-exposed");
  if (!phone && !address) return null;
  const what = phone && address ? "your phone number and home address" : phone ? "your phone number" : "your home address";
  const hook = phone && address ? "these details" : phone ? "your number" : "your address";
  const them = phone && address ? "them" : "it";
  return `> [!NOTE]\n> **A caller who knows ${hook} proves nothing.** A breach held ${what}. Assume every company that holds ${them} will leak ${them} one day, so treat ${them} as public. Hang up and call back on the number in the app or on your card. Guard what still matters: a passkey or Face ID with two step verification on your email, a SIM PIN and port out protection from your mobile provider, and a different password for every site.`;
}
