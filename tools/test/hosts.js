import { test } from "node:test";
import { equal, throws } from "node:assert/strict";
import { format, parseHosts } from "../hosts.js";

test("accepts whitespace, comments, localhost and a final line without a newline", () => {
    const records = parseHosts("# test\r\n::1 localhost\r\n127.0.0.1\tads.example.com # note\n::1 example.com");
    equal(format(records), "\n# [example.com]\n127.0.0.1 ads.example.com\n::1 example.com\n");
});

test("rejects lookalike addresses, malformed names, extra fields and duplicates", () => {
    for (const line of [
        "127.0.0.10 example.org", "::10 example.org", "0.0.0.0 example.org", "127.0.0.1",
        "127.0.0.1 a..com", "127.0.0.1 8.8.8.8", "127.0.0.1 .org",
        "127.0.0.1 example.org another.com", "127.0.0.1 example.com"
    ]) {
        throws(() => parseHosts("127.0.0.1 example.com\n" + line), /hosts.txt:2/);
    }
    throws(() => parseHosts("# empty"));
});
