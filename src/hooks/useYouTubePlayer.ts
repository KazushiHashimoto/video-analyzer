import { useRef, useCallback, useEffect, useState } from 'react';

// YouTube IFrame API の型定義
declare global {
    interface Window {
        YT: {
            Player: new (
                elementId: string,
                options: {
                    videoId?: string;
                    width?: string | number;
                    height?: string | number;
                    playerVars?: Record<string, unknown>;
                    events?: {
                        onReady?: (event: { target: YTPlayer }) => void;
                        onStateChange?: (event: { data: number }) => void;
                    };
                },
            ) => YTPlayer;
            PlayerState: {
                PLAYING: number;
                PAUSED: number;
                ENDED: number;
            };
        };
        onYouTubeIframeAPIReady: () => void;
    }
}

interface YTPlayer {
    getCurrentTime: () => number;
    seekTo: (seconds: number, allowSeekAhead: boolean) => void;
    playVideo: () => void;
    pauseVideo: () => void;
    loadVideoById: (videoId: string) => void;
    destroy: () => void;
    getPlayerState: () => number;
}

function extractVideoId(url: string): string | null {
    const patterns = [
        /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
        /^([a-zA-Z0-9_-]{11})$/,
    ];
    for (const p of patterns) {
        const match = url.match(p);
        if (match) return match[1];
    }
    return null;
}

let apiLoaded = false;
let apiLoading = false;
const apiCallbacks: (() => void)[] = [];

function loadYouTubeAPI(): Promise<void> {
    if (apiLoaded) return Promise.resolve();
    return new Promise<void>((resolve) => {
        apiCallbacks.push(resolve);
        if (apiLoading) return;
        apiLoading = true;
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        document.head.appendChild(tag);
        window.onYouTubeIframeAPIReady = () => {
            apiLoaded = true;
            apiLoading = false;
            apiCallbacks.forEach(cb => cb());
            apiCallbacks.length = 0;
        };
    });
}

export function useYouTubePlayer(containerId: string) {
    const playerRef = useRef<YTPlayer | null>(null);
    const [isReady, setIsReady] = useState(false);
    const [isPlaying, setIsPlaying] = useState(false);

    useEffect(() => {
        let destroyed = false;
        loadYouTubeAPI().then(() => {
            if (destroyed) return;
            const player = new window.YT.Player(containerId, {
                width: '100%',
                height: '100%',
                playerVars: {
                    autoplay: 0,
                    controls: 1,
                    modestbranding: 1,
                    rel: 0,
                },
                events: {
                    onReady: () => {
                        if (!destroyed) {
                            playerRef.current = player;
                            setIsReady(true);
                        }
                    },
                    onStateChange: (event) => {
                        if (!destroyed) {
                            setIsPlaying(event.data === window.YT.PlayerState.PLAYING);
                        }
                    },
                },
            });
        });
        return () => {
            destroyed = true;
            if (playerRef.current) {
                playerRef.current.destroy();
                playerRef.current = null;
            }
        };
    }, [containerId]);

    const loadVideo = useCallback((url: string) => {
        const videoId = extractVideoId(url);
        if (videoId && playerRef.current) {
            playerRef.current.loadVideoById(videoId);
        }
    }, []);

    const getCurrentTimeMs = useCallback((): number => {
        if (!playerRef.current) return 0;
        return Math.round(playerRef.current.getCurrentTime() * 1000);
    }, []);

    const seekTo = useCallback((ms: number) => {
        if (playerRef.current) {
            playerRef.current.seekTo(ms / 1000, true);
        }
    }, []);

    const play = useCallback(() => {
        playerRef.current?.playVideo();
    }, []);

    const pause = useCallback(() => {
        playerRef.current?.pauseVideo();
    }, []);

    return {
        isReady,
        isPlaying,
        loadVideo,
        getCurrentTimeMs,
        seekTo,
        play,
        pause,
    };
}
