/**
 * The vial sticker on a vaccination dose in the Wellness Book, like the label a
 * vet peels off the vial onto a paper vaccination card: brand, batch, and the
 * manufacture and expiry months. Built only from what the owner typed into the
 * dose form (details.brand / batch / mfg_month / expiry_month), so it shows
 * exactly the lines that were filled in. A dose with none of them gets a dashed
 * spot that opens the form instead.
 */

import { Plus, Syringe } from "@/components/icons"
import type { PetRecord } from "@/lib/api"
import { formatDay } from "@/lib/passport"

/** "2023-09" → "SEP 2023", as vial labels print it. */
export const formatLabelMonth = (month: string) =>
  new Date(`${month}-01T00:00:00Z`)
    .toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" })
    .toUpperCase()

export const hasStickerDetails = (r: PetRecord) =>
  Boolean(r.details?.brand || r.details?.batch || r.details?.mfg_month || r.details?.expiry_month)

/** A small, steady tilt per dose, so a page of stickers looks hand-placed without moving between renders. */
const tiltOf = (id: string) => {
  let h = 0
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0
  return ((Math.abs(h) % 5) - 2) * 0.75
}

export default function VaccineSticker({ record: r, onAdd }: { record: PetRecord; onAdd: () => void }) {
  if (!hasStickerDetails(r)) {
    return (
      <button
        type="button"
        onClick={onAdd}
        className="flex h-[92px] w-[168px] shrink-0 flex-col items-center justify-center gap-1 rounded-[12px] border border-dashed border-[#cbccdd] text-[13px] font-semibold text-[#7e7fab] transition-colors hover:bg-[#f2f3f8] hover:text-kudlz-primary"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        Add sticker details
      </button>
    )
  }

  const d = r.details ?? {}
  const lines: [string, string][] = [
    ...(d.batch ? [["B.No.", String(d.batch)] as [string, string]] : []),
    ...(d.mfg_month ? [["MFG.", formatLabelMonth(String(d.mfg_month))] as [string, string]] : []),
    ...(d.expiry_month ? [["EXP.", formatLabelMonth(String(d.expiry_month))] as [string, string]] : []),
  ]

  return (
    <figure
      className="relative w-[168px] shrink-0 overflow-hidden rounded-[10px] border border-[#e3e3ed] bg-white shadow-[0_2px_6px_rgba(57,58,127,0.12)]"
      style={{ transform: `rotate(${tiltOf(r.id)}deg)` }}
      aria-label={`Vaccine sticker: ${[d.brand || r.title, ...lines.map(([k, v]) => `${k} ${v}`)].join(", ")}`}
    >
      {/* Peeling corner. */}
      <span
        aria-hidden="true"
        className="absolute right-0 top-0 h-4 w-4 bg-[linear-gradient(225deg,#f2f3f8_50%,#dcdcea_50%)] shadow-[-1px_1px_2px_rgba(57,58,127,0.15)]"
      />
      <div className="px-3 pb-2 pt-2.5">
        <p className="truncate pr-3 text-[13px] font-extrabold uppercase tracking-[0.04em] text-kudlz-primary">{d.brand || r.title}</p>
        {d.brand && <p className="truncate text-[11.5px] text-[#7e7fab]">{r.title}</p>}
        {lines.length > 0 && (
          <dl className="mt-1.5 space-y-0.5 font-mono text-[11.5px] leading-4 text-[#414284]">
            {lines.map(([k, v]) => (
              <div key={k} className="flex gap-1.5">
                <dt className="w-10 shrink-0 text-[#7e7fab]">{k}</dt>
                <dd className="truncate">{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      <figcaption className="flex items-center gap-1.5 bg-kudlz-primary px-3 py-1 text-[11px] font-semibold text-white">
        <Syringe className="h-3 w-3" aria-hidden="true" />
        Given {formatDay(r.date)}
      </figcaption>
    </figure>
  )
}
