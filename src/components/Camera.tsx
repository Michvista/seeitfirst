"use client";

import { useEffect, useRef, useState } from "react";
import { toJpeg } from "@/lib/client/photo";

type Props = {
  /** Shown above the viewfinder, e.g. what to photograph. */
  label: string;
  code?: string;
  onPhoto(photo: Blob): Promise<void>;
  onClose(): void;
};

/**
 * Takes a photo with the back camera, live. If the browser will not open the camera, it falls
 * back to the phone's own camera screen.
 */
export function Camera({ label, code, onPhoto, onClose }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<"starting" | "live" | "fallback" | "saving">("starting");
  const [error, setError] = useState<string>();

  useEffect(() => {
    let stream: MediaStream | undefined;
    let stopped = false;
    const opening = navigator.mediaDevices?.getUserMedia
      ? navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment", width: { ideal: 1920 } },
          audio: false,
        })
      : Promise.reject(new Error("No camera access in this browser"));
    opening.then(
      (s) => {
        if (stopped) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        if (video.current) video.current.srcObject = s;
        setState("live");
      },
      () => setState("fallback"),
    );
    return () => {
      stopped = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  async function send(source: Blob | HTMLVideoElement) {
    setState("saving");
    setError(undefined);
    try {
      await onPhoto(await toJpeg(source));
    } catch (e) {
      setError(e instanceof Error ? e.message : "The photo did not send. Try again.");
      setState(source instanceof Blob ? "fallback" : "live");
    }
  }

  return (
    <div className="camera" role="dialog" aria-modal="true" aria-label={label}>
      <div className="camera__top">
        <p>{label}</p>
        {code && <span className="camera__code">Hold up <b>{code}</b> on paper</span>}
      </div>
      {state === "fallback" ? (
        <div className="camera__fallback">
          <p>Your browser would not open the camera here. Use your phone&apos;s camera instead.</p>
          <label className="button">
            Open the camera
            <input
              className="visually-hidden"
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void send(file);
              }}
            />
          </label>
        </div>
      ) : (
        <div className="camera__view">
          <video ref={video} autoPlay playsInline muted />
          <span className="camera__brackets" aria-hidden="true" />
        </div>
      )}
      {error && (
        <p className="camera__error" role="alert">
          {error}
        </p>
      )}
      <div className="camera__bar">
        <button className="camera__cancel" type="button" onClick={onClose}>
          Cancel
        </button>
        {state !== "fallback" && (
          <button
            className="camera__shutter"
            type="button"
            disabled={state !== "live"}
            onClick={() => video.current && send(video.current)}
          >
            <span className="visually-hidden">{state === "saving" ? "Sending" : "Take the photo"}</span>
          </button>
        )}
        <span className="camera__status" aria-live="polite">
          {state === "saving" ? "Sending…" : state === "starting" ? "Starting…" : ""}
        </span>
      </div>
    </div>
  );
}
