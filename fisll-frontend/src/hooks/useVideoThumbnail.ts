import { useState } from 'react';

const cache_thumbnails: { [key: string]: string } = {

}
export const useVideoThumbnail = () => {
    const [thumbnail, setThumbnail] = useState<string | null>(null);

    const generateThumbnail = (videoUrl: string, time: number = 1, id?: string) => {
        if (id && cache_thumbnails?.[id]) {
            setThumbnail(cache_thumbnails?.[id])
            return
        }
        const video = document.createElement('video');
        video.src = videoUrl;
        video.crossOrigin = 'anonymous';
        video.muted = true; // required for autoplay in some browsers
        video.playsInline = true;

        video.addEventListener('loadeddata', () => {
            video.currentTime = time;
        });

        video.addEventListener('seeked', () => {
            const canvas = document.createElement('canvas');
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                const imageUrl = canvas.toDataURL('image/png');
                if (id) {
                    cache_thumbnails[`${id}`] = imageUrl;
                }
                setThumbnail(imageUrl);
            }
        });

        video.load(); // Required for some browsers
    };

    return { thumbnail, generateThumbnail };
};

interface VideoMetadata {
    duration: number | null;
    thumbnail: string | null;
    isFetching: boolean;
    error: string | null;
    generateMetadata: (file: File, thumbnailTime?: number) => void;
}

export const useVideoMetadata = (): VideoMetadata => {
    const [duration, setDuration] = useState<number | null>(null);
    const [thumbnail, setThumbnail] = useState<string | null>(null);
    const [isFetching, setIsFetching] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    const generateMetadata = (file: File, thumbnailTime: number = 1) => {
        setIsFetching(true);
        setError(null);
        setDuration(null);
        setThumbnail(null);

        if (!file || !file.type.startsWith('video/')) {
            setError('Invalid video file.');
            setIsFetching(false);
            return;
        }

        const video = document.createElement('video');
        const objectUrl = URL.createObjectURL(file);

        video.preload = 'metadata';
        video.muted = true;
        video.playsInline = true;
        video.crossOrigin = 'anonymous';
        video.src = objectUrl;

        video.onloadedmetadata = () => {
            setDuration(video.duration);

            // Clamp thumbnailTime if it exceeds duration
            const seekTime = Math.min(thumbnailTime, video.duration - 0.1);
            video.currentTime = seekTime;
        };

        video.onseeked = () => {
            const canvas = document.createElement('canvas');
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;

            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                const imageUrl = canvas.toDataURL('image/png');
                setThumbnail(imageUrl);
            }

            URL.revokeObjectURL(objectUrl);
            setIsFetching(false);
        };

        video.onerror = () => {
            setError('Failed to load video metadata.');
            URL.revokeObjectURL(objectUrl);
            setIsFetching(false);
        };

        video.load();
    };

    return {
        duration,
        thumbnail,
        isFetching,
        error,
        generateMetadata,
    };
};