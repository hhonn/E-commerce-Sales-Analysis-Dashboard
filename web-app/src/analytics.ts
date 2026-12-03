// Anonymous usage events, sent to the `events` table in Supabase (see supabase/setup.sql).
//
// What is sent: which tab, metric, filter type, example query or panel was used; counts and timings;
// for a loaded file only its type, size bucket, encoding and which standard fields were mapped.
// What is never sent: file contents, column names, filter values, SQL text, or anything about the person.
// The session id is random for each page load and is not saved in the browser.
// Nothing is sent when the URL or key is missing, or when the browser asks not to be tracked.

const URL_ = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_KEY;

type Props = Record<string, string | number | boolean | string[] | null>;

const sessionId =
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : "00000000-0000-4000-8000-000000000000".replace(/0/g, () => Math.floor(Math.random() * 16).toString(16));

const enabled = (() => {
  if (!URL_ || !KEY) return false;
  try {
    if (navigator.doNotTrack === "1" || (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl) return false;
  } catch {
    // ignore
  }
  return true;
})();

export const analyticsEnabled = enabled;

export function track(event: string, props: Props = {}) {
  if (!enabled) return;
  try {
    fetch(`${URL_}/rest/v1/events`, {
      method: "POST",
      keepalive: true,
      headers: {
        apikey: KEY!,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify({ session_id: sessionId, event, props }),
    }).catch(() => undefined);
  } catch {
    // Usage data is optional; the page never depends on it.
  }
}

/** Rough size groups, so exact row counts of someone's file are not sent. */
export function sizeBucket(n: number): string {
  if (n < 100) return "<100";
  if (n < 1_000) return "100-999";
  if (n < 10_000) return "1k-9.9k";
  if (n < 100_000) return "10k-99k";
  if (n < 1_000_000) return "100k-999k";
  return "1M+";
}
