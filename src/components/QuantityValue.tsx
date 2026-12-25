/** Keep the actual integer visible immediately; only the new glyph eases in. */
export function QuantityValue({value}:{value:number}) {
 return <span className="inline-block tabular-nums" aria-live="polite" aria-atomic="true">
  <span key={value} className="le-quantity-value" data-quantity-value={value}>{value}</span>
 </span>;
}
