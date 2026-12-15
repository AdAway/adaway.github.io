import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

const origin = "http://127.0.0.1:4000";
const hosts = await readFile(new URL("../hosts.txt", import.meta.url), "utf8");
const domains = hosts.split(/\r?\n/).map(line => line.split("#")[0].trim().split(/\s+/)[1])
    .filter(name => name && name !== "localhost");
const response = await fetch(origin + "/domains.txt");
assert.equal(response.status, 200);
assert.deepEqual((await response.text()).trim().split(/\r?\n/), domains);

const browser = await chromium.launch();
try {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    page.setDefaultTimeout(15000);
    const failures = [];
    page.on("pageerror", error => failures.push(error.message));
    page.on("response", res => { if (!res.ok() && res.status() >= 400) failures.push(res.url()); });
    await page.route("**/*", route => {
        if (new URL(route.request().url()).origin === origin) return route.continue();
        failures.push(route.request().url());
        return route.abort();
    });

    const titles = new Set();
    for (const path of ["/", "/export.html", "/404.html"]) {
        await page.goto(origin + path);
        const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
        assert.equal(await page.locator("h1").count(), 1);
        assert.equal(await page.locator("title").count(), 1);
        titles.add(await page.title());
        const local = process.env.JEKYLL_ENV !== "production" && canonical === "http://localhost:4000" + path;
        if (!local) assert.equal(canonical, "https://adaway.org" + path);
        for (const key of ["description", "og:title", "og:description", "og:type", "og:url", "og:image",
            "og:image:alt", "twitter:title", "twitter:description", "twitter:card", "twitter:image"]) {
            const value = await page.locator(`meta[name="${key}"], meta[property="${key}"]`).getAttribute("content");
            assert.ok(value, key);
            if (key === "og:url") assert.equal(value, canonical);
            if (key.endsWith(":image")) {
                const image = new URL(value);
                assert.equal(image.origin, new URL(canonical).origin);
                assert.ok((await fetch(origin + image.pathname)).ok);
            }
        }
        assert.equal(await page.locator('meta[content="noindex"]').count(), path === "/404.html" ? 1 : 0);
        for (const width of [320, 390, 768, 1280]) {
            await page.setViewportSize({ width, height: 844 });
            await page.evaluate(() => document.fonts.ready);
            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
                `${path} overflows at ${width}px`);
        }
    }
    assert.equal(titles.size, 3);

    await page.goto(origin);
    await page.locator(".actions .primary").hover();
    assert.ok(await page.locator(".actions .primary").evaluate(el => {
        const style = getComputedStyle(el);
        return style.color !== style.backgroundColor;
    }));
    await page.locator("summary").first().click();
    assert.ok(await page.locator("details p").first().isVisible());
    await page.locator(".gallery-buttons button").last().click();
    await page.waitForFunction(() => document.querySelector(".gallery").scrollLeft > 0);
    await page.locator(".thumbnail").last().click();
    await page.keyboard.press("ArrowRight");
    await page.locator("dialog img").evaluate(image => image.decode());
    const total = await page.locator(".thumbnail").count();
    assert.equal(await page.locator("dialog p span").textContent(), `1 / ${total}`);
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("dialog").isVisible(), false);

    await page.setViewportSize({ width: 375, height: 812 });
    await page.locator("nav a[href$='export.html']").click();
    await page.locator("#hosts").evaluate((field, text) => { field.value = text; }, hosts);
    await page.locator("#to-json").click();
    const backup = await page.locator("#json").inputValue();
    assert.deepEqual(JSON.parse(backup).blocked.map(rule => rule.host), domains);
    await page.locator("#to-hosts").click();
    assert.equal((await page.locator("#hosts").inputValue()).trim().split("\n").length, domains.length);
    await page.locator("#hosts").fill("invalid");
    await page.locator("#to-json").click();
    assert.equal(await page.locator("#hosts").getAttribute("aria-invalid"), "true");
    assert.equal(await page.locator("#json").inputValue(), backup);
    assert.deepEqual(failures, []);
    console.log("Page metadata, local requests, responsive layouts, gallery and host conversion passed.");
} finally {
    await browser.close();
}
