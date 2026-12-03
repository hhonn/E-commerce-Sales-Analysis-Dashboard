import { useEffect, useRef, useState } from "react";

interface Props {
  title: string;
  sql: string;
  onClose: () => void;
  onOpen: (sql: string) => void;
}

// Side panel with the SQL behind a panel. It sits over the page instead of pushing it down.
export default function SqlDrawer({ title, sql, onClose, onOpen }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [onClose]);

  return (
    <div className="drawer-layer">
      <div className="drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
        <header className="drawer-head">
          <div>
            <p className="drawer-kicker">The query behind</p>
            <h2 id="drawer-title">{title}</h2>
          </div>
          <button ref={closeRef} type="button" className="drawer-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </header>
        <p className="drawer-note">
          This runs on the <code>orders</code> table with the filters you have set. A panel leaves out its own
          selection, so the other rows stay visible. Open it in the editor to change it.
        </p>
        <pre className="sql-code drawer-code">{sql}</pre>
        <div className="drawer-actions">
          <button type="button" className="button-primary" onClick={() => onOpen(sql)}>
            Open in SQL editor
          </button>
          <button
            type="button"
            className="button-secondary"
            onClick={() => {
              navigator.clipboard
                ?.writeText(sql)
                .then(() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                })
                .catch(() => undefined);
            }}
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </aside>
    </div>
  );
}
