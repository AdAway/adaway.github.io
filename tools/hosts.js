import { parseDomain, ParseResultType } from "parse-domain";

export function parseHosts(text, { allowZero = false } = {}) {
    const records = [];
    const seen = new Set();
    for (const [index, line] of text.split(/\r?\n/).entries()) {
        const rule = line.split("#", 1)[0].trim();
        if (!rule) continue;

        const [ip, hostname, extra] = rule.split(/\s+/);
        const location = `hosts.txt:${index + 1}`;
        if (ip !== "127.0.0.1" && ip !== "::1" && !(allowZero && ip === "0.0.0.0")) {
            throw new Error(`${location} Expected a loopback address.`);
        }
        if (!hostname || extra) {
            throw new Error(`${location} Expected exactly one hostname.`);
        }
        const key = `${ip} ${hostname.toLowerCase()}`;
        if (seen.has(key)) throw new Error(`${location} Duplicate entry for ${hostname}.`);
        seen.add(key);
        if (hostname === "localhost") continue;

        const domain = parseDomain(hostname);
        if (domain.type !== ParseResultType.Listed || !domain.icann.domain ||
            domain.hostname !== hostname || !/^[a-z0-9.-]+$/.test(hostname)) {
            throw new Error(`${location} Invalid or unrecognized domain: ${hostname}`);
        }
        records.push({ ip, domain });
    }
    if (!records.length) throw new Error("No blocked domains found.");
    return records;
}

export function format(records) {
    let result = "";
    let previous;
    for (const { ip, domain } of records) {
        const { domain: label, topLevelDomains } = domain.icann;
        const apex = [label, ...topLevelDomains].join(".");
        if (previous !== apex) result += `\n# [${apex}]\n`;
        result += `${ip} ${domain.hostname}\n`;
        previous = apex;
    }
    return result;
}
