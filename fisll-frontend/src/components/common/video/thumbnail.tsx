
import { useRef } from 'react';
import ReactPlayer from 'react-player';
import { CardMedia } from '@mui/material'

type Props = {
    videoUrl: string;
    name: string;
    id: string;
}

const Thumbnail = ({ videoUrl }: Props) => {
    const playerRef = useRef<HTMLVideoElement | null>(null);

    const handleProgress = () => {
        const player = playerRef.current;
        if (!player || !player.buffered?.length || !playerRef.current) return;
        playerRef.current.currentTime = 2
    };
    
    return (
        <>
            <CardMedia
                component="div"
                sx={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                }}
            >
                <ReactPlayer
                    ref={playerRef}
                    src={videoUrl}
                    width="100%"
                    height="100%"
                    muted={true}
                    loop={true}
                    onProgress={handleProgress}
                />
            </CardMedia>
        </>
    )
}

export default Thumbnail
