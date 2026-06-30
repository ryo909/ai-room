import { Icon } from "./Icon";

export function HeaderActions() {
  return (
    <header className="top-actions">
      <button type="button" className="ghost-button"><Icon name="guide" size={17} />使い方ガイド</button>
      <button type="button" className="ghost-button"><Icon name="sparkles" size={17} />Gemmaについて</button>
    </header>
  );
}
