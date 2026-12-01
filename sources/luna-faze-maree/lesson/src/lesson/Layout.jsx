import { Stats, SubTabs } from './ui.jsx';

export function ModuleLayout({ side, title, subtitle, badge, stats, tabs, tab, onTab, children }) {
  return (
    <div className="mp-module">
      <aside className="mp-side">{side}</aside>
      <div className="mp-main">
        <div className="mp-main-head">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          {badge && <span className="mp-badge"><i />{badge}</span>}
        </div>
        {stats && <Stats items={stats} />}
        {tabs && <SubTabs tabs={tabs} value={tab} onChange={onTab} />}
        <div className="mp-main-body" key={tab}>{children}</div>
      </div>
    </div>
  );
}

export function SideBlock({ title, children }) {
  return (
    <div className="mp-side-block">
      {title && <h4>{title}</h4>}
      {children}
    </div>
  );
}

export function SideHero({ title, tag, meta, children }) {
  return (
    <div className="mp-side-block">
      <div className="mp-side-title">
        <h3>{title}</h3>
        {tag && <span className="mp-pill-accent">{tag}</span>}
      </div>
      {meta && <div className="mp-side-meta">{meta}</div>}
      {children && <div className="mp-prose">{children}</div>}
    </div>
  );
}
