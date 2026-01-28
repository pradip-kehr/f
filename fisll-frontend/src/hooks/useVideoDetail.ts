import { useEffect, useRef, useState } from "react";

interface UseVideoDetailResult {
  duration: number | null;
  hasAudio: boolean | null;
  isFetching: boolean;
  error: string | null;
}

export const useVideoDetail = (file?: File): UseVideoDetailResult => {
  const [duration, setDuration] = useState<number | null>(null);
  const [hasAudio, setHasAudio] = useState<boolean | null>(null);
  const [isFetching, setIsFetching] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    if (!file || !file.type?.includes("video")) return;

    setIsFetching(true);
    setError(null);
    setHasAudio(null);
    setDuration(null);

    const video = document.createElement("video");
    videoRef.current = video;
    video.preload = "metadata";
    video.muted = true; // allow autoplay/play without sound
    video.playsInline = true;
    video.style.position = "fixed";
    video.style.left = "-9999px";
    document.body.appendChild(video);

    const objectUrl = URL.createObjectURL(file);
    video.src = objectUrl;

    let resolved = false;

    const cleanup = () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
      try {
        if (audioCtxRef.current) {
          audioCtxRef.current.close().catch(() => {});
          audioCtxRef.current = null;
        }
      } catch (e) {
        console.log("Error", e);
      }
      if (video) {
        video.pause();
        video.removeAttribute("src");
        video.load();
        video.onloadedmetadata = null;
        video.onerror = null;
        video.remove();
      }
      try {
        URL.revokeObjectURL(objectUrl);
      } catch (e) {
        console.log(e)
      }
    };

    const finalize = (value: boolean | null, err?: string) => {
      if (resolved) return;
      resolved = true;
      setHasAudio(value);
      setIsFetching(false);
      if (err) setError(err);
      cleanup();
    };

    video.onerror = () => {
      finalize(null, "Invalid video file or cannot load metadata.");
    };

    const shortPlayAndCheck = async () => {
      // 1) Basic DOM properties (fast)
      if ((video as any).audioTracks && (video as any).audioTracks.length > 0) {
        finalize(true);
        return;
      }
      // Some browsers expose boolean flags
      if (typeof (video as any).mozHasAudio === "boolean") {
        finalize((video as any).mozHasAudio);
        return;
      }
      if (typeof (video as any).webkitHasAudio === "boolean") {
        finalize((video as any).webkitHasAudio);
        return;
      }

      // 2) Try captureStream after attempting to play briefly
      // Some browsers only populate captureStream audio tracks once playback has started.
      try {
        // attempt to play (muted) - allowed because user initiated the file input
        await video.play().catch(() => {});
      } catch (e) {
        console.log(e)
      }

      try {
        const stream = (video as any).captureStream?.();
        if (stream && stream.getAudioTracks().length > 0) {
          finalize(true);
          return;
        }
      } catch (e) {
        // ignore and continue
        console.log(e)
      }

      // 3) webkitAudioDecodedByteCount (Blink/WebKit)
      try {
        const decoded = (video as any).webkitAudioDecodedByteCount;
        if (typeof decoded === "number" && decoded > 0) {
          finalize(true);
          return;
        }
      } catch (e) {
        console.log(e)
      }

      // 4) As a last client-side resort: use WebAudio analyser to detect any non-zero audio energy
      // Create an AudioContext and connect the media element; measure amplitude for a short window.
      try {
        const AudioContextCtor = (window as any).AudioContext || (window as any).webkitAudioContext;
        if (!AudioContextCtor) {
          // no AudioContext API available — we gave our best shot
          finalize(false);
          return;
        }

        const audioCtx = new AudioContextCtor();
        audioCtxRef.current = audioCtx;
        const source = audioCtx.createMediaElementSource(video);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 2048;
        analyserRef.current = analyser;
        source.connect(analyser);
        analyser.connect(audioCtx.destination); // not audible because video.muted=true

        const data = new Uint8Array(analyser.frequencyBinCount);
        const start = performance.now();
        // let foundEnergy = false;

        const checkLoop = () => {
          analyser.getByteTimeDomainData(data);
          // compute simple RMS-like energy
          let sum = 0;
          for (let i = 0; i < data.length; i++) {
            const v = data[i] - 128;
            sum += v * v;
          }
          const rms = Math.sqrt(sum / data.length);
          // threshold: tuned conservatively; you can lower if you expect very quiet audio
          if (rms > 1.5) {
            // foundEnergy = true;
            finalize(true);
            return;
          }
          if (performance.now() - start > 800) {
            // measured ~800ms and no energy
            finalize(false);
            return;
          }
          rafRef.current = requestAnimationFrame(checkLoop);
        };

        // give the browser a small moment to decode / produce audio frames
        timeoutRef.current = window.setTimeout(() => {
          rafRef.current = requestAnimationFrame(checkLoop);
        }, 120);
      } catch (err) {
        console.log(err);
        // audio context creation failed — fallback to "no audio"
        finalize(false);
      }
    };

    // Wait for metadata first so duration is accurate
    video.onloadedmetadata = () => {
      setDuration(video.duration ?? null);
      // run the detection flow
      shortPlayAndCheck().catch(() => finalize(false));
    };

    // safety timeout: if nothing resolves in X ms, give up
    const globalTimeout = window.setTimeout(() => {
      if (!resolved) finalize(null, "Timeout while detecting audio.");
    }, 10000);

    // Cleanup on unmount / file change
    return () => {
      clearTimeout(globalTimeout);
      cleanup();
    };
  }, [file]);

  return {
    duration,
    hasAudio,
    isFetching,
    error,
  };
};
