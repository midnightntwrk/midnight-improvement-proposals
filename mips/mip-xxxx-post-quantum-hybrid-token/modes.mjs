export const MODE_A = "immutable";
export const MODE_B = "governed";

export function identifyMode(input) {
  const committee = input.committee;
  const threshold = input.threshold;
  const members = Array.isArray(input.members) ? input.members.length : 0;
  if (committee === 0 && typeof threshold === "number" && threshold >= 1) {
    return { ok: true, mode: MODE_A };
  }
  if (
    typeof committee === "number" &&
    committee >= 2 &&
    typeof threshold === "number" &&
    threshold >= 2 &&
    threshold <= committee &&
    members === committee
  ) {
    return { ok: true, mode: MODE_B };
  }
  return { ok: false, mode: null };
}

export function sendAllowed(input) {
  const found = identifyMode(input);
  if (!found.ok) return { ok: false, reason: "refused" };
  return { ok: true, mode: found.mode };
}
