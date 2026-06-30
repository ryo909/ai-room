import { Icon } from "./Icon";

const menu = [
  ["ホーム", "home"], ["履歴", "history"], ["お気に入り", "star"],
  ["マイノート", "note"], ["設定", "settings"], ["ヘルプ", "help"],
] as const;

export function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark" aria-hidden="true"><span>✦</span><span>✦</span></div>
        <h1>AI解説室</h1>
        <p>文章を、わかりやすく、深く。</p>
      </div>
      <nav className="nav" aria-label="メインメニュー">
        {menu.map(([label, icon], index) => (
          <div className={`nav-item ${index === 0 ? "active" : ""}`} key={label} aria-current={index === 0 ? "page" : undefined}>
            <Icon name={icon} /> <span>{label}</span>
          </div>
        ))}
      </nav>
      <div className="daily-card">
        <span className="daily-plant" aria-hidden="true">🌱</span>
        <strong>今日のひとこと</strong>
        <p>「わかる！」の積み重ねが、<br />未来のあなたをつくります。</p>
      </div>
    </aside>
  );
}
