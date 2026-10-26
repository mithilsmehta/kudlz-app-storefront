/**
 * Self-check for the vaccine entry rows (Wellness Book and onboarding step 4).
 * The storefront has no test runner; Node runs this directly:
 *
 *   node --experimental-strip-types src/lib/vaccinations.test.mts
 */
import assert from "node:assert/strict"

import { doseLog, newDoseRow, OTHER_VACCINE, rowsToDoses, VACCINE_SCHEDULE, vaccineProgress } from "./vaccinations.ts"

const dog = VACCINE_SCHEDULE.dog
const row = (vaccine: string, date: string, otherName = "") => ({ ...newDoseRow(), vaccine, date, otherName })

// A complete row maps the key to its schedule name.
assert.deepEqual(rowsToDoses([row("rabies", "2026-01-10")], dog), {
  doses: [{ vaccine: "rabies", name: "Anti-rabies", date: "2026-01-10" }],
})

// "Other" takes the typed name, trimmed; without one it is refused.
assert.equal(rowsToDoses([row(OTHER_VACCINE, "2026-01-10", "  Lyme ")], dog).doses[0].name, "Lyme")
assert.equal(rowsToDoses([row(OTHER_VACCINE, "2026-01-10")], dog).error, "type the vaccine's name.")

// Missing date, numbered once there is more than one row.
assert.equal(
  rowsToDoses([row("rabies", "2026-01-10"), row("dhppi", "")], dog).error,
  "Vaccine 2: pick the date it was given.",
)

// Edit flow (PetVaccinations): a blank row is an error. Onboarding: it is skipped,
// and numbering still matches the rows on screen.
assert.equal(rowsToDoses([newDoseRow()], dog).error, "choose a vaccine.")
assert.deepEqual(rowsToDoses([newDoseRow()], dog, true), { doses: [] })
assert.equal(rowsToDoses([newDoseRow(), row("", "2026-01-10")], dog, true).error, "Vaccine 2: choose a vaccine.")

console.log("vaccinations: ok")

// Wellness Book pages: one entry per dose, oldest first, numbered per vaccine;
// only each vaccine's latest dose carries the next-due suggestion.
{
  const log = [
    { vaccine: "dhppi", name: "DHPPi", date: "2026-03-01" },
    { vaccine: "rabies", name: "Anti-rabies", date: "2026-02-01" },
    { vaccine: "dhppi", name: "DHPPi", date: "2026-02-08" },
  ]
  const pages = doseLog(log, vaccineProgress(log, "dog", "2026-03-02"))
  assert.deepEqual(pages.map((d) => [d.entry.date, d.doseNo]), [["2026-02-01", 1], ["2026-02-08", 1], ["2026-03-01", 2]])
  assert.equal(pages[1].next, null)
  assert.equal(pages[2].next?.label, "Dose 3 of 3")
  assert.equal(pages[2].entry, log[0]) // same object, so a delete removes exactly this dose
  console.log("doseLog: ok")
}
