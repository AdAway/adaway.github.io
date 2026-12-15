import { test } from "node:test";
import { equal, deepStrictEqual, throws } from "node:assert/strict";
import { toJSON, toHosts } from "../../js/rules.js";

test("converts comments, multiple hosts, tabs, exceptions, IPv4 and IPv6", () => {
    const backup = toJSON("# header\r\n::1 localhost\r\n0.0.0.0\ta.org b.org # note\nwhite *.c.org\n192.0.2.1 d.org\n2001:db8::1 e.org");
    deepStrictEqual(JSON.parse(backup).sources, []);
    equal(toHosts(backup), "127.0.0.1 a.org\n127.0.0.1 b.org\nwhite *.c.org\n192.0.2.1 d.org\n2001:db8::1 e.org\n");
});

test("skips disabled rules and sources", () => {
    equal(toHosts(JSON.stringify({
        sources: [{ label: "Example" }],
        allowed: [{ host: "a.org", enabled: false }, { host: "b.org", enabled: true }]
    })), "white b.org\n");
});

test("reports bad input instead of producing empty or partial results", () => {
    throws(() => toJSON("127.0.0.1 valid.org\n287.1.2.3 invalid.org"), /line 2/);
    for (const text of ["", "# only", "white", "no-address", "127.0.0.1 https://example.org"]) {
        throws(() => toJSON(text));
    }
    for (const text of ["", "null", "[]", "{}", '{"blocked":null}', '{"allowed":[null]}']) {
        throws(() => toHosts(text));
    }
    for (const entry of [
        { host: "a.org\nwhite b.org", enabled: true },
        { host: "a.org", enabled: "false" },
        { host: "a.org", enabled: true, redirect: "999.0.0.1" }
    ]) {
        throws(() => toHosts(JSON.stringify({ redirected: [{ redirect: "::1", ...entry }] })));
    }
});
