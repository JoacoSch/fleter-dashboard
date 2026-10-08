"use client";

import { useEffect, useRef, useState } from "react";

type Variant = "desktop" | "mobile" | "poster";

/**
 * Loop del hero (render de videos/hero-loop, HyperFrames). Sin texto: los chips son HTML.
 * - Con prefers-reduced-motion queda el póster, sin video.
 * - En móvil se usa la versión de 720p (~0,5 MB).
 * - Se pausa cuando el hero sale de pantalla.
 * El póster va en el `poster` del <video> y también antes de hidratar (sin salto).
 */
export default function HeroVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [variant, setVariant] = useState<Variant | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVariant("poster");
      return;
    }
    setVariant(window.matchMedia("(max-width: 720px)").matches ? "mobile" : "desktop");
  }, []);

  useEffect(() => {
    const v = ref.current;
    if (!v || variant === null || variant === "poster") return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) void v.play().catch(() => {});
      else v.pause();
    });
    io.observe(v);
    return () => io.disconnect();
  }, [variant]);

  if (variant === "poster") {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="lp-hero__video" src="/landing/hero-poster.jpg" alt="" />;
  }

  return (
    <video
      ref={ref}
      className="lp-hero__video"
      poster="/landing/hero-poster.jpg"
      muted
      loop
      playsInline
      autoPlay
      preload="metadata"
      aria-hidden="true"
      tabIndex={-1}
    >
      {variant === "mobile" && <source src="/landing/hero-loop-720.mp4" type="video/mp4" />}
      {variant === "desktop" && (
        <>
          <source src="/landing/hero-loop.webm" type="video/webm" />
          <source src="/landing/hero-loop.mp4" type="video/mp4" />
        </>
      )}
    </video>
  );
}
