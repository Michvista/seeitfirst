"use client";

import Script from "next/script";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

type Result = { state: "waiting" | "works" | "failed"; detail: string };

const waiting: Result = { state: "waiting", detail: "Not tried yet" };

const describeDevice = () =>
  `${navigator.userAgent} | framed: ${window.self !== window.top} | secure: ${window.isSecureContext}`;
const noChange = () => () => {};

export function CameraTest() {
  const video = useRef<HTMLVideoElement>(null);
  const [live, setLive] = useState<Result>(waiting);
  const [photo, setPhoto] = useState<Result>(waiting);
  const [preview, setPreview] = useState<string>();
  const [sdk, setSdk] = useState("Loading");
  const device = useSyncExternalStore(noChange, describeDevice, () => "");
  const [copied, setCopied] = useState(false);

  useEffect(() => () => URL.revokeObjectURL(preview ?? ""), [preview]);

  async function startCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setLive({ state: "failed", detail: "This browser has no camera access (getUserMedia missing)" });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      if (video.current) video.current.srcObject = stream;
      const settings = stream.getVideoTracks()[0]?.getSettings();
      setLive({
        state: "works",
        detail: `Camera works (${settings?.width ?? "?"}×${settings?.height ?? "?"}, ${settings?.facingMode ?? "facing unknown"})`,
      });
    } catch (error) {
      const e = error instanceof Error ? error : new Error(String(error));
      setLive({ state: "failed", detail: `${e.name}: ${e.message}` });
    }
  }

  function pickedPhoto(file: File | undefined) {
    if (!file) {
      setPhoto({ state: "failed", detail: "No photo came back" });
      return;
    }
    setPreview(URL.createObjectURL(file));
    setPhoto({
      state: "works",
      detail: `Photo works (${file.type || "unknown type"}, ${Math.round(file.size / 1024)} KB)`,
    });
  }

  const report = [
    `Live camera: ${live.detail}`,
    `Photo button: ${photo.detail}`,
    `Pi SDK: ${sdk}`,
    `Device: ${device}`,
  ].join("\n");

  return (
    <>
      <Script
        src="https://sdk.minepi.com/pi-sdk.js"
        onLoad={() => setSdk("Pi" in window ? "Loaded" : "Loaded, but Pi is missing")}
        onError={() => setSdk("Could not load")}
      />
      <section className="test__step">
        <h2>1. Live camera</h2>
        <p>Tap the button, then allow the camera. You should see what your back camera sees.</p>
        <button className="button" type="button" onClick={startCamera}>
          Start the camera
        </button>
        <video ref={video} className="test__video" autoPlay playsInline muted />
        <p className={`test__result test__result--${live.state}`} role="status">
          {live.detail}
        </p>
      </section>
      <section className="test__step">
        <h2>2. Photo button</h2>
        <p>The back-up plan if the live camera fails. Take a photo of anything.</p>
        <label className="button button--quiet">
          Take a photo
          <input
            className="visually-hidden"
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => pickedPhoto(e.target.files?.[0])}
          />
        </label>
        {preview && (
          // eslint-disable-next-line @next/next/no-img-element -- a local preview, never uploaded
          <img className="test__video" src={preview} alt="The photo you just took" />
        )}
        <p className={`test__result test__result--${photo.state}`} role="status">
          {photo.detail}
        </p>
      </section>
      <section className="test__step">
        <h2>3. Send the results</h2>
        <pre className="test__report">{report}</pre>
        <button
          className="button"
          type="button"
          onClick={() => navigator.clipboard.writeText(report).then(() => setCopied(true))}
        >
          {copied ? "Copied" : "Copy the results"}
        </button>
      </section>
    </>
  );
}
