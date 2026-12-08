# WickLatch design

## Direction

An inspection terminal built around a measuring rule. The rule uses the full width for position notional, with a clear boundary between the configured stop amount and the rest. The brand mark repeats that exact geometry in miniature. Position data, exits and proof form one task sequence. The source and case selector are controls with clear state.

Three directions were considered. A light transaction receipt offered a strong audit surface but weakened rapid comparison of amounts. A chart-first order terminal risked making price movement look like the product. The selected measuring instrument uses a restrained dark green-gray working surface, pale olive for configured reduction, warm clay for remaining notional, and straight 25% intervals. The fitted ruler is the signature, with the actual resize immediately below it. The original icon concepts are saved in [brand/concepts.svg](brand/concepts.svg).

## References

- OpenRail gives the product promise a prominent working entry point and backs its trail with independent receipts. WickLatch pairs the wallet form directly with the same case's chain links and exact input disclosure. Its original design uses a dark tool workspace and a measured split. [OpenRail](https://openrail.incepture.dev/)
- Pokter puts the search/action in the opening screen and keeps its methodology and limits nearby. WickLatch makes both provenance and uncertainty available from the inspected position. [Pokter](https://pokter.xyz/)
- Free Financetek puts a playable finance tool in the opening instead of starting with static collateral. WickLatch opens with the genuine product and verified case. [Framer Marketplace listing](https://www.framer.com/marketplace/templates/financetek/)
- 21st.dev was consulted for compact control grouping, Mobbin for narrow-screen task sequence, and Recent for icon and Open Graph composition. React Bits, Magic UI, beUI, 60fps and MotionIn provided timing and comparison references. WickLatch uses native disclosure, restrained chart transitions and a static reduced-motion state. [21st.dev](https://21st.dev/) [Mobbin](https://mobbin.com/) [Recent](https://recent.design/) [React Bits](https://reactbits.dev/) [Magic UI](https://magicui.design/) [beUI](https://beui.dev/) [60fps](https://60fps.design/) [MotionIn](https://motionin.design/)

OpenRail, Pokter and Financetek were rendered and inspected in Chromium. No reference assets were included in the release.

## System

- Surface tokens use warm charcoal-green, one raised surface, and low-emphasis rules. The primary control and configured notional use pale olive. Warm clay is reserved for remaining or attention-needed values. The legend and text state carry meaning alongside color.
- Instrument Sans is the text face. IBM Plex Mono is reserved for quantities, slots and account fragments. Currency displays use tabular digits.
- The main surface uses a two-column position and order arrangement on desktop and a one-column flow on narrow screens. Inspection actions remain available next to the current position. Cases and live snapshots are explicitly identified.
- CSS motion is tied to data, hover and disclosure. The rail uses transform and a stable layout. Reduced motion removes interpolation and entry movement.
- Use the split ruler at a minimum of 16px for favicons and 24px for the UI. The horizontal wordmark needs 120px and at least one ruler-stroke width of clear space. Use the dark-surface, light-surface, mono and reversed assets as supplied.

Token source is [src/tokens.css](src/tokens.css). The editable logo and social sources are in [brand](brand) and distribution variants are in [public/brand](public/brand). The mark and layouts were authored for WickLatch. Self-hosted font licenses are included. Trademark clearance was outside this build. [Instrument Sans license](public/fonts/InstrumentSans-OFL.txt) [IBM Plex Mono license](public/fonts/IBMPlexMono-OFL.txt)

## Render review

Hallmark's app-screen audit and the Impeccable heuristic review found weak disabled styling, a competing accent inside the asset heading, and disclosure focus that did not move to the disclosed content. The visual pass also found inconsistent transaction alignment on phones. These were corrected and recaptured at 1440 × 960, 820 × 1024, and 390 × 844. The checking, stale, full-stop and hypothetical views were exercised. The recorded mobile view returned zero axe violations after correcting the accessible name of the wallet link.

Hallmark's static audit had zero failures. Its two remaining warnings correspond to the bounded coverage chart fill, under 5% of the viewport, and a generic button rule whose background is transparent. The Hallmark render runner could not find Puppeteer; the real renders were instead inspected using installed Chromium through Playwright. The Impeccable review used its detector and in-thread browser assessment. The detector flagged Instrument Sans as overused. It remains the body face, with the product's data and measured split carrying the distinctive visual work.

## Graphite workspace and replay

The redesign keeps the WickLatch mark, financial typography and measurement colors. Graphite separates the instrument, compact terminal and evidence rail. The hero uses the actual Jupiter snapshot. The replay moves position length on a fixed USD scale while the stop marker stays anchored. The four discrete records and their sources remain visible in reduced-motion mode. Market quotes and historical evidence use separate sections, timestamps and labels.

OpenRail’s live page showed active animation counts changing as the browser moved from its opening through later sections. WickLatch applies that staged energy to a position amount and its finalized proof. The 21st.dev timeline component informed scroll pacing, while the Financetek listing and Pokter supported keeping the working task above long-form explanations. The graphs and interface use original code and existing licensed type. [OpenRail](https://openrail.incepture.dev/) · [21st.dev timeline](https://dev.21st.dev/%40hyperiux/components/timeline) · [Financetek](https://www.framer.com/marketplace/templates/financetek/) · [Pokter](https://pokter.xyz/)
