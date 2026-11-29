"use client";

import {
  useRef,
  useState,
  useEffect,
  useCallback,
  forwardRef,
  useImperativeHandle,
} from "react";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  SkipBack,
  SkipForward,
  Subtitles,
  Settings,
} from "lucide-react";
import type { SubtitleTrack } from "@/types/database";
import { formatDuration } from "@/lib/format";
import { PLAYBACK_RATES } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface VideoPlayerProps {
  src: string;
  title?: string;
  subtitles?: SubtitleTrack[];
  onPlay?: (timestamp: number) => void;
  onPause?: (timestamp: number) => void;
  onSeeked?: (timestamp: number) => void;
  isWatchParty?: boolean;
  videoRef?: React.RefObject<HTMLVideoElement | null>;
}

export function VideoPlayer({
  src,
  title,
  subtitles = [],
  onPlay,
  onPause,
  onSeeked,
  isWatchParty = false,
  videoRef: externalRef,
}: VideoPlayerProps) {
  const internalRef = useRef<HTMLVideoElement>(null);
  const videoRef = (externalRef as React.RefObject<HTMLVideoElement>) || internalRef;
  const containerRef = useRef<HTMLDivElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [selectedSubtitle, setSelectedSubtitle] = useState<string | null>(null);
  const [buffered, setBuffered] = useState(0);
  const [showSubMenu, setShowSubMenu] = useState(false);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const hideControlsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progressRef = useRef<HTMLDivElement>(null);

  // Auto-hide controls
  const resetHideTimer = useCallback(() => {
    setShowControls(true);
    if (hideControlsTimer.current) clearTimeout(hideControlsTimer.current);
    hideControlsTimer.current = setTimeout(() => {
      if (isPlaying) setShowControls(false);
    }, 3000);
  }, [isPlaying]);

  useEffect(() => {
    return () => {
      if (hideControlsTimer.current) clearTimeout(hideControlsTimer.current);
    };
  }, []);

  // Subtitle track management
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const tracks = video.textTracks;
    for (let i = 0; i < tracks.length; i++) {
      tracks[i].mode = tracks[i].language === selectedSubtitle ? "showing" : "hidden";
    }
  }, [selectedSubtitle, videoRef]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const video = videoRef.current;
      if (!video) return;
      // Don't handle if focused on input
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA"
      )
        return;

      switch (e.key) {
        case " ":
        case "k":
          e.preventDefault();
          if (video.paused) video.play();
          else video.pause();
          break;
        case "ArrowLeft":
          e.preventDefault();
          video.currentTime = Math.max(0, video.currentTime - 10);
          onSeeked?.(video.currentTime);
          break;
        case "ArrowRight":
          e.preventDefault();
          video.currentTime = Math.min(video.duration, video.currentTime + 10);
          onSeeked?.(video.currentTime);
          break;
        case "ArrowUp":
          e.preventDefault();
          video.volume = Math.min(1, video.volume + 0.1);
          break;
        case "ArrowDown":
          e.preventDefault();
          video.volume = Math.max(0, video.volume - 0.1);
          break;
        case "f":
        case "F":
          e.preventDefault();
          toggleFullscreen();
          break;
        case "m":
        case "M":
          e.preventDefault();
          toggleMute();
          break;
      }
    };

    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [videoRef]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fullscreen change listener
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => document.removeEventListener("fullscreenchange", handleFsChange);
  }, []);

  const togglePlayPause = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play();
    } else {
      video.pause();
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setIsMuted(video.muted);
  };

  const toggleFullscreen = () => {
    const container = containerRef.current;
    if (!container) return;
    if (!document.fullscreenElement) {
      container.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  };

  const handleSkip = (seconds: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = Math.max(0, Math.min(video.duration, video.currentTime + seconds));
    onSeeked?.(video.currentTime);
  };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const bar = progressRef.current;
    const video = videoRef.current;
    if (!bar || !video) return;
    const rect = bar.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    video.currentTime = pct * video.duration;
    onSeeked?.(video.currentTime);
  };

  const handleProgressDrag = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const bar = progressRef.current;
    const video = videoRef.current;
    if (!bar || !video) return;
    const rect = bar.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    video.currentTime = pct * video.duration;
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video) return;
    const v = parseFloat(e.target.value);
    video.volume = v;
    video.muted = v === 0;
    setVolume(v);
    setIsMuted(v === 0);
  };

  const handlePlaybackRateChange = (rate: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = rate;
    setPlaybackRate(rate);
    setShowSpeedMenu(false);
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative bg-black rounded-xl overflow-hidden group select-none",
        isFullscreen && "rounded-none"
      )}
      onMouseMove={resetHideTimer}
      onMouseLeave={() => isPlaying && setShowControls(false)}
      onClick={() => { setShowSubMenu(false); setShowSpeedMenu(false); }}
    >
      {/* Video element */}
      <video
        ref={videoRef}
        src={src}
        className="w-full aspect-video"
        onClick={togglePlayPause}
        onPlay={() => {
          setIsPlaying(true);
          resetHideTimer();
          onPlay?.(videoRef.current?.currentTime ?? 0);
        }}
        onPause={() => {
          setIsPlaying(false);
          setShowControls(true);
          onPause?.(videoRef.current?.currentTime ?? 0);
        }}
        onTimeUpdate={() => {
          const video = videoRef.current;
          if (!video) return;
          setCurrentTime(video.currentTime);
          if (video.buffered.length > 0) {
            setBuffered(video.buffered.end(video.buffered.length - 1));
          }
        }}
        onLoadedMetadata={() => {
          const video = videoRef.current;
          if (!video) return;
          setDuration(video.duration);
        }}
        onVolumeChange={() => {
          const video = videoRef.current;
          if (!video) return;
          setVolume(video.volume);
          setIsMuted(video.muted);
        }}
        crossOrigin="anonymous"
        playsInline
        preload="metadata"
      >
        {subtitles.map((sub) =>
          sub.url ? (
            <track
              key={sub.lang}
              kind="subtitles"
              src={sub.url}
              srcLang={sub.lang}
              label={sub.label}
            />
          ) : null
        )}
      </video>

      {/* Controls overlay */}
      <div
        className={cn(
          "absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/90 via-black/20 to-transparent transition-opacity duration-300",
          showControls ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
      >
        {/* Title bar */}
        {title && (
          <div className="absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-black/80 to-transparent">
            <p className="text-white text-sm font-medium truncate">{title}</p>
            {isWatchParty && (
              <span className="text-xs text-cinema-accent-red font-medium">
                ● Watch Party
              </span>
            )}
          </div>
        )}

        {/* Bottom controls */}
        <div className="p-3 space-y-2" onClick={(e) => e.stopPropagation()}>
          {/* Progress bar */}
          <div
            ref={progressRef}
            className="relative h-1 hover:h-2 bg-white/20 rounded-full cursor-pointer transition-all group/progress"
            onClick={handleProgressClick}
            onMouseDown={() => setIsDragging(true)}
            onMouseMove={handleProgressDrag}
            onMouseUp={() => setIsDragging(false)}
            onMouseLeave={() => setIsDragging(false)}
          >
            {/* Buffered */}
            <div
              className="absolute inset-y-0 left-0 bg-white/30 rounded-full"
              style={{ width: `${duration > 0 ? (buffered / duration) * 100 : 0}%` }}
            />
            {/* Played */}
            <div
              className="absolute inset-y-0 left-0 bg-cinema-accent-red rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
            {/* Thumb */}
            <div
              className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full shadow-md opacity-0 group-hover/progress:opacity-100 transition-opacity"
              style={{ left: `calc(${progressPercent}% - 6px)` }}
            />
          </div>

          {/* Control buttons row */}
          <div className="flex items-center gap-2">
            {/* Play/Pause */}
            <button
              onClick={togglePlayPause}
              className="text-white hover:text-cinema-accent-gold transition-colors p-1"
            >
              {isPlaying ? (
                <Pause className="w-5 h-5" />
              ) : (
                <Play className="w-5 h-5" />
              )}
            </button>

            {/* Skip back */}
            <button
              onClick={() => handleSkip(-10)}
              className="text-white hover:text-cinema-accent-gold transition-colors p-1 flex items-center gap-0.5 text-xs font-medium"
              title="Skip back 10s"
            >
              <SkipBack className="w-4 h-4" />
              <span>10</span>
            </button>

            {/* Skip forward */}
            <button
              onClick={() => handleSkip(10)}
              className="text-white hover:text-cinema-accent-gold transition-colors p-1 flex items-center gap-0.5 text-xs font-medium"
              title="Skip forward 10s"
            >
              <span>10</span>
              <SkipForward className="w-4 h-4" />
            </button>

            {/* Volume */}
            <div className="flex items-center gap-1 group/vol">
              <button
                onClick={toggleMute}
                className="text-white hover:text-cinema-accent-gold transition-colors p-1"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                className="w-16 h-1 accent-cinema-accent-red cursor-pointer opacity-0 group-hover/vol:opacity-100 transition-opacity"
              />
            </div>

            {/* Time */}
            <span className="text-white/80 text-xs font-mono ml-1 flex-1">
              {formatDuration(currentTime)} / {formatDuration(duration)}
            </span>

            {/* Playback speed */}
            <div className="relative">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowSpeedMenu((v) => !v);
                  setShowSubMenu(false);
                }}
                className="text-white hover:text-cinema-accent-gold transition-colors p-1 text-xs font-medium"
                title="Playback speed"
              >
                <Settings className="w-4 h-4" />
              </button>
              {showSpeedMenu && (
                <div className="absolute bottom-8 right-0 bg-cinema-card border border-cinema-border rounded-xl shadow-xl overflow-hidden z-50 min-w-[90px]">
                  <p className="text-xs text-cinema-text-dim px-3 py-1.5 border-b border-cinema-border">
                    Speed
                  </p>
                  {PLAYBACK_RATES.map((rate) => (
                    <button
                      key={rate}
                      onClick={() => handlePlaybackRateChange(rate)}
                      className={cn(
                        "w-full text-left text-xs px-3 py-1.5 transition-colors",
                        playbackRate === rate
                          ? "text-cinema-accent-red bg-cinema-accent-red/10"
                          : "text-cinema-text-muted hover:bg-cinema-surface"
                      )}
                    >
                      {rate}×
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Subtitles */}
            {subtitles.length > 0 && (
              <div className="relative">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowSubMenu((v) => !v);
                    setShowSpeedMenu(false);
                  }}
                  className={cn(
                    "transition-colors p-1",
                    selectedSubtitle
                      ? "text-cinema-accent-gold"
                      : "text-white hover:text-cinema-accent-gold"
                  )}
                  title="Subtitles"
                >
                  <Subtitles className="w-4 h-4" />
                </button>
                {showSubMenu && (
                  <div className="absolute bottom-8 right-0 bg-cinema-card border border-cinema-border rounded-xl shadow-xl overflow-hidden z-50 min-w-[120px]">
                    <p className="text-xs text-cinema-text-dim px-3 py-1.5 border-b border-cinema-border">
                      Subtitles
                    </p>
                    <button
                      onClick={() => {
                        setSelectedSubtitle(null);
                        setShowSubMenu(false);
                      }}
                      className={cn(
                        "w-full text-left text-xs px-3 py-1.5 transition-colors",
                        selectedSubtitle === null
                          ? "text-cinema-accent-red bg-cinema-accent-red/10"
                          : "text-cinema-text-muted hover:bg-cinema-surface"
                      )}
                    >
                      Off
                    </button>
                    {subtitles.map((sub) => (
                      <button
                        key={sub.lang}
                        onClick={() => {
                          setSelectedSubtitle(sub.lang);
                          setShowSubMenu(false);
                        }}
                        className={cn(
                          "w-full text-left text-xs px-3 py-1.5 transition-colors",
                          selectedSubtitle === sub.lang
                            ? "text-cinema-accent-red bg-cinema-accent-red/10"
                            : "text-cinema-text-muted hover:bg-cinema-surface"
                        )}
                      >
                        {sub.label || sub.lang.toUpperCase()}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Fullscreen */}
            <button
              onClick={toggleFullscreen}
              className="text-white hover:text-cinema-accent-gold transition-colors p-1"
              title={isFullscreen ? "Exit fullscreen (F)" : "Fullscreen (F)"}
            >
              {isFullscreen ? (
                <Minimize className="w-4 h-4" />
              ) : (
                <Maximize className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Center play icon flash */}
      {!isPlaying && !showControls && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-16 h-16 rounded-full bg-black/50 flex items-center justify-center">
            <Play className="w-8 h-8 text-white ml-1" />
          </div>
        </div>
      )}
    </div>
  );
}
