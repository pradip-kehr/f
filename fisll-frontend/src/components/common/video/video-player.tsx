// biome-ignore lint/style/useImportType:
import React, { useState, useRef, useCallback } from 'react';
import screenfull from 'screenfull';
import ReactPlayer from 'react-player';
import Duration from './Duration';
import "./video-player.css"
type Props = {
    videoUrl?: string
    autoPlay?: boolean
    loopVideo?: boolean
}
const VideoPlayer = ({ videoUrl, autoPlay, loopVideo }: Props) => {
    const playerRef = useRef<HTMLVideoElement | null>(null);
    const initialState = {
        src: undefined,
        pip: false,
        playing: autoPlay,
        controls: false,
        light: true,
        volume: 1,
        muted: false,
        played: 0,
        loaded: 0,
        duration: 0,
        playbackRate: 1.0,
        loop: loopVideo,
        seeking: false,
        loadedSeconds: 0,
        playedSeconds: 0,
    };

    type PlayerState = Omit<typeof initialState, 'src'> & {
        src?: string;
    };

    const [state, setState] = useState<PlayerState>(initialState);

    const handlePlayPause = () => {
        setState(prevState => ({ ...prevState, playing: !prevState.playing }));
    };
    const handleVolumeChange = (event: React.SyntheticEvent<HTMLInputElement>) => {
        const inputTarget = event.target as HTMLInputElement;
        setState(prevState => ({ ...prevState, volume: Number.parseFloat(inputTarget.value) }));
    };

    const handleToggleMuted = () => {
        setState(prevState => ({ ...prevState, muted: !prevState.muted }));
    };

    const handleSetPlaybackRate = (value: number) => {
        setState(prevState => ({
            ...prevState,
            playbackRate: value
        }));
    };

    const handleTogglePIP = () => {
        setState(prevState => ({ ...prevState, pip: !prevState.pip }));
    };

    const handlePlay = () => {
        setState(prevState => ({ ...prevState, playing: true }));
    };

    const handlePause = () => {
        setState(prevState => ({ ...prevState, playing: false }));
    };

    const handleSeekMouseDown = () => {
        setState(prevState => ({ ...prevState, seeking: true }));
    };

    const handleSeekChange = (event: React.SyntheticEvent<HTMLInputElement>) => {
        const inputTarget = event.target as HTMLInputElement;
        setState(prevState => ({ ...prevState, played: Number.parseFloat(inputTarget.value) }));
    };

    const handleSeekMouseUp = (event: React.SyntheticEvent<HTMLInputElement>) => {
        const inputTarget = event.target as HTMLInputElement;
        setState(prevState => ({ ...prevState, seeking: false }));
        if (playerRef.current) {
            playerRef.current.currentTime = Number.parseFloat(inputTarget.value) * playerRef.current.duration;
        }
    };

    const handleProgress = () => {
        const player = playerRef.current;
        // We only want to update time slider if we are not currently seeking
        if (!player || state.seeking || !player.buffered?.length) return;
        setState(prevState => ({
            ...prevState,
            loadedSeconds: player.buffered?.end(player.buffered?.length - 1),
            loaded: player.buffered?.end(player.buffered?.length - 1) / player.duration,
        }));
    };

    const handleTimeUpdate = () => {
        const player = playerRef.current;
        // We only want to update time slider if we are not currently seeking
        if (!player || state.seeking) return;


        if (!player.duration) return;

        setState(prevState => ({
            ...prevState,
            playedSeconds: player.currentTime,
            played: player.currentTime / player.duration,
        }));
    };

    const handleEnded = () => {
        setState(prevState => ({ ...prevState, playing: prevState.loop }));
    };

    const handleDurationChange = () => {
        const player = playerRef.current;
        if (!player) return;

        setState(prevState => ({ ...prevState, duration: player.duration }));
    };

    const handleClickFullscreen = () => {
        const reactPlayer = document.querySelector('.react-player');
        if (reactPlayer) screenfull.request(reactPlayer);
    };


    const setPlayerRef = useCallback((player: HTMLVideoElement) => {
        if (!player) return;
        playerRef.current = player;
    }, []);
    const [showControls, setShowControls] = useState(true)
    const [controlsTimeout, setControlsTimeout] = useState<NodeJS.Timeout | null>(null)
    const {
        src,
        playing,
        volume,
        muted,
        loop,
        played,
        loaded,
        duration,
        playbackRate,
        pip,
    } = state;
    const handleSeek = (seconds: number) => {
        const player = playerRef.current;
        if (player) {
            if (playerRef.current) {
                playerRef.current.currentTime = player.currentTime + seconds;
            }
        }
    };
    const handleMouseMove = () => {
        setShowControls(true)
        if (controlsTimeout) clearTimeout(controlsTimeout)
        const timeout = setTimeout(() => setShowControls(false), 3000)
        setControlsTimeout(timeout)
    }
    return (
        <div className="app">
            <section className="section">
                <div className="player-wrapper" onMouseMove={handleMouseMove} onMouseLeave={() => setShowControls(false)}>
                    <div className="video-container">
                        <ReactPlayer
                            ref={setPlayerRef}
                            className="react-player"
                            width="100%"
                            height="100%"
                            src={src || videoUrl}
                            pip={pip}
                            playing={playing}
                            controls={false}
                            loop={loop}
                            playbackRate={playbackRate}
                            volume={volume}
                            muted={muted}
                            onPlay={handlePlay}
                            onPause={handlePause}
                            onEnded={handleEnded}
                            onTimeUpdate={handleTimeUpdate}
                            onProgress={handleProgress}
                            onDurationChange={handleDurationChange}
                            config={{
                                youtube: { playerVars: { showinfo: 0, controls: 0 } },
                                vimeo: { playerOptions: { controls: false } },
                            }}
                        />
                        {!state?.loaded && videoUrl && (
                            <div className="loading-overlay">
                                <div className="loading-spinner"></div>
                                <p>Loading video...</p>
                            </div>
                        )}
                        {state?.loaded && (
                            <div className={`play-overlay ${!playing ? "paused" : "playing"}`} onClick={handlePlayPause}>
                                <div className="play-button-large">
                                    {!playing ? (
                                        <svg viewBox="0 0 24 24" fill="currentColor" className="play-icon">
                                            <path d="M8 5v14l11-7z" />
                                        </svg>
                                    ) : (
                                        <svg viewBox="0 0 24 24" fill="currentColor" className="pause-icon">
                                            <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
                                        </svg>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Custom Controls */}
                        <div className={`controls-overlay ${showControls ? "visible" : ""}`}>
                            {/* Progress Bar */}
                            <div className="progress-container">
                                <div className="progress-bar">
                                    <div className="progress-loaded" style={{ width: `${loaded * 100}%` }}></div>
                                    <div className="progress-played" style={{ width: `${played * 100}%` }}></div>
                                    <input
                                        type="range"
                                        min={0}
                                        max={0.999999}
                                        step="any"
                                        value={played}
                                        onMouseDown={handleSeekMouseDown}
                                        onChange={handleSeekChange}
                                        onMouseUp={handleSeekMouseUp}
                                        className="progress-input"
                                    />
                                </div>
                            </div>

                            {/* Control Buttons */}
                            <div className="controls-bar">
                                <div className="controls-left">
                                    <button onClick={handlePlayPause} className="control-btn play-pause">
                                        {playing ? (
                                            <svg viewBox="0 0 24 24" fill="currentColor">
                                                <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
                                            </svg>
                                        ) : (
                                            <svg viewBox="0 0 24 24" fill="currentColor">
                                                <path d="M8 5v14l11-7z" />
                                            </svg>
                                        )}
                                    </button>

                                    <button onClick={() => handleSeek(-10)} className="control-btn">
                                        <svg viewBox="0 0 24 24" fill="currentColor">
                                            <path d="M11.99 5V1l-5 5 5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6h-2c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z" />
                                            <text x="12" y="15" fontSize="8" textAnchor="middle" fill="currentColor">
                                                10
                                            </text>
                                        </svg>
                                    </button>

                                    <button onClick={() => handleSeek(10)} className="control-btn">
                                        <svg viewBox="0 0 24 24" fill="currentColor">
                                            <path d="M12 5V1l5 5-5 5V7c-3.31 0-6 2.69-6 6s2.69 6 6 6 6-2.69 6-6h2c0 4.42-3.58 8-8 8s-8-3.58-8-8 3.58-8 8-8z" />
                                            <text x="12" y="15" fontSize="8" textAnchor="middle" fill="currentColor">
                                                10
                                            </text>
                                        </svg>
                                    </button>

                                    <div className="volume-control">
                                        <button onClick={handleToggleMuted} className="control-btn">
                                            {muted || volume === 0 ? (
                                                <svg viewBox="0 0 24 24" fill="currentColor">
                                                    <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z" />
                                                </svg>
                                            ) : (
                                                <svg viewBox="0 0 24 24" fill="currentColor">
                                                    <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
                                                </svg>
                                            )}
                                        </button>
                                        <div className="volume-slider">
                                            <input
                                                type="range"
                                                min={0}
                                                max={1}
                                                step={0.1}
                                                value={muted ? 0 : volume}
                                                onChange={handleVolumeChange}
                                            />
                                        </div>
                                    </div>

                                    <div className="time-display">
                                        <Duration seconds={duration * played} /> / <Duration seconds={duration} />
                                    </div>
                                </div>

                                <div className="controls-right">
                                    <div className="speed-control">
                                        <select
                                            value={playbackRate}
                                            onChange={(e) => handleSetPlaybackRate(Number.parseFloat(e.target.value))}
                                            className="speed-select"
                                        >
                                            <option value={0.5}>0.5x</option>
                                            <option value={0.75}>0.75x</option>
                                            <option value={1}>1x</option>
                                            <option value={1.25}>1.25x</option>
                                            <option value={1.5}>1.5x</option>
                                            <option value={2}>2x</option>
                                        </select>
                                    </div>

                                    {src && ReactPlayer.canEnablePIP?.(src) && (
                                        <button onClick={handleTogglePIP} className="control-btn">
                                            <svg viewBox="0 0 24 24" fill="currentColor">
                                                <path d="M19 7h-8v6h8V7zm2-4H3c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H3V5h18v14z" />
                                            </svg>
                                        </button>
                                    )}

                                    <button onClick={handleClickFullscreen} className="control-btn">
                                        <svg viewBox="0 0 24 24" fill="currentColor">
                                            <path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z" />
                                        </svg>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default VideoPlayer;
