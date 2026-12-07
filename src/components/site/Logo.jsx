import { SYMBOL, WORDMARK } from "./logo-paths";
import { cx } from "./ui";

/**
 * The Vira Engineering logo, drawn inline from its outlines (logo-paths.js).
 * It has one version: charcoal, navy and amber, and it always stands on white. There is no white
 * version, so it is never placed on navy or on a photograph.
 *
 * Set the height with a class; the width follows. Never stretch it, recolour
 * a piece of it or add effects. `symbol` draws the VA mark on its own.
 */
export function Logo({ symbol = false, className = "" }) {
  const art = symbol ? SYMBOL : WORDMARK;
  return (
    <svg viewBox={art.viewBox} aria-hidden="true" focusable="false" className={cx("logo block w-auto", className)} style={{ aspectRatio: String(art.ratio) }}>
      {art.paths.map((p, i) => (
        <path key={i} d={p.d} className={`logo-${p.tone}`} fillRule={p.rule} />
      ))}
    </svg>
  );
}
