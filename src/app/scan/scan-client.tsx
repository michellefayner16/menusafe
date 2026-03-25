"use client";

import { MobileShell } from "@/components/mobile-shell";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

const MAX_BYTES = 12 * 1024 * 1024;

export function ScanClient() {
  const router = useRouter();
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const clearPreview = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
  };

  const submitFile = async (file: File) => {
    setError(null);
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("Image must be 12 MB or smaller.");
      return;
    }

    clearPreview();
    setPreviewUrl(URL.createObjectURL(file));

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("image", file);

      const res = await fetch("/api/scan/analyze", {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      const payload = (await res.json()) as {
        ok?: boolean;
        data?: unknown;
        raw?: string;
        error?: string;
        paywall?: boolean;
      };

      if (res.status === 402 && payload.paywall) {
        try {
          sessionStorage.setItem("menusafe_scan_results", JSON.stringify({ paywall: true }));
        } catch {
          setError("Could not open paywall state.");
          return;
        }
        router.push("/results");
        router.refresh();
        return;
      }

      if (!res.ok) {
        setError(payload.error ?? `Request failed (${res.status}).`);
        return;
      }

      if (payload.ok === true && payload.data !== undefined) {
        try {
          sessionStorage.setItem(
            "menusafe_scan_results",
            JSON.stringify({
              data: payload.data,
              raw: payload.raw,
              scanId: "scanId" in payload ? (payload as { scanId?: string }).scanId : undefined,
            }),
          );
        } catch {
          setError("Could not store results. Try a smaller image.");
          return;
        }
        router.push("/results");
        router.refresh();
        return;
      }

      if (payload.ok === false && payload.raw) {
        try {
          sessionStorage.setItem(
            "menusafe_scan_results",
            JSON.stringify({
              parseError: true,
              raw: payload.raw,
              scanId: "scanId" in payload ? (payload as { scanId?: string }).scanId : undefined,
            }),
          );
        } catch {
          setError("Could not store results. Try a smaller image.");
          return;
        }
        router.push("/results");
        router.refresh();
        return;
      }

      setError(payload.error ?? "Unexpected response from server.");
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) void submitFile(file);
  };

  return (
    <MobileShell title="Scan">
      <div className="relative flex flex-1 flex-col gap-4">
        {loading ? (
          <div
            className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-teal-950/40 backdrop-blur-sm"
            role="status"
            aria-live="polite"
            aria-busy="true"
          >
            <div
              className="size-12 animate-spin rounded-full border-4 border-white border-t-transparent"
              aria-hidden
            />
            <p className="text-sm font-medium text-white drop-shadow">Analyzing menu…</p>
          </div>
        ) : null}

        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={onFileChange}
          tabIndex={-1}
          aria-hidden
        />
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={onFileChange}
          tabIndex={-1}
          aria-hidden
        />

        <div className="flex flex-col gap-4 rounded-2xl border border-dashed border-teal-300 bg-white/80 p-6 text-center">
          <div className="mx-auto rounded-full bg-teal-100 p-4 text-teal-700">
            <svg className="size-10" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM18.75 10.5h.008v.008h-.008V10.5Z" />
            </svg>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-teal-950">Scan a menu</h2>
            <p className="mt-1 text-sm text-teal-800/70">
              Use your camera or pick a photo from your library. We’ll analyze it with your saved
              allergens.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => cameraInputRef.current?.click()}
              className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 text-base font-semibold text-white shadow-md shadow-teal-900/15 transition enabled:active:scale-[0.99] enabled:hover:bg-teal-700 disabled:opacity-50"
            >
              <svg className="size-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM18.75 10.5h.008v.008h-.008V10.5Z" />
              </svg>
              Use camera
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => fileInputRef.current?.click()}
              className="flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-teal-200 bg-white px-4 text-base font-semibold text-teal-800 transition enabled:active:scale-[0.99] enabled:hover:bg-teal-50 disabled:opacity-50"
            >
              <svg className="size-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3A1.5 1.5 0 0 0 1.5 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Z" />
              </svg>
              Upload photo
            </button>
          </div>

          {previewUrl ? (
            <div className="mt-2">
              <p className="mb-2 text-xs font-medium text-teal-800/70">Preview</p>
              {/* Blob preview — next/image is awkward for object URLs */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt="Selected menu preview"
                className="mx-auto max-h-48 w-full max-w-xs rounded-lg object-contain ring-1 ring-teal-900/10"
              />
            </div>
          ) : null}

          {error ? (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-red-200" role="alert">
              {error}
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Link
            href="/onboarding"
            className="flex min-h-11 items-center justify-center rounded-xl border border-teal-200 bg-white text-sm font-semibold text-teal-800 active:bg-teal-50"
          >
            Update allergens
          </Link>
          <Link
            href="/profile"
            className="flex min-h-11 items-center justify-center rounded-xl border border-teal-200 bg-white text-sm font-semibold text-teal-800 active:bg-teal-50"
          >
            Profile
          </Link>
        </div>
      </div>
    </MobileShell>
  );
}
