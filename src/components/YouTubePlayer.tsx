import { useState, useCallback } from 'react';
import './YouTubePlayer.css';

interface YouTubePlayerProps {
    onLoadVideo: (url: string) => void;
    isReady: boolean;
}

export function YouTubePlayer({ onLoadVideo, isReady }: YouTubePlayerProps) {
    const [url, setUrl] = useState('');

    const handleLoad = useCallback(() => {
        if (url.trim()) {
            onLoadVideo(url.trim());
        }
    }, [url, onLoadVideo]);

    const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            handleLoad();
        }
    }, [handleLoad]);

    return (
        <div className="youtube-player">
            <div className="youtube-url-bar">
                <input
                    type="text"
                    className="youtube-url-input"
                    placeholder="YouTube URL を入力..."
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    onKeyDown={handleKeyDown}
                />
                <button
                    className="youtube-load-btn"
                    onClick={handleLoad}
                    disabled={!isReady || !url.trim()}
                >
                    読込
                </button>
            </div>
            <div className="youtube-container">
                <div id="youtube-player-container" />
            </div>
        </div>
    );
}
