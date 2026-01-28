import { Dialog, DialogContent, DialogTitle, IconButton, Typography, Zoom } from '@mui/material'
import { Dispatch, SetStateAction } from 'react'
import VideoPlayer from '../common/video/video-player'
import Close from '@mui/icons-material/Close'
type Props = {
    isVideoPlayerOpen: boolean
    setIsVideoPlayerOpen: Dispatch<SetStateAction<boolean>>
    videoDetails?: {name?: string, video_sign_url?: string}
}

const VideoDialog = ({ isVideoPlayerOpen, setIsVideoPlayerOpen, videoDetails }: Props) => {
    return (
        <>
            <Dialog
                open={isVideoPlayerOpen}
                onClose={() => setIsVideoPlayerOpen(false)}
                maxWidth="md"
                fullWidth
                TransitionComponent={Zoom}
            >
                <DialogTitle component={"div"} sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <Typography variant="h6" fontWeight={600}>
                        {videoDetails?.name}
                    </Typography>
                    <IconButton onClick={() => setIsVideoPlayerOpen(false)} >
                        <Close />
                    </IconButton>
                </DialogTitle>
                <DialogContent sx={{ p: 0, position: "relative" }}>
                    <VideoPlayer videoUrl={videoDetails?.video_sign_url} autoPlay={true} />
                    {/* <Box sx={{ position: "relative", aspectRatio: "9/16", maxHeight: "70vh" }}>
                        <video
                            ref={videoRef}
                            src={selectedReel?.videoUrl}
                            poster={selectedReel?.thumbnailUrl}
                            style={{
                                width: "100%",
                                height: "100%",
                                objectFit: "cover",
                            }}
                            muted={isMuted}
                            loop
                        />


                        <Box
                            sx={{
                                position: "absolute",
                                bottom: 0,
                                left: 0,
                                right: 0,
                                background: "linear-gradient(transparent, rgba(0, 0, 0, 0.7))",
                                p: 2,
                                display: "flex",
                                alignItems: "center",
                                gap: 2,
                            }}
                        >
                            <IconButton onClick={toggleVideoPlay} sx={{ color: "white" }}>
                                {isPlaying ? <Pause /> : <PlayArrow />}
                            </IconButton>
                            <IconButton onClick={toggleMute} sx={{ color: "white" }}>
                                {isMuted ? <VolumeOff /> : <VolumeUp />}
                            </IconButton>
                            <Box sx={{ flex: 1 }} />
                            <Typography variant="caption" sx={{ color: "white" }}>
                                {formatDuration(selectedReel?.duration || 0)}
                            </Typography>
                        </Box>
                    </Box> */}
                </DialogContent>
            </Dialog>
        </>
    )
}

export default VideoDialog
