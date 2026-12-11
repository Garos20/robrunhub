"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { allowVideo, subscribeMotion } from "@/components/common/trailer-video";
import { cn } from "@/lib/utils";

/**
 * Vídeo corto de portada en bucle «ida y vuelta» (ping-pong): avanza hasta el final y vuelve
 * hacia atrás, así no se nota el corte. Cámara fija y movimiento suave: es solo ambiente.
 * Con «reducir movimiento» o ahorro de datos no se carga y queda el póster.
 */
export function HeroLoop({ src, className }: { src: string; className?: string }) {
  const enabled = useSyncExternalStore(subscribeMotion, allowVideo, () => false);
  const ref = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!enabled || !video) return;
    let raf = 0;
    let last = 0;
    let visible = true;

    // Hacia atrás: los navegadores no reproducen con velocidad negativa, así que se retrocede a mano
    const back = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      video.currentTime = Math.max(0, video.currentTime - dt);
      if (video.currentTime <= 0.04) {
        if (visible) video.play().catch(() => {});
        return;
      }
      raf = requestAnimationFrame(back);
    };
    const onEnded = () => {
      last = performance.now();
      raf = requestAnimationFrame(back);
    };
    video.addEventListener("ended", onEnded);

    // Fuera de pantalla no se reproduce (ahorra batería y datos)
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) {
        cancelAnimationFrame(raf);
        video.pause();
      } else if (video.paused) video.play().catch(() => {});
    });
    io.observe(video);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      video.removeEventListener("ended", onEnded);
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    <video
      ref={ref}
      aria-hidden
      src={src}
      muted
      autoPlay
      playsInline
      preload="auto"
      onPlaying={() => setReady(true)}
      className={cn(
        "absolute inset-0 size-full object-cover transition-opacity duration-1000",
        ready ? "opacity-100" : "opacity-0",
        className,
      )}
    />
  );
}
