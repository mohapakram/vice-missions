/** Button prompts in the bottom corner: [{ label, glyph, onClick, disabled }]. */
export function Prompts({ items }) {
  return (
    <div className="prompts">
      {items.filter(Boolean).map(({ label, glyph, onClick, disabled }) => (
        <button key={label} onClick={onClick} disabled={disabled}>
          {label}<kbd>{glyph}</kbd>
        </button>
      ))}
    </div>
  );
}
