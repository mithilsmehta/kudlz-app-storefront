import assert from "node:assert/strict"
import { CHRISTMAS_2026, FESTIVE_FEATURES, isWithinWindow, resolveSeason } from "./seasonal.ts"

const at = (iso: string) => new Date(iso)
const auto = {}

// Window edges, in Asia/Kolkata (UTC+05:30).
assert.equal(resolveSeason(at("2026-12-14T23:59:59+05:30"), auto).season, null, "the day before the start is off")
assert.equal(resolveSeason(at("2026-12-15T00:00:00+05:30"), auto).season, "christmas", "starts at midnight IST, Dec 15")
assert.equal(resolveSeason(at("2026-12-14T18:30:00Z"), auto).season, "christmas", "midnight IST is 18:30 UTC the day before")
assert.equal(resolveSeason(at("2026-12-25T12:00:00+05:30"), auto).season, "christmas")
assert.equal(resolveSeason(at("2027-01-02T23:59:59+05:30"), auto).season, "christmas", "still on, last second of Jan 2 IST")
assert.equal(resolveSeason(at("2027-01-03T00:00:00+05:30"), auto).season, null, "expires automatically at Jan 3 00:00 IST")
assert.equal(resolveSeason(at("2027-06-01T00:00:00Z"), auto).season, null)

// Master switch.
assert.equal(resolveSeason(at("2026-12-25T12:00:00+05:30"), { theme: "off" }).season, null, "off beats the dates")
assert.equal(resolveSeason(at("2026-08-01T12:00:00+05:30"), { theme: "on" }).season, "christmas", "on ignores the dates")
assert.equal(resolveSeason(at("2026-08-01T12:00:00+05:30"), { theme: " ON " }).season, "christmas")

// Date overrides; malformed values fall back to the campaign.
assert.equal(resolveSeason(at("2026-12-10T12:00:00+05:30"), { start: "2026-12-01T00:00:00+05:30" }).season, "christmas")
assert.equal(resolveSeason(at("2026-12-20T12:00:00+05:30"), { end: "2026-12-20T00:00:00+05:30" }).season, null)
assert.equal(resolveSeason(at("2026-12-20T12:00:00+05:30"), { start: "not a date" }).season, "christmas")

// Feature flags.
const all = resolveSeason(at("2026-12-20T12:00:00+05:30"), auto)
assert.ok(FESTIVE_FEATURES.every((key) => all.features[key]), "everything on by default")
const some = resolveSeason(at("2026-12-20T12:00:00+05:30"), { disable: "santaSleigh, snowfall,unknown" })
assert.equal(some.features.santaSleigh, false)
assert.equal(some.features.snowfall, false)
assert.equal(some.features.headerLights, true)

// Intensity.
assert.equal(resolveSeason(at("2026-12-20T12:00:00+05:30"), { intensity: "calm" }).intensity, "calm")
assert.equal(resolveSeason(at("2026-12-20T12:00:00+05:30"), { intensity: "loud" }).intensity, CHRISTMAS_2026.intensity)

// Preview param: only with the staging flag.
assert.equal(resolveSeason(at("2026-08-01T12:00:00Z"), auto, "christmas").season, null, "ignored without the preview flag")
assert.equal(resolveSeason(at("2026-08-01T12:00:00Z"), { preview: "1" }, "christmas").season, "christmas")
assert.equal(resolveSeason(at("2026-12-20T12:00:00+05:30"), { preview: "1" }, "off").season, null)
assert.equal(resolveSeason(at("2026-12-20T12:00:00+05:30"), { preview: "1" }, "bogus").season, "christmas")

assert.equal(isWithinWindow(at("2026-12-15T00:00:00+05:30"), CHRISTMAS_2026.start, CHRISTMAS_2026.end), true)
console.log("seasonal: ok")
