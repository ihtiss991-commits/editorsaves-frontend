"use client";

import { createPortal } from "react-dom";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import SaveEditorClient from "@/components/SaveEditorClient";
import UnrealGvasEditorClient from "@/components/UnrealGvasEditorClient";

type CompatibilityResult = {
  status: "supported" | "unsupported" | "unknown" | "error";
  reason?: string;
};

type UploadResponse = {
  success?: boolean;
  alreadyStored?: boolean;
  id?: string;
  error?: string;
};

type TurnstileOptions = {
  sitekey: string;
  execution: "execute";
  appearance: "interaction-only";
  theme: "dark";
  callback: (token: string) => void;
  "expired-callback": () => void;
  "error-callback": () => void;
};

declare global {
  interface Window {
    turnstile?: {
      render: (element: HTMLElement, options: TurnstileOptions) => string;
      execute: (widgetId: string) => void;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

function TurnstileWidget({
  refreshKey,
  onToken,
  onError
}: {
  refreshKey: number;
  onToken: (token: string) => void;
  onError: () => void;
}) {
  const elementRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const onTokenRef = useRef(onToken);
  const onErrorRef = useRef(onError);
  onTokenRef.current = onToken;
  onErrorRef.current = onError;

  useEffect(() => {
    const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    if (!siteKey || !elementRef.current) {
      onErrorRef.current();
      return;
    }

    let cancelled = false;
    const renderWidget = () => {
      if (cancelled || !window.turnstile || !elementRef.current || widgetIdRef.current) return;
      try {
        const widgetId = window.turnstile.render(elementRef.current, {
          sitekey: siteKey,
          execution: "execute",
          appearance: "interaction-only",
          theme: "dark",
          callback: (token) => onTokenRef.current(token),
          "expired-callback": () => {
            onTokenRef.current("");
            const id = widgetIdRef.current;
            if (id && window.turnstile) window.turnstile.execute(id);
          },
          "error-callback": () => onErrorRef.current()
        });
        widgetIdRef.current = widgetId;
        window.turnstile.execute(widgetId);
      } catch {
        onErrorRef.current();
      }
    };

    if (window.turnstile) {
      renderWidget();
    } else {
      let script = document.querySelector<HTMLScriptElement>('script[data-editorsaves-turnstile="true"]');
      if (!script) {
        script = document.createElement("script");
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        script.dataset.editorsavesTurnstile = "true";
        document.head.appendChild(script);
      }
      script.addEventListener("load", renderWidget);
      script.addEventListener("error", onErrorRef.current);
      return () => {
        cancelled = true;
        script?.removeEventListener("load", renderWidget);
        script?.removeEventListener("error", onErrorRef.current);
      };
    }

    return () => {
      cancelled = true;
      const id = widgetIdRef.current;
      if (id && window.turnstile) {
        window.turnstile.remove(id);
        widgetIdRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (refreshKey === 0) return;
    const id = widgetIdRef.current;
    if (!id || !window.turnstile) return;
    try {
      window.turnstile.reset(id);
      window.turnstile.execute(id);
    } catch {
      onErrorRef.current();
    }
  }, [refreshKey]);

  return <div className="homepage-turnstile-slot" ref={elementRef} aria-live="polite" />;
}

export default function HomepageSaveUpload() {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const tokenRef = useRef("");
  const tokenWaiterRef = useRef<{
    resolve: (token: string) => void;
    reject: (error: Error) => void;
    timeout: number;
  } | null>(null);
  const turnstileFailedRef = useRef(false);

  const [workspaceTarget, setWorkspaceTarget] = useState<HTMLElement | null>(null);
  const [turnstileRefreshKey, setTurnstileRefreshKey] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [editorKind, setEditorKind] = useState<"rpg" | "unreal" | null>(null);
  const [phase, setPhase] = useState<
    "idle" | "uploading" | "checking" | "ready" | "unsupported" | "editor-error" | "upload-error"
  >("idle");
  const [stored, setStored] = useState(false);
  const [alreadyStored, setAlreadyStored] = useState(false);
  const [uploadId, setUploadId] = useState("");
  const [message, setMessage] = useState("");
  const [compatibilityReason, setCompatibilityReason] = useState("");
  const [sessionNumber, setSessionNumber] = useState(0);

  useEffect(() => {
    setWorkspaceTarget(document.getElementById("homepage-upload-workspace-mount"));
  }, []);

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      const anchor = event.target instanceof Element
        ? event.target.closest<HTMLAnchorElement>('a[href="#homepage-upload-button"]')
        : null;
      if (!anchor) return;
      event.preventDefault();
      inputRef.current?.click();
    };
    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, []);

  const onTurnstileToken = useCallback((token: string) => {
    if (!token) {
      tokenRef.current = "";
      return;
    }
    turnstileFailedRef.current = false;
    tokenRef.current = token;
    const waiter = tokenWaiterRef.current;
    if (waiter) {
      window.clearTimeout(waiter.timeout);
      tokenWaiterRef.current = null;
      waiter.resolve(token);
    }
  }, []);

  const onTurnstileError = useCallback(() => {
    turnstileFailedRef.current = true;
    const waiter = tokenWaiterRef.current;
    if (waiter) {
      window.clearTimeout(waiter.timeout);
      tokenWaiterRef.current = null;
      waiter.reject(new Error("Security verification could not be completed. Please reload the page and try again."));
    }
  }, []);

  const takeTurnstileToken = useCallback(async () => {
    if (turnstileFailedRef.current) {
      throw new Error("Security verification is unavailable. Please reload the page and try again.");
    }
    let token = tokenRef.current;
    if (!token) {
      token = await new Promise<string>((resolve, reject) => {
        const timeout = window.setTimeout(() => {
          tokenWaiterRef.current = null;
          reject(new Error("Security verification timed out. Please try again."));
        }, 25000);
        tokenWaiterRef.current = { resolve, reject, timeout };
      });
    }
    tokenRef.current = "";
    setTurnstileRefreshKey((value) => value + 1);
    return token;
  }, []);

  const resetSession = () => {
    setFile(null);
    setEditorKind(null);
    setPhase("idle");
    setStored(false);
    setAlreadyStored(false);
    setUploadId("");
    setMessage("");
    setCompatibilityReason("");
    setSessionNumber((value) => value + 1);
  };

  const handleFileSelection = async (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] ?? null;
    event.currentTarget.value = "";
    if (!selected) return;

    setFile(selected);
    setEditorKind(null);
    setStored(false);
    setAlreadyStored(false);
    setUploadId("");
    setCompatibilityReason("");
    setSessionNumber((value) => value + 1);

    if (selected.size === 0) {
      setPhase("upload-error");
      setMessage("This file is empty. Choose a non-empty save file.");
      return;
    }
    if (selected.size > MAX_UPLOAD_BYTES) {
      setPhase("upload-error");
      setMessage("This file exceeds the 25 MB upload limit.");
      return;
    }

    setPhase("uploading");
    setMessage("Saving your file to Supabase before checking editor compatibility.");

    let upload: UploadResponse;
    try {
      const turnstileToken = await takeTurnstileToken();
      const formData = new FormData();
      formData.set("file", selected);
      formData.set("turnstileToken", turnstileToken);
      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData
      });
      upload = await response.json() as UploadResponse;
      if (!response.ok || upload.success !== true || !upload.id) {
        throw new Error(upload.error || "Your file could not be stored. Please try again.");
      }
    } catch (error) {
      setStored(false);
      setPhase("upload-error");
      setMessage(error instanceof Error ? error.message : "Your file could not be stored. Please try again.");
      return;
    }

    setStored(true);
    setAlreadyStored(upload.alreadyStored === true);
    setUploadId(upload.id);
    setPhase("checking");
    setMessage(
      upload.alreadyStored
        ? "This file is already stored in Supabase. Checking whether an editor can open it."
        : "Your file is stored in Supabase. Checking whether an editor can open it."
    );

    try {
      const signature = new Uint8Array(await selected.slice(0, 4).arrayBuffer());
      const isGvas = signature.length === 4 &&
        signature[0] === 0x47 && signature[1] === 0x56 &&
        signature[2] === 0x41 && signature[3] === 0x53;
      setEditorKind(isGvas ? "unreal" : "rpg");
    } catch {
      setPhase("editor-error");
      setMessage("Your file is safely stored in Supabase, but this browser could not read it for editor compatibility checking.");
    }
  };

  const handleCompatibilityResult = useCallback((result: CompatibilityResult) => {
    setCompatibilityReason(result.reason || "");
    if (result.status === "supported") {
      setPhase("ready");
      setMessage("Your file is stored in Supabase. A compatible editor is ready below.");
    } else if (result.status === "error") {
      setPhase("editor-error");
      setMessage("Your file is safely stored in Supabase, but the editor encountered a processing problem. Your original upload has not been changed.");
    } else {
      setPhase("unsupported");
      setMessage("Your file is successfully stored in Supabase, but the available editor cannot safely edit this format yet. Your original file is preserved.");
    }
  }, []);

  const statusTitle =
    phase === "uploading" ? "Saving your file"
    : phase === "checking" ? "File stored — checking compatibility"
    : phase === "ready" ? "Editor ready"
    : phase === "unsupported" ? "Format not supported yet"
    : phase === "editor-error" ? "Editor could not open this file"
    : phase === "upload-error" ? "File was not stored"
    : "";

  const statusClass =
    phase === "ready" ? "is-success"
    : phase === "unsupported" || phase === "editor-error" || phase === "upload-error" ? "is-warning"
    : "is-progress";

  return (
    <>
      <input
        ref={inputRef}
        className="homepage-save-file-input"
        type="file"
        onChange={handleFileSelection}
        aria-label="Upload a game save file"
      />
      {workspaceTarget && createPortal(
        <div className="homepage-upload-workspace">
          <TurnstileWidget
            refreshKey={turnstileRefreshKey}
            onToken={onTurnstileToken}
            onError={onTurnstileError}
          />
          {file && phase !== "idle" && (
            <section className="homepage-upload-panel" aria-live="polite">
              <div className={"homepage-upload-status " + statusClass}>
                <span className="homepage-upload-status-icon" aria-hidden="true">
                  {phase === "ready" ? "✓" : phase === "unsupported" || phase === "editor-error" || phase === "upload-error" ? "!" : ""}
                </span>
                <div className="homepage-upload-status-copy">
                  <strong>{statusTitle}</strong>
                  <p>{message}</p>
                  {phase === "checking" && <span className="homepage-upload-inline-spinner" aria-hidden="true" />}
                </div>
              </div>
              <div className="homepage-upload-file-summary">
                <span>{file.name}</span>
                <small>{(file.size / (1024 * 1024)).toFixed(2)} MB{uploadId ? " · Supabase record saved" : ""}{alreadyStored ? " · Existing stored copy" : ""}</small>
              </div>
              {stored && editorKind && (
                <div className="homepage-inline-editor">
                  {editorKind === "unreal" ? (
                    <UnrealGvasEditorClient
                      key={sessionNumber}
                      initialFile={file}
                      embedded
                      onCompatibilityResult={handleCompatibilityResult}
                    />
                  ) : (
                    <SaveEditorClient
                      key={sessionNumber}
                      initialFile={file}
                      embedded
                      onCompatibilityResult={handleCompatibilityResult}
                    />
                  )}
                </div>
              )}
              {compatibilityReason && phase !== "ready" && (
                <p className="homepage-upload-compatibility-detail">{compatibilityReason}</p>
              )}
              <div className="homepage-upload-footer">
                <span>{stored ? "Your original file remains stored in Supabase." : "The file has not been stored."}</span>
                <button type="button" onClick={resetSession}>Choose another file</button>
              </div>
            </section>
          )}
        </div>,
        workspaceTarget
      )}
    </>
  );
}
