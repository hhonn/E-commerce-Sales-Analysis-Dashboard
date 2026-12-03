import { useRef, useState } from "react";
import { sizeBucket, track } from "../analytics";
import {
  FIELDS,
  buildOrdersTable,
  guessMapping,
  loadUserFile,
  type BuildResult,
  type Encoding,
  type LoadedFile,
  type Mapping,
} from "../engine/mapping";

interface Props {
  onCancel: () => void;
  onReady: (file: LoadedFile, build: BuildResult, mapping: Mapping) => void;
}

const MAX_MB = 200;

type Step =
  | { kind: "pick" }
  | { kind: "reading"; name: string }
  | { kind: "map"; file: LoadedFile & { encoding: string }; mapping: Mapping }
  | { kind: "building"; file: LoadedFile & { encoding: string }; mapping: Mapping };

export default function FileLoader({ onCancel, onReady }: Props) {
  const [step, setStep] = useState<Step>({ kind: "pick" });
  const [error, setError] = useState<string | null>(null);
  const [encoding, setEncoding] = useState<Encoding>("auto");
  const [dragging, setDragging] = useState(false);
  const [lastFile, setLastFile] = useState<File | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function read(file: File, enc: Encoding = encoding) {
    setError(null);
    if (file.size > MAX_MB * 1e6) {
      setError(`This file is ${(file.size / 1e6).toFixed(0)} MB. Files over ${MAX_MB} MB may not fit in the browser's memory.`);
    }
    setLastFile(file);
    setStep({ kind: "reading", name: file.name });
    try {
      const loaded = await loadUserFile(file, enc);
      track("file_loaded", {
        ext: (file.name.split(".").pop() ?? "").toLowerCase().slice(0, 5),
        rows_bucket: sizeBucket(loaded.rows),
        cols: loaded.columns.length,
        encoding: loaded.encoding,
        sample: file.name === "sample_sales.csv",
      });
      setStep({ kind: "map", file: loaded, mapping: guessMapping(loaded.columns) });
    } catch (e) {
      track("file_error", { kind: "read", ext: (file.name.split(".").pop() ?? "").toLowerCase().slice(0, 5) });
      setError(`Could not read ${file.name}: ${(e as Error).message}`);
      setStep({ kind: "pick" });
    }
  }

  async function build() {
    if (step.kind !== "map") return;
    setError(null);
    setStep({ ...step, kind: "building" });
    try {
      const result = await buildOrdersTable(step.file, step.mapping);
      onReady(step.file, result, step.mapping);
    } catch (e) {
      track("file_error", { kind: "build" });
      setError((e as Error).message);
      setStep({ ...step, kind: "map" });
    }
  }

  return (
    <section className="loader" aria-labelledby="loader-title">
      <header className="loader-head">
        <h2 id="loader-title">Use your own sales file</h2>
        <button type="button" className="link-button" onClick={onCancel}>
          Back to Olist data
        </button>
      </header>

      {error && (
        <p className="notice is-error" role="alert">
          {error}
        </p>
      )}

      {(step.kind === "pick" || step.kind === "reading") && (
        <>
          <p className="loader-intro">
            Any table where each row is an order or an order line works: an export from your shop, POS or a
            spreadsheet. You need at least a date and an amount column. The file is read inside this browser tab and
            is not uploaded anywhere.
          </p>
          <div
            className={`dropzone${dragging ? " is-dragging" : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const f = e.dataTransfer.files[0];
              if (f) read(f);
            }}
          >
            {step.kind === "reading" ? (
              <p>Reading {step.name}… The SQL engine loads the first time, which can take a few seconds.</p>
            ) : (
              <>
                <p className="dropzone-main">Drop a .csv or .xlsx file here</p>
                <button type="button" className="button-primary" onClick={() => inputRef.current?.click()}>
                  Choose a file
                </button>
                <input
                  ref={inputRef}
                  type="file"
                  accept=".csv,.tsv,.txt,.xlsx"
                  hidden
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) read(f);
                    e.target.value = "";
                  }}
                />
              </>
            )}
          </div>
          <div className="loader-options">
            <label>
              <span>Text encoding for CSV</span>
              <select value={encoding} onChange={(e) => setEncoding(e.target.value as Encoding)}>
                <option value="auto">Detect automatically</option>
                <option value="utf-8">UTF-8</option>
                <option value="windows-874">Thai (Windows-874 / TIS-620)</option>
                <option value="utf-16le">UTF-16</option>
              </select>
            </label>
            <span className="sample-links">
              <button
                type="button"
                className="link-button"
                onClick={async () => {
                  const res = await fetch(`${import.meta.env.BASE_URL}data/sample_sales.csv`);
                  const blob = await res.blob();
                  read(new File([blob], "sample_sales.csv", { type: "text/csv" }));
                }}
              >
                Try it with a sample file
              </button>
              {import.meta.env.VITE_SMALL_FILES !== "1" && (
                <a href={`${import.meta.env.BASE_URL}data/sample_sales.csv`} download>
                  Download the sample
                </a>
              )}
            </span>
          </div>
        </>
      )}

      {(step.kind === "map" || step.kind === "building") && (
        <>
          <p className="loader-intro">
            <strong>{step.file.name}</strong>: {step.file.rows.toLocaleString("en-US")} rows,{" "}
            {step.file.columns.length} columns
            {step.file.encoding !== "utf-8" && <> (read as {step.file.encoding})</>}.{" "}
            {lastFile && (
              <button
                type="button"
                className="link-button"
                onClick={() => setStep({ kind: "pick" })}
              >
                Choose a different file
              </button>
            )}
          </p>

          <div className="preview-wrap">
            <table className="preview">
              <thead>
                <tr>
                  {step.file.columns.map((c) => (
                    <th key={c.name} scope="col">
                      {c.name}
                      <span className="preview-type">{c.type.toLowerCase()}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {step.file.preview.map((r, i) => (
                  <tr key={i}>
                    {r.map((v, j) => (
                      <td key={j}>{v === null ? "" : String(v)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 className="mapping-title">Which column is which?</h3>
          <p className="loader-intro">
            We guessed from the column names. Fields you leave empty are skipped, and the panels that need them are
            hidden.
          </p>
          <div className="mapping">
            {FIELDS.map((f) => (
              <label key={f.key} className="mapping-row">
                <span className="mapping-label">
                  {f.label}
                  {f.required && <span className="required"> (required)</span>}
                  <span className="mapping-help">{f.help}</span>
                </span>
                <select
                  value={step.mapping[f.key] ?? ""}
                  onChange={(e) =>
                    setStep({
                      ...step,
                      kind: "map",
                      mapping: { ...step.mapping, [f.key]: e.target.value || undefined },
                    })
                  }
                >
                  <option value="">{f.required ? "Choose a column" : "Not in this file"}</option>
                  {step.file.columns.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <div className="loader-actions">
            <button
              type="button"
              className="button-primary"
              disabled={step.kind === "building" || !step.mapping.order_date || !step.mapping.amount}
              onClick={build}
            >
              {step.kind === "building" ? "Building…" : "Build dashboard"}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
