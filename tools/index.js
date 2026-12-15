import { readFile, writeFile } from "node:fs/promises";
import { compare } from "./domain.js";
import { parseHosts, format } from "./hosts.js";

const text = (await readFile(new URL("../hosts.txt", import.meta.url), "utf8")).replaceAll("\r\n", "\n");
const records = parseHosts(text, { allowZero: true });
records.sort((a, b) => compare(a.domain.icann, b.domain.icann));

// Keep the license, contributor credits and localhost records above the first group.
const header = text.split(/^# \[/m, 1)[0].trimEnd();
if (header === text.trimEnd()) throw new Error("Missing hosts group headers.");
await writeFile(new URL("../formatted-hosts.txt", import.meta.url), header + "\n" + format(records));
console.log(`Formatted ${records.length} entries in formatted-hosts.txt.`);
