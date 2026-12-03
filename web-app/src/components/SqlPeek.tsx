interface Props {
  sql: string;
  title: string;
  onShow: (title: string, sql: string) => void;
  label?: string;
}

// A small button under each panel. The query opens in a side drawer, so the page does not move.
export default function SqlPeek({ sql, title, onShow, label = "Show SQL" }: Props) {
  return (
    <button type="button" className="sql-button" onClick={() => onShow(title, sql)}>
      <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M5.5 4 2 8l3.5 4M10.5 4 14 8l-3.5 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {label}
    </button>
  );
}
