"use client";
import jsQR from "jsqr";
import { useEffect, useRef, useState } from "react";
import styles from "../features.module.css";

/** Opens the camera and calls onScan once with the text of the first QR code it sees. */
export default function QrScanner({ onScan }) {
  const videoRef = useRef(null);
  const [error, setError] = useState();

  useEffect(() => {
    let stream;
    let timer;
    let stopped = false;
    const canvas = document.createElement("canvas");

    function readFrame() {
      const video = videoRef.current;
      if (stopped || !video) return;
      if (video.videoWidth) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        context.drawImage(video, 0, 0);
        const image = context.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(image.data, image.width, image.height);
        if (code?.data) {
          onScan(code.data);
          return;
        }
      }
      timer = setTimeout(readFrame, 200);
    }

    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (stopped) return stream.getTracks().forEach((track) => track.stop());
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        readFrame();
      } catch {
        if (!stopped) setError("Camera not available. Allow camera access, or type the asset tag instead.");
      }
    }
    start();

    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [onScan]);

  if (error) return <p role="alert" className={styles.error}>{error}</p>;
  return <video ref={videoRef} className={styles.video} muted playsInline />;
}
