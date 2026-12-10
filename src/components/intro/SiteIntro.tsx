"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { releaseBgm } from "@/lib/audio";

const FADE_MS = 1600;
const INTRO_SEEN_KEY = "site-intro-seen";
let introMounted = false;

function hasSeenIntro() {
  try {
    return sessionStorage.getItem(INTRO_SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

function markIntroSeen() {
  try {
    sessionStorage.setItem(INTRO_SEEN_KEY, "1");
  } catch {}
  document.documentElement.classList.add("intro-seen");
}

function isMobileIntroSkipped() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(max-width: 767px)").matches ||
    window.matchMedia("(hover: none) and (pointer: coarse)").matches
  );
}

type Phase = "black" | "video" | "out" | "site" | "done";

export function SiteIntro({ children }: { children: ReactNode }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const startedOut = useRef(false);
  const finished = useRef(false);
  const finishRef = useRef<() => void>(() => {});
  const [phase, setPhase] = useState<Phase>(() => {
    if (typeof window !== "undefined" && (hasSeenIntro() || isMobileIntroSkipped()))
      return "done";
    return "black";
  });

  useLayoutEffect(() => {
    introMounted = true;

    if (hasSeenIntro()) {
      document.documentElement.classList.add("intro-seen");
      releaseBgm();
      setPhase("done");
      return () => {
        introMounted = false;
      };
    }

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || isMobileIntroSkipped()) {
      markIntroSeen();
      releaseBgm();
      setPhase("done");
      return () => {
        introMounted = false;
      };
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const video = videoRef.current;
    if (!video) {
      document.body.style.overflow = previousOverflow;
      releaseBgm();
      setPhase("done");
      return () => {
        introMounted = false;
      };
    }

    let beginTimer = 0;
    let finishTimer = 0;
    let unmountTimer = 0;
    let onReady: (() => void) | null = null;

    const release = () => {
      document.body.style.overflow = previousOverflow;
    };

    const finish = () => {
      if (finished.current) return;
      finished.current = true;
      markIntroSeen();
      releaseBgm();
      setPhase("site");
      release();
      unmountTimer = window.setTimeout(() => setPhase("done"), FADE_MS + 80);
    };

    finishRef.current = finish;

    const begin = () => {
      markIntroSeen();
      setPhase("video");
      video.muted = true;
      if (video.preload === "none") {
        video.preload = "auto";
        video.load();
      }
      void video.play().catch(() => finish());
    };

    const onTime = () => {
      if (!Number.isFinite(video.duration) || video.duration <= 0) return;
      const remaining = video.duration - video.currentTime;
      if (remaining <= FADE_MS / 1000 && !startedOut.current) {
        startedOut.current = true;
        releaseBgm();
        setPhase("out");
      }
    };

    const onEnded = () => {
      finishTimer = window.setTimeout(finish, 420);
    };

    video.addEventListener("timeupdate", onTime);
    video.addEventListener("ended", onEnded);
    video.addEventListener("error", finish);

    if (video.readyState >= 2) {
      beginTimer = window.setTimeout(begin, 220);
    } else {
      onReady = () => {
        if (onReady) video.removeEventListener("canplay", onReady);
        beginTimer = window.setTimeout(begin, 220);
      };
      video.addEventListener("canplay", onReady);
    }

    const failSafe = window.setTimeout(() => {
      if (video.readyState < 2) finish();
    }, 12000);

    const onPageShow = (event: PageTransitionEvent) => {
      if (!event.persisted || !hasSeenIntro()) return;
      video.pause();
      finish();
      setPhase("done");
    };
    window.addEventListener("pageshow", onPageShow);

    return () => {
      introMounted = false;
      release();
      window.clearTimeout(beginTimer);
      window.clearTimeout(finishTimer);
      window.clearTimeout(unmountTimer);
      window.clearTimeout(failSafe);
      video.removeEventListener("timeupdate", onTime);
      video.removeEventListener("ended", onEnded);
      video.removeEventListener("error", finish);
      if (onReady) video.removeEventListener("canplay", onReady);
      window.removeEventListener("pageshow", onPageShow);
      queueMicrotask(() => {
        if (!introMounted) releaseBgm();
      });
    };
  }, []);

  const siteVisible = phase === "site" || phase === "done";
  const showCover = phase !== "done";

  return (
    <>
      <div
        data-intro-site
        className="transition-opacity ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          opacity: siteVisible ? 1 : 0,
          transitionDuration: `${FADE_MS}ms`,
          pointerEvents: siteVisible ? "auto" : "none",
        }}
        aria-hidden={!siteVisible}
        {...(siteVisible ? {} : { inert: "" })}
      >
        {children}
      </div>
      {showCover && (
        <div
          data-intro-cover
          className="fixed inset-0 z-[90] bg-black transition-opacity ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            opacity: phase === "site" ? 0 : 1,
            transitionDuration: `${FADE_MS}ms`,
          }}
        >
          <video
            ref={videoRef}
            className="h-full w-full object-cover transition-opacity ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              opacity: phase === "video" ? 1 : 0,
              transitionDuration: `${FADE_MS}ms`,
            }}
            src="/videos/background.mp4"
            playsInline
            muted
            preload="none"
          />
          {phase === "video" && (
            <button
              type="button"
              onClick={() => {
                const video = videoRef.current;
                if (video) video.pause();
                if (!startedOut.current) {
                  startedOut.current = true;
                  releaseBgm();
                  setPhase("out");
                }
                window.setTimeout(() => finishRef.current(), FADE_MS);
              }}
              className="absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-[max(1.25rem,env(safe-area-inset-right))] text-[0.65rem] uppercase tracking-[0.28em] text-white/55 transition-colors hover:text-white"
            >
              Skip
            </button>
          )}
        </div>
      )}
    </>
  );
}
