import type { Metadata } from "next";
import { CameraTest } from "./CameraTest";

export const metadata: Metadata = { title: "Camera test", robots: { index: false } };

export default function CameraTestPage() {
  return (
    <main id="main" className="test">
      <h1>Camera test</h1>
      <p>
        Open this page in Pi Browser on your phone. It checks whether a viewer can take photos live
        at the flat. Nothing is saved or sent anywhere.
      </p>
      <CameraTest />
    </main>
  );
}
