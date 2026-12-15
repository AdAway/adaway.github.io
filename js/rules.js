const groups = ["blocked", "allowed", "redirected"];
const blockingAddresses = new Set(["127.0.0.1", "0.0.0.0", "::1", "::"]);

function isAddress(value) {
  if (typeof value !== "string") return false;
  if (/^[0-9a-f:.]+$/i.test(value) && value.includes(":")) {
    try {
      new URL(`http://[${value}]/`);
      return true;
    } catch {
      return false;
    }
  }
  const parts = value.split(".");
  return parts.length === 4 && parts.every(n => /^(0|[1-9]\d{0,2})$/.test(n) && Number(n) <= 255);
}

function isHost(host) {
  // AdAway also accepts wildcard rules. Never let a JSON string inject another line.
  return typeof host === "string" && host.length > 0 && !/[\s#/:\u0000-\u001f]/.test(host);
}

export function toJSON(text) {
  const backup = { sources: [], blocked: [], allowed: [], redirected: [] };
  for (const [index, line] of text.split(/\r\n?|\n/).entries()) {
    const rule = line.split("#", 1)[0].trim();
    if (!rule) continue;
    const [address, ...hosts] = rule.split(/\s+/);
    if ((address !== "white" && !isAddress(address)) || !hosts.length || !hosts.every(isHost)) {
      throw new Error(`Check line ${index + 1}. Expected an IP address or “white” followed by a host.`);
    }
    for (const host of hosts) {
      if (host.toLowerCase() === "localhost") continue;
      const entry = { host, enabled: true };
      if (address === "white") backup.allowed.push(entry);
      else if (blockingAddresses.has(address)) backup.blocked.push(entry);
      else backup.redirected.push({ ...entry, redirect: address });
    }
  }
  if (!groups.some(key => backup[key].length)) throw new Error("Enter at least one host rule.");
  return JSON.stringify(backup, null, 2);
}

export function toHosts(text) {
  let backup;
  try {
    backup = JSON.parse(text);
  } catch {
    throw new Error("Enter valid JSON from an AdAway backup.");
  }
  const lines = [];
  for (const key of groups) {
    if (!Object.hasOwn(backup ?? {}, key)) continue;
    if (!Array.isArray(backup[key])) throw new Error(`“${key}” must be a list.`);
    for (const [index, entry] of backup[key].entries()) {
      if (!isHost(entry?.host) || typeof entry.enabled !== "boolean" ||
          (key === "redirected" && !isAddress(entry.redirect))) {
        throw new Error(`Check entry ${index + 1} in “${key}”.`);
      }
      if (!entry.enabled) continue;
      const address = { blocked: "127.0.0.1", allowed: "white", redirected: entry.redirect }[key];
      lines.push(`${address} ${entry.host}`);
    }
  }
  if (!lines.length) throw new Error("No enabled AdAway rules found.");
  return lines.join("\n") + "\n";
}
