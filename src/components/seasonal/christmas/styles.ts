/**
 * Christmas 2026 homepage decoration styles.
 *
 * Shipped as a string inside the lazy festive JS chunk and mounted as a <style>
 * element by ChristmasHome, rather than as a CSS module: a lazily imported CSS
 * file makes webpack add its CSS-chunk loader to the runtime that EVERY route
 * downloads. This way no other page carries a byte of it, and React removes the
 * <style> element when the homepage (or the campaign) unmounts.
 *
 * Every class and keyframe is prefixed "kzx-" (s.fill → "kzx-fill") and is only
 * rendered by the festive layer. Selectors that mention existing homepage
 * classes (.hero-pet, .ticket) always end in a kzx- class.
 */
export const s = new Proxy({} as Record<string, string>, { get: (_, key) => `kzx-${String(key)}` })

/*
 * Tailwind scans src/ for class-like words and emits a utility for each one it
 * knows, on EVERY page. Writing the drop shadow filter name or the named ease
 * timing keywords out literally here would add three global utilities, so the
 * timing functions are cubic-bezier() and the filter name is assembled.
 */
const DROP_SHADOW = ["drop", "shadow"].join("-")

export const CSS = `
/*
 * Christmas 2026 homepage decorations.
 *
 * Every selector here is a hashed local class rendered only by the festive
 * layer (ChristmasHome.tsx), so nothing in this file can match an element on
 * another page — even after a client-side navigation leaves this CSS in memory.
 * Brand tokens come from Home.module.css (--navy, --orange …) with literal
 * fallbacks for the header and footer, which sit outside .referenceHome.
 *
 * Motion: transform/opacity only (one JS loop: the hero hat and scarf, see RigPiece). Paused offscreen ([data-paused]
 * on the anchor host), while the tab is hidden (html[data-kz-paused]), and
 * replaced by still poses under prefers-reduced-motion.
 */

/* ------------------------------------------------------------ hosts */
.kzx-fill, .kzx-navHost { position: absolute; inset: 0; pointer-events: none; }
.kzx-fill *, .kzx-navHost * { pointer-events: none; }
:where(.kzx-fill, .kzx-navHost) :where(img, svg) { display: block; max-width: none; user-select: none; -webkit-user-drag: none; }
.kzx-navHost { z-index: 1; }
.kzx-art { display: block; background: center / contain no-repeat; }
.kzx-fill[data-paused] *, html[data-kz-paused] .kzx-fill *, html[data-kz-paused] .kzx-navHost *, html[data-kz-paused] .kzx-sky * { animation-play-state: paused !important; }

/* ------------------------------------------------------------ light strings */
.kzx-lights { position: absolute; left: 0; right: 0; display: block; height: 24px; overflow: hidden;
  background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='56' height='14'%3E%3Cpath d='M0 1.5Q28 16 56 1.5' fill='none' stroke='%2300025A' stroke-opacity='.5' stroke-width='1.5'/%3E%3C/svg%3E") repeat-x 0 0 / var(--p, 56px) 14px; }
.kzx-lightsDark { background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='56' height='14'%3E%3Cpath d='M0 1.5Q28 16 56 1.5' fill='none' stroke='%23FFFDF8' stroke-opacity='.55' stroke-width='1.5'/%3E%3C/svg%3E"); }
.kzx-bulb { position: absolute; top: 7px; left: var(--x); width: 9px; height: 13px; border-radius: 50% 50% 46% 46% / 58% 58% 42% 42%; background: var(--c);
  box-shadow: inset -2px -2px 0 rgba(0, 2, 90, .12), 0 0 6px 1px color-mix(in srgb, var(--c) 60%, transparent); }
.kzx-bulb::before { content: ""; position: absolute; top: -3px; left: 2px; width: 5px; height: 4px; border-radius: 1px; background: #1b1f80; }
.kzx-lightsDark .kzx-bulb::before { background: #c9cbe6; }
.kzx-bulb::after { content: ""; position: absolute; inset: -6px -5px -4px; border-radius: 50%; background: radial-gradient(circle, color-mix(in srgb, var(--c) 65%, transparent), transparent 68%); opacity: .3; animation: kzx-glow 2.8s cubic-bezier(.42, 0, .58, 1) var(--d) infinite; }
.kzx-still .kzx-bulb::after { animation: none; opacity: .7; }
@keyframes kzx-glow { 0%, 100% { opacity: .25; } 50% { opacity: 1; } }

/* ------------------------------------------------------------ swing / generic motion */
.kzx-swing { transform-origin: 50% 0; animation: kzx-swing 3.8s cubic-bezier(.42, 0, .58, 1) infinite alternate; }
@keyframes kzx-swing { from { transform: rotate(-5deg); } to { transform: rotate(5deg); } }

/* ------------------------------------------------------------ header */
.kzx-navLights { top: 100%; margin-top: -2px; }
.kzx-navSwag { position: absolute; top: calc(100% - 6px); width: 120px; opacity: .98; }
.kzx-navSwagL { left: 0; transform: scaleX(-1); }
.kzx-navSwagR { right: 0; }
.kzx-phoneLights { top: -8px; }
.kzx-pinned { position: absolute; z-index: 2; transform-origin: 45.3% 84%; filter: ${DROP_SHADOW}(0 2px 2px rgba(0, 2, 90, .18)); }
.kzx-logoHat { filter: none; }

/* ------------------------------------------------------------ snow */
.kzx-snow { position: absolute; inset: 0; overflow: hidden; pointer-events: none; border-radius: inherit; }
.kzx-flake { position: absolute; top: 0; left: var(--x); width: var(--s); height: 100%; transform: translate3d(0, calc(var(--y) * 1%), 0); animation: kzx-fall var(--d) linear var(--delay) infinite; }
.kzx-flake::before { content: ""; position: absolute; top: calc(var(--s) * -1); left: 0; width: var(--s); height: var(--s); opacity: var(--o);
  background: url(/seasonal/christmas/snowflake.svg) center / contain no-repeat; animation: kzx-sway var(--sw) cubic-bezier(.42, 0, .58, 1) infinite alternate; }
.kzx-snowSky .kzx-flake::before { background-image: url(/seasonal/christmas/snowflake-sky.svg); }
.kzx-dot::before { background: #fff; border-radius: 50%; transform: scale(.55); box-shadow: 0 0 4px rgba(156, 195, 255, .9); }
.kzx-snowSky .kzx-dot::before { background: #cfe1ff; }
@keyframes kzx-fall { from { transform: translate3d(0, -2%, 0); } to { transform: translate3d(0, 102%, 0); } }
@keyframes kzx-sway { from { translate: -10px 0; rotate: 0deg; } to { translate: 10px 0; rotate: 120deg; } }

/* ------------------------------------------------------------ bursts */
.kzx-burst { position: absolute; width: 0; height: 0; z-index: 6; }
.kzx-particle { position: absolute; left: -8px; top: -8px; background: center / contain no-repeat; animation: kzx-pop 1.1s cubic-bezier(.16, 1, .3, 1) forwards; }
@keyframes kzx-pop { 0% { transform: translate(0, 0) scale(.3) rotate(0); opacity: 0; } 15% { opacity: 1; } 100% { transform: translate(var(--dx), var(--dy)) scale(1) rotate(var(--r)); opacity: 0; } }

/* ------------------------------------------------------------ santa */
/* One flight: in from the left through the clear band above the headline, then a steep climb out through the
   top before it reaches the pet (the layer starts under the sticky header, so it vanishes into the sky). The team
   galloping and bobbing out of step, the sleigh swaying a beat behind them, stardust twinkling in its wake. */
.kzx-sky { position: fixed; left: 0; right: 0; top: 0; height: 260px; overflow: hidden; pointer-events: none; z-index: 35; }
.kzx-sleighTrack { position: absolute; left: 0; top: 0; width: var(--w); will-change: transform; animation: kzx-fly 12s linear forwards; }
.kzx-sleighBob { animation: kzx-bob 1.6s cubic-bezier(.42, 0, .58, 1) infinite alternate; }
.kzx-sleigh { width: 100%; height: auto; overflow: visible; filter: ${DROP_SHADOW}(0 10px 12px rgba(0, 2, 90, .18)); }
@keyframes kzx-fly {
  0% { transform: translate3d(-102%, 44px, 0) rotate(-3deg); }
  28% { transform: translate3d(calc(22vw - 50%), 24px, 0) rotate(-1deg); }
  50% { transform: translate3d(calc(40vw - 50%), 34px, 0) rotate(1.5deg); }
  65% { transform: translate3d(calc(52vw - 50%), 18px, 0) rotate(-6deg); }
  100% { transform: translate3d(calc(72vw - 50%), -240px, 0) rotate(-18deg); }
}
@keyframes kzx-bob { from { transform: translateY(-6px); } to { transform: translateY(7px); } }
@media (max-width: 767px) {
  .kzx-sky { height: 64px; }
  .kzx-sleighTrack { animation: kzx-fly-phone 9s linear forwards; }
  .kzx-sleighBob { animation-name: kzx-bob-phone; }
}
@keyframes kzx-fly-phone {
  0% { transform: translate3d(-102%, 10px, 0) rotate(-2deg); }
  50% { transform: translate3d(calc(50vw - 50%), 2px, 0) rotate(1deg); }
  80% { transform: translate3d(calc(80vw - 50%), 0, 0) rotate(-5deg); }
  100% { transform: translate3d(calc(100vw + 4%), -40px, 0) rotate(-14deg); }
}
@keyframes kzx-bob-phone { from { transform: translateY(-2px); } to { transform: translateY(3px); } }
.kzx-deer { animation: kzx-deer .9s cubic-bezier(.42, 0, .58, 1) infinite alternate; }
@keyframes kzx-deer { from { transform: translateY(-5px) rotate(-2deg); } to { transform: translateY(4px) rotate(2deg); } }
.kzx-deerHead { transform-box: fill-box; transform-origin: 25% 100%; animation: kzx-nod .45s cubic-bezier(.42, 0, .58, 1) infinite alternate; }
@keyframes kzx-nod { from { transform: rotate(-4deg); } to { transform: rotate(3deg); } }
.kzx-legF, .kzx-legB { transform-box: fill-box; transform-origin: 0 0; animation: kzx-gallop .45s cubic-bezier(.42, 0, .58, 1) infinite alternate; }
.kzx-legB { transform-origin: 100% 0; animation-name: kzx-kick; }
@keyframes kzx-gallop { from { transform: rotate(-22deg); } to { transform: rotate(16deg); } }
@keyframes kzx-kick { from { transform: rotate(18deg); } to { transform: rotate(-16deg); } }
.kzx-sleighBody { transform-box: fill-box; transform-origin: 100% 50%; animation: kzx-sway 1.6s cubic-bezier(.42, 0, .58, 1) infinite alternate; animation-delay: -.5s; }
@keyframes kzx-sway { from { transform: rotate(-2deg) translateY(3px); } to { transform: rotate(1.5deg) translateY(-3px); } }
.kzx-santaHatTip { transform-box: fill-box; transform-origin: 88% 30%; animation: kzx-flap .5s cubic-bezier(.42, 0, .58, 1) infinite alternate; }
@keyframes kzx-flap { from { transform: rotate(-6deg); } to { transform: rotate(8deg); } }
.kzx-nose { animation: kzx-glow 1.2s cubic-bezier(.42, 0, .58, 1) infinite; }
.kzx-spark { transform-box: fill-box; transform-origin: 50% 50%; animation: kzx-spark 1.4s cubic-bezier(.42, 0, .58, 1) infinite; }
@keyframes kzx-spark { 0% { opacity: 0; transform: translateX(0) scale(.4) rotate(0); } 30% { opacity: 1; transform: translateX(-8px) scale(1.1) rotate(25deg); } 100% { opacity: 0; transform: translateX(-34px) scale(.5) rotate(70deg); } }
.kzx-dust { animation: kzx-dust 1.6s cubic-bezier(.42, 0, .58, 1) infinite alternate; }
@keyframes kzx-dust { from { opacity: .45; } to { opacity: 1; } }

/* ------------------------------------------------------------ tree */
.kzx-tl { animation: kzx-twinkle 2.5s cubic-bezier(.42, 0, .58, 1) infinite; }
@keyframes kzx-twinkle { 0%, 100% { opacity: .35; } 50% { opacity: 1; } }
.kzx-tstar { transform-box: fill-box; transform-origin: 50% 50%; animation: kzx-starGlow 3s cubic-bezier(.42, 0, .58, 1) infinite alternate; }
@keyframes kzx-starGlow { from { transform: scale(.94); } to { transform: scale(1.06); } }

/* ------------------------------------------------------------ hero */
.kzx-heroTree { position: absolute; z-index: 0; left: -6%; bottom: 3%; width: clamp(110px, 11vw, 170px); height: auto; }
.kzx-heroGifts { position: absolute; z-index: 3; left: 50%; bottom: 1%; width: 0; height: 0; }
.kzx-heroGiftA { position: absolute; bottom: 0; left: -150px; width: clamp(46px, 4.4vw, 66px); }
.kzx-heroGiftB { position: absolute; bottom: 0; left: 78px; width: clamp(40px, 3.8vw, 56px); }
.kzx-heroCane { position: absolute; bottom: 2px; left: -96px; width: 20px; transform: rotate(14deg); }
.kzx-greeting { position: absolute; z-index: 6; right: calc(100% - 40px); top: 60%; white-space: nowrap; display: inline-flex; align-items: center; gap: 8px; max-width: min(300px, 60%); padding: 9px 16px 9px 10px; border-radius: 999px;
  background: #fff; color: var(--navy, #00025a); font-weight: 800; font-size: 15px; line-height: 1.2; letter-spacing: -.01em; box-shadow: inset 0 0 0 2px var(--o100, #ffd8b0), 0 10px 22px -14px rgba(0, 2, 90, .35);
  animation: kzx-greet .7s cubic-bezier(.34, 1.4, .64, 1) both .4s; }
.kzx-greetingStar { width: 22px; flex: none; margin-top: -8px; }
@keyframes kzx-greet { from { opacity: 0; transform: translateY(8px) scale(.9); } to { opacity: 1; transform: none; } }
.kzx-rigPiece { position: absolute; z-index: 6; left: 0; top: 0; width: 60px; visibility: hidden; will-change: transform; }
.kzx-rigHat { transform-origin: 45.3% 84%; }
.kzx-rigScarf { z-index: 5; transform-origin: 50% 37.5%; }

/* ------------------------------------------------------------ shop by pet */
.kzx-cardPattern { position: absolute; inset: 0; z-index: -2; opacity: .9;
  background: radial-gradient(circle, rgba(156, 195, 255, .55) 2px, transparent 2.6px) 0 0 / 30px 30px, radial-gradient(circle, rgba(255, 183, 112, .5) 1.6px, transparent 2.2px) 15px 15px / 30px 30px;
  -webkit-mask: linear-gradient(100deg, transparent 30%, #000 75%); mask: linear-gradient(100deg, transparent 30%, #000 75%); }
.kzx-cardFlake { position: absolute; z-index: -2; opacity: .8; }
.kzx-clip { position: absolute; inset: 0; z-index: 2; overflow: hidden; border-radius: inherit; }
.kzx-round { border-radius: inherit; }
.kzx-cornerRibbon { position: absolute; top: 26px; right: -54px; width: 210px; padding: 8px 0; transform: rotate(38deg); background: var(--orange, #ff7b00); color: var(--navy, #00025a);
  font: 800 12px/1 var(--font-body, sans-serif); letter-spacing: .14em; text-transform: uppercase; text-align: center; box-shadow: 0 6px 14px -8px rgba(0, 2, 90, .5); }
.kzx-cornerRibbon::before { content: ""; position: absolute; inset: 3px 0; border-block: 1.5px dashed rgba(255, 253, 248, .85); }
.kzx-cardGifts { position: absolute; z-index: 1; left: 4.5%; bottom: 6%; display: flex; align-items: flex-end; gap: 4px; }
.kzx-cardGift { width: clamp(40px, 4.2vw, 62px); }
.kzx-cardCane { width: 18px; transform: rotate(10deg); }
.kzx-cardOrnament { position: absolute; z-index: 1; top: -2px; left: 46%; width: clamp(30px, 3vw, 42px); }

/* ------------------------------------------------------------ offers */
.kzx-wrapH, .kzx-wrapV { position: absolute; z-index: -1; background: linear-gradient(var(--navy, #00025a), var(--navy, #00025a)) center / 100% 4px no-repeat, rgba(255, 253, 248, .22); }
.kzx-wrapH { left: 0; right: 0; top: 34px; height: 18px; }
.kzx-wrapV { top: 0; bottom: 0; left: 10px; width: 18px; background: linear-gradient(90deg, var(--navy, #00025a), var(--navy, #00025a)) center / 4px 100% no-repeat, rgba(255, 253, 248, .22); }
.kzx-offersBow { position: absolute; z-index: 1; top: -2px; left: -4px; width: clamp(88px, 8vw, 118px); filter: ${DROP_SHADOW}(0 6px 8px rgba(0, 2, 90, .25)); }
.kzx-offersSnow { z-index: -1; opacity: .7; }
.kzx-offersStack { position: absolute; z-index: 2; right: 3%; bottom: calc(100% - 14px); width: clamp(70px, 6.4vw, 92px); }
.kzx-offersBell { position: absolute; z-index: 2; right: calc(3% + clamp(118px, 11vw, 165px)); bottom: calc(100% - 40px); width: 40px; transform-origin: 50% 0; }
.kzx-ticketStripe { position: absolute; left: 0; right: 0; top: 0; height: 5px; border-radius: inherit; border-bottom-left-radius: 0; border-bottom-right-radius: 0;
  background: repeating-linear-gradient(-45deg, var(--orange, #ff7b00) 0 8px, #fff 8px 16px); opacity: .9; }
.kzx-ticketGift { position: absolute; top: 10px; right: 10px; width: 30px; height: 30px; overflow: visible; }
.kzx-lid { transition: transform .45s cubic-bezier(.34, 1.4, .64, 1); transform-box: fill-box; transform-origin: 0% 100%; }
.kzx-lidStars { opacity: 0; transition: opacity .3s; }
.ticket:hover .kzx-lid, .ticket:focus-within .kzx-lid { transform: translate(-2px, -7px) rotate(-16deg); }
.ticket:hover .kzx-lidStars, .ticket:focus-within .kzx-lidStars { opacity: 1; }

/* ------------------------------------------------------------ day journey */
.kzx-morningCorner { position: absolute; top: 24px; right: 0; width: clamp(130px, 14vw, 220px); }
.kzx-warmGlow { position: absolute; left: 50%; top: 18%; width: min(60vw, 640px); aspect-ratio: 1; translate: -50% 0; border-radius: 50%; z-index: -1;
  background: radial-gradient(circle, rgba(255, 184, 112, .28), transparent 62%); }
.kzx-lunchGifts { position: absolute; top: clamp(40px, 6vw, 90px); right: var(--gut, 24px); display: flex; align-items: flex-end; gap: 6px; }
.kzx-lunchGiftA { width: clamp(46px, 4.4vw, 70px); }
.kzx-lunchGiftB { width: clamp(38px, 3.6vw, 56px); }
.kzx-lunchBow { position: absolute; top: clamp(30px, 5vw, 70px); right: calc(var(--gut, 24px) + clamp(110px, 10vw, 150px)); width: clamp(54px, 5vw, 76px); transform: rotate(-10deg); }
.kzx-sunsetLights { top: clamp(12px, 2vw, 30px); }
.kzx-sunsetSticker { position: absolute; top: clamp(50px, 6vw, 90px); right: calc(var(--gut, 24px) + clamp(40px, 5vw, 80px)); width: clamp(70px, 7vw, 110px); aspect-ratio: 760 / 1234; }
.kzx-stickerPet { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; object-position: 50% 100%; }
.kzx-stickerScarf { position: absolute; left: 33%; top: 30%; width: 34%; }

/* ------------------------------------------------------------ celebrate */
.kzx-starPattern { position: absolute; inset: 0; z-index: -1;
  background: radial-gradient(circle, rgba(255, 253, 248, .55) 1.6px, transparent 2.2px) 0 0 / 34px 34px, radial-gradient(circle, rgba(0, 2, 90, .14) 2px, transparent 2.6px) 17px 17px / 34px 34px;
  -webkit-mask: linear-gradient(90deg, transparent 40%, #000); mask: linear-gradient(90deg, transparent 40%, #000); }
.kzx-festiveGarland { position: absolute; left: 0; right: 0; top: 0; height: 34px; z-index: 2; background: url(/seasonal/christmas/garland-tile.svg) repeat-x 0 -6px / 120px 33px; }
.kzx-festiveLights { top: 10px; }
.kzx-festiveTree { position: absolute; z-index: 1; right: 2.5%; bottom: 0; width: clamp(110px, 11vw, 170px); height: auto; }
.kzx-festiveGifts { position: absolute; z-index: 1; right: calc(2.5% + clamp(92px, 9.5vw, 150px)); bottom: 6px; }
.kzx-festiveStack { width: clamp(90px, 8vw, 128px); }
.kzx-snowBurst { position: absolute; inset: 0; z-index: 3; animation: kzx-burstFade 4.2s cubic-bezier(.42, 0, 1, 1) forwards; }
.kzx-snowBurst .kzx-flake { animation-duration: calc(var(--d) * .38); }
@keyframes kzx-burstFade { 0% { opacity: 0; } 8% { opacity: 1; } 75% { opacity: 1; } 100% { opacity: 0; } }

/* ------------------------------------------------------------ bedtime / karma */
.kzx-nightLights { top: 0; }
.kzx-nightStar { position: absolute; top: 4px; right: 12%; width: 34px; }
/* "KUDLZ Care" / "Rewards & Wallet": a hanging bauble and a small gift scene in the empty corner */
.kzx-progOrn { position: absolute; top: -6px; right: 26px; width: 30px; transform-origin: 50% 0; }
.kzx-progFlakes { position: absolute; inset: 0; border-radius: inherit; overflow: hidden; background:
  radial-gradient(circle at 78% 30%, rgba(221, 231, 250, .5) 0 1.6px, transparent 2.4px),
  radial-gradient(circle at 64% 18%, rgba(221, 231, 250, .35) 0 1.2px, transparent 2px),
  radial-gradient(circle at 90% 54%, rgba(221, 231, 250, .4) 0 1.4px, transparent 2.2px),
  radial-gradient(circle at 70% 62%, rgba(221, 231, 250, .3) 0 1.1px, transparent 1.8px),
  radial-gradient(circle at 56% 40%, rgba(221, 231, 250, .25) 0 1px, transparent 1.6px); }
.kzx-progScene { position: absolute; right: 18px; bottom: 16px; display: flex; align-items: flex-end; gap: 4px; }
.kzx-progScene::before { content: ""; position: absolute; z-index: -1; left: -30%; right: -30%; top: -40%; bottom: -30%; background: radial-gradient(closest-side, rgba(255, 184, 112, .3), transparent); }
.kzx-progScene::after { content: ""; position: absolute; z-index: -1; left: -14%; right: -14%; bottom: -7px; height: 14px; border-radius: 50%; background: #FFFDF8; opacity: .92; box-shadow: 0 0 10px rgba(221, 231, 250, .5); }
.kzx-progScene { isolation: isolate; }
.kzx-progGift { width: clamp(46px, 4.2vw, 60px); }
.kzx-progGiftSm { width: clamp(30px, 2.8vw, 40px); }
.kzx-progCane { width: clamp(16px, 1.4vw, 20px); transform: rotate(10deg); }
.kzx-progStack { width: clamp(78px, 7vw, 104px); }
.kzx-karmaCorner { position: absolute; top: -26px; right: -14px; width: clamp(120px, 12vw, 180px); }

/* ------------------------------------------------------------ footer */
.kzx-footerGarland { position: absolute; left: 0; right: 0; top: -16px; height: 34px; background: url(/seasonal/christmas/garland-tile.svg) repeat-x 0 0 / 120px 33px; }
.kzx-footerLights { top: 14px; }
.kzx-footerOrnaments { position: absolute; left: 0; right: 0; top: 10px; height: 0; }
.kzx-fo1, .kzx-fo2, .kzx-fo3, .kzx-fo4 { position: absolute; top: 0; width: 28px; }
.kzx-fo1 { left: 24%; } .kzx-fo2 { left: 46%; width: 24px; animation-delay: -1s; } .kzx-fo3 { left: 63%; width: 30px; animation-delay: -2s; } .kzx-fo4 { left: 84%; width: 32px; animation-delay: -.5s; }
.kzx-footerGifts { position: absolute; right: var(--kudlz-gutter, 24px); bottom: calc(100% + 6px); display: flex; align-items: flex-end; gap: 4px; }
.kzx-footerGiftA { width: 54px; } .kzx-footerGiftB { width: 44px; }
.kzx-footerGreeting { position: absolute; left: 50%; top: -30px; translate: -50% 0; z-index: 2; white-space: nowrap; padding: 7px 16px; border-radius: 999px; background: var(--orange, #ff7b00); color: #00025a;
  font: 800 13px/1.2 var(--font-body, sans-serif); letter-spacing: .02em; box-shadow: 0 8px 18px -10px rgba(0, 2, 90, .5), inset 0 0 0 2px #ffb870; }

/* ------------------------------------------------------------ responsive: placed per breakpoint, not just scaled */
@media (max-width: 1100px) {
  .kzx-festiveGifts { display: none; }
  /* offers panel stacks (heading above cards): ribbons ride in the panel padding so they never cross the heading or copy */
  .kzx-wrapH { top: 2px; } .kzx-wrapV { left: auto; right: 2px; }
  .kzx-offersBow { left: auto; right: -8px; top: -18px; width: 72px; }
}
/* 901–1239px: no free space between the welcome form and the pet, so the greeting would cover "Save" — hide it there */
@media (min-width: 901px) and (max-width: 1239px) {
  .kzx-greeting { display: none; }
}
/* 768–1023px: the pet-card copy box reaches the bottom-left corner, where the gifts would cover "Explore …" */
@media (min-width: 768px) and (max-width: 1023px) {
  .kzx-cardGifts { display: none; }
}
@media (max-width: 900px) {
  .kzx-heroTree { left: 1%; bottom: 2%; width: clamp(80px, 18vw, 130px); }
  .kzx-greeting { right: auto; left: 2%; top: 44%; max-width: 210px; white-space: normal; }
  .kzx-heroGiftA { left: -120px; } .kzx-heroGiftB { left: 62px; }
}
@media (max-width: 767px) {
  /* card titles sit beside the icon at the top on phones: the gift moves to the free bottom-right corner */
  .kzx-ticketGift { top: auto; bottom: 14px; right: 14px; }
  .kzx-cornerRibbon { top: 18px; right: -60px; width: 190px; font-size: 10px; padding: 6px 0; }
  .kzx-cardOrnament { display: none; }
  .kzx-offersStack { width: 62px; right: 5%; }
  .kzx-offersBell { display: none; }
  .kzx-morningCorner { width: 84px; top: 0; }
  .kzx-phoneLights { top: -12px; }
  .kzx-lunchBow { display: none; }
  .kzx-sunsetSticker { display: none; } /* would sit on the time label and heading on phones */
  .kzx-footerGreeting { font-size: 12px; top: -34px; }
  .kzx-fo2, .kzx-fo4 { display: none; }
  .kzx-fo1 { left: 60%; } .kzx-fo3 { left: 80%; }
  .kzx-footerGifts { display: none; }
  .kzx-karmaCorner { width: 100px; top: -18px; }
}
@media (max-width: 560px) {
  .kzx-greeting { left: 0; max-width: 150px; font-size: 13.5px; }
}
@media (max-width: 420px) {
  .kzx-heroTree { display: none; }
  .kzx-heroCane { display: none; }
  .kzx-greeting { font-size: 13.5px; padding: 7px 12px 7px 8px; }
  .kzx-greetingStar { width: 18px; }
}
@media (max-width: 374px) {
  /* the time label ("BREAKFAST", "LUNCH") fills the row on the narrowest phones */
  .kzx-morningCorner, .kzx-lunchGifts { display: none; }
}

/* ------------------------------------------------------------ reduced motion: still poses */
@media (prefers-reduced-motion: reduce) {
  .kzx-bulb::after { animation: none; opacity: .7; }
  .kzx-swing, .kzx-tl, .kzx-tstar, .kzx-nose, .kzx-legF, .kzx-legB, .kzx-sleighBob, .kzx-greeting, .kzx-deer, .kzx-deerHead, .kzx-sleighBody, .kzx-santaHatTip, .kzx-spark, .kzx-dust { animation: none; }
  .kzx-flake, .kzx-flake::before { animation: none; }
  .kzx-snowBurst { animation: kzx-burstFadeStill 3s ease forwards; }
  .kzx-snowBurst .kzx-flake { animation: none; }
  .kzx-lid { transition: none; }
}
@keyframes kzx-burstFadeStill { 0%, 70% { opacity: 1; } 100% { opacity: 0; } }
`
