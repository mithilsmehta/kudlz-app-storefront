/**
 * SVG filters that show photos as a dog or a cat sees them, applied from
 * globals.css (PET THEME) while <html data-pet> is set.
 *
 * Both are dichromats with no red-sensitive cone, so the matrix is the Viénot
 * deuteranopia simulation: reds and greens fold onto one yellow-brown axis,
 * blue survives. Cats also see colour far less saturated, so theirs is
 * desaturated on top.
 */

const DICHROMAT = "0.29 0.71 0 0 0  0.29 0.71 0 0 0  -0.02 0.02 1 0 0  0 0 0 1 0"

export default function PetVisionFilters() {
  return (
    <svg aria-hidden="true" width="0" height="0" className="absolute">
      <filter id="dog-vision" colorInterpolationFilters="sRGB">
        <feColorMatrix type="matrix" values={DICHROMAT} />
      </filter>
      <filter id="cat-vision" colorInterpolationFilters="sRGB">
        <feColorMatrix type="matrix" values={DICHROMAT} />
        <feColorMatrix type="saturate" values="0.5" />
      </filter>
    </svg>
  )
}
