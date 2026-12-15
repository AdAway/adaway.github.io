import { readFile } from "node:fs/promises";
import { parseHosts } from "./hosts.js";

const text = await readFile(new URL("../hosts.txt", import.meta.url), "utf8");
const records = parseHosts(text);
console.log(`Validated ${records.length} blocklist entries.`);
