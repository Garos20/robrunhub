"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { PauseIcon, PlayIcon, Volume2Icon, VolumeXIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { SECTION_CLIP, type SectionClip, TRAILER } from "@/lib/media";
import { cn } from "@/lib/utils";

type HlsInstance = { destroy: () => void };

const BUTTON =
  "grid size-9 place-items-center border border-foreground/20 bg-background/50 backdrop-blur transition-colors hover:border-primary hover:text-primary";

// Sin vídeo si la persona pide menos movimiento o ahorro de datos.
export const subscribeMotion = (cb: () => void) => {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
export const allowVideo = () => {
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches && !saveData;
};

/**
 * Tráiler oficial de fondo, encima de la imagen del banner (que hace de póster mientras carga o si falla).
 * Empieza en la escena de su sección y luego repite todo el tramo de juego.
 * Con `sound` muestra también el botón de sonido y el crédito.
 */
export function TrailerVideo({
  clip,
  sound = false,
  className,
  controlsClassName = "right-4 bottom-4",
}: {
  clip: SectionClip;
  sound?: boolean;
  className?: string;
  controlsClassName?: string;
}) {
  const t = useTranslations("Home.video");
  const enabled = useSyncExternalStore(subscribeMotion, allowVideo, () => false);
  const ref = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(true);
  const { hls: src, loopStart, loopEnd } = TRAILER;
  const offset = SECTION_CLIP[clip];

  useEffect(() => {
    const video = ref.current;
    if (!enabled || !video) return;
    let hls: HlsInstance | null = null;
    let cancelled = false;

    // hls.js primero (Chrome dice "maybe" a HLS nativo pero no reproduce bien estos tráileres);
    // HLS nativo solo donde no hay MediaSource (iPhone antiguos).
    import("hls.js/light").then(({ default: Hls }) => {
      if (cancelled) return;
      if (!Hls.isSupported()) {
        if (video.canPlayType("application/vnd.apple.mpegurl")) video.src = src;
        else setFailed(true);
        return;
      }
      // Arranca en 720p (por defecto empieza en 360p y se ve pixelado al principio) y no sube de
      // calidad solo por la densidad de pantalla del móvil (ahorra datos).
      const player = new Hls({
        capLevelToPlayerSize: true,
        maxBufferLength: 20,
        abrEwmaDefaultEstimate: 3_000_000,
        maxDevicePixelRatio: 1.5,
      });
      player.on(Hls.Events.ERROR, (_e, data) => {
        if (data.fatal) {
          player.destroy();
          setFailed(true);
        }
      });
      player.loadSource(src);
      player.attachMedia(video);
      hls = player;
    }, () => setFailed(true));

    // Fuera de pantalla no se reproduce (ahorra batería y datos).
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) video.pause();
      else if (!video.dataset.userPaused) video.play().catch(() => {});
    });
    io.observe(video);

    return () => {
      cancelled = true;
      io.disconnect();
      hls?.destroy();
    };
  }, [enabled, src]);

  if (!enabled || failed) return null;

  const togglePlay = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) {
      delete v.dataset.userPaused;
      v.play().catch(() => {});
    } else {
      v.dataset.userPaused = "1";
      v.pause();
    }
  };
  const toggleSound = () => {
    const v = ref.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  return (
    <>
      <video
        ref={ref}
        aria-hidden
        muted
        autoPlay
        playsInline
        preload="auto"
        onLoadedMetadata={(e) => {
          e.currentTarget.currentTime = offset;
        }}
        onTimeUpdate={(e) => {
          const v = e.currentTarget;
          if (v.currentTime >= Math.min(loopEnd, v.duration || loopEnd) - 0.15) v.currentTime = loopStart;
        }}
        onEnded={(e) => {
          e.currentTarget.currentTime = loopStart;
          e.currentTarget.play().catch(() => {});
        }}
        onPlaying={() => {
          setReady(true);
          setPaused(false);
        }}
        onPause={() => setPaused(true)}
        className={cn(
          "absolute inset-0 size-full object-cover transition-opacity duration-1000",
          className,
          ready ? "opacity-100" : "opacity-0",
        )}
      />
      {ready && (
        <div className={cn("absolute z-10 flex items-center gap-2", controlsClassName)}>
          {sound && (
            <>
              <a
                href={TRAILER.steamUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden font-mono text-[10px] tracking-wider text-foreground/60 uppercase hover:text-primary sm:block"
              >
                {t("credit")}
              </a>
              <button
                type="button"
                onClick={toggleSound}
                aria-label={muted ? t("unmute") : t("mute")}
                aria-pressed={!muted}
                className={BUTTON}
              >
                {muted ? <VolumeXIcon className="size-4" aria-hidden /> : <Volume2Icon className="size-4" aria-hidden />}
              </button>
            </>
          )}
          <button type="button" onClick={togglePlay} aria-label={paused ? t("play") : t("pause")} className={BUTTON}>
            {paused ? <PlayIcon className="size-4" aria-hidden /> : <PauseIcon className="size-4" aria-hidden />}
          </button>
        </div>
      )}
    </>
  );
}
