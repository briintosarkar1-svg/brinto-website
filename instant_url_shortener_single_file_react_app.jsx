import React, { useMemo, useRef, useState } from "react";

// Single‑file React app (no signup, instant shortening) powered by public shortener APIs.
// Tries is.gd first (links don’t expire per service policy), falls back to TinyURL.
// Clean, responsive UI with copy-to-clipboard and graceful error handling.

export default function App() {
  const [longUrl, setLongUrl] = useState("");
  const [shortUrl, setShortUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const isValid = useMemo(() => {
    try {
      // Accepts http(s) and other valid URL schemes
      // but we’ll strongly encourage http(s) for redirect compatibility
      const u = new URL(longUrl.trim());
      return !!u.protocol;
    } catch {
      return false;
    }
  }, [longUrl]);

  async function shorten(url: string) {
    setError(null);
    setShortUrl(null);
    setCopied(false);
    setLoading(true);
    try {
      // 1) Try is.gd JSON API
      const isgd = await fetch(
        `https://is.gd/create.php?format=json&url=${encodeURIComponent(url)}`,
        { method: "GET" }
      );
      if (isgd.ok) {
        const data = await isgd.json();
        if (data && data.shorturl) {
          setShortUrl(data.shorturl);
          return;
        }
        if (data && data.errormessage) {
          // If is.gd explicitly returns an error, try fallback
          console.warn("is.gd error:", data.errormessage);
        }
      }

      // 2) Fallback to TinyURL simple API
      const tiny = await fetch(
        `https://tinyurl.com/api-create.php?url=${encodeURIComponent(url)}`,
        { method: "GET" }
      );
      if (!tiny.ok) throw new Error("TinyURL request failed");
      const text = await tiny.text();
      if (!text || !/^https?:\/\//i.test(text)) {
        throw new Error("Unexpected TinyURL response");
      }
      setShortUrl(text.trim());
    } catch (e: any) {
      console.error(e);
      setError(
        e?.message ||
          "We couldn’t shorten that link right now. Please check the URL and try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid) {
      setError("Please paste a valid URL (including http:// or https://).");
      return;
    }
    await shorten(longUrl.trim());
  }

  async function copyToClipboard() {
    if (!shortUrl) return;
    try {
      await navigator.clipboard.writeText(shortUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.error(e);
      setError("Couldn’t copy to clipboard. You can copy it manually.");
    }
  }

  function reset() {
    setLongUrl("");
    setShortUrl(null);
    setError(null);
    setCopied(false);
    inputRef.current?.focus();
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        {/* Card */}
        <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8">
          <header className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
              Instant URL Shortener
            </h1>
            <p className="mt-2 text-gray-600 text-sm sm:text-base">
              Paste a long link, get a short one. No signup. Links redirect
              properly and are designed to be long‑lasting.
            </p>
          </header>

          {/* Form */}
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label htmlFor="longUrl" className="sr-only">
                Long URL
              </label>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  id="longUrl"
                  ref={inputRef}
                  type="url"
                  inputMode="url"
                  placeholder="https://example.com/very/long/link?with=params&and=tracking"
                  className="flex-1 rounded-xl border border-gray-200 focus:border-black focus:ring-2 focus:ring-black/10 px-4 py-3 text-gray-900 placeholder:text-gray-400 outline-none"
                  value={longUrl}
                  onChange={(e) => setLongUrl(e.target.value)}
                  autoFocus
                  required
                />
                <button
                  type="submit"
                  disabled={loading || !longUrl}
                  className="inline-flex items-center justify-center rounded-xl bg-black text-white px-6 py-3 font-medium shadow-sm disabled:opacity-50"
                >
                  {loading ? (
                    <span className="animate-pulse">Shortening…</span>
                  ) : (
                    "Shorten"
                  )}
                </button>
              </div>
              <p className="mt-2 text-xs text-gray-500">
                Tip: include <span className="font-mono">https://</span> for best results.
              </p>
            </div>
          </form>

          {/* Result */}
          {error && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700"
            >
              {error}
            </div>
          )}

          {shortUrl && (
            <div className="mt-6">
              <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-3">
                <div className="flex-1 w-full break-all">
                  <p className="text-xs uppercase tracking-wide text-gray-500">
                    Shortened link
                  </p>
                  <a
                    href={shortUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-block text-lg font-semibold text-blue-700 hover:underline"
                  >
                    {shortUrl}
                  </a>
                </div>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    onClick={copyToClipboard}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 text-white px-4 py-2 font-medium shadow-sm hover:bg-blue-700"
                  >
                    {/* Copy icon */}
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      className="h-5 w-5"
                    >
                      <path d="M16 1a4 4 0 0 1 4 4v9a1 1 0 1 1-2 0V5a2 2 0 0 0-2-2H9a1 1 0 1 1 0-2h7ZM6 5a4 4 0 0 1 4-4 1 1 0 1 1 0 2 2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2 1 1 0 1 1 2 0 4 4 0 0 1-4 4H10a4 4 0 0 1-4-4V5Z" />
                    </svg>
                    {copied ? "Copied!" : "Copy"}
                  </button>
                  <button
                    onClick={reset}
                    className="hidden sm:inline-flex items-center justify-center rounded-xl border border-gray-300 bg-white px-4 py-2 font-medium text-gray-700 hover:bg-gray-100"
                  >
                    Shorten another
                  </button>
                </div>
              </div>
              <p className="mt-2 text-xs text-gray-500">
                Powered by public APIs (is.gd → TinyURL fallback). No account required.
              </p>
            </div>
          )}

          {/* Footer note */}
          <footer className="mt-8 text-xs text-gray-500 leading-relaxed">
            Shortened links are generated via third‑party services that state they do not
            expire under normal use. As with any external service, availability may vary.
          </footer>
        </div>

        {/* Tiny footer */}
        <div className="text-center text-xs text-gray-400 mt-4">
          © {new Date().getFullYear()} Instant URL Shortener
        </div>
      </div>
    </div>
  );
}
