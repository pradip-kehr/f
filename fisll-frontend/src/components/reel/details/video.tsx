import { ReelDataType } from "@/services/reel/type"
import { useState } from "react"
import VideoDialog from "../video-dialog"
import Thumbnail from "@/components/common/video/thumbnail"
import { Box, Chip, IconButton } from "@mui/material"
import { formatDuration } from "@/util"

import PlayArrow from "@mui/icons-material/PlayArrow"

type Props = {
    selectedReel: ReelDataType
}

const Video = ({ selectedReel }: Props) => {
    // const theme = useTheme()
    const [isVideoPlayerOpen, setIsVideoPlayerOpen] = useState(false)
    const handleViewReel = () => {
        setIsVideoPlayerOpen(true)

    }
    return (
        <>
            <Box sx={{ position: "relative", aspectRatio: "14/14", overflow: "hidden", textAlign: "center" }}>
                <Thumbnail id={selectedReel?.id} name={selectedReel?.name} videoUrl={selectedReel?.video_sign_url} />
                <Box
                    sx={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        background: "rgba(0, 0, 0, 0.3)",
                        opacity: 0,
                        transition: "opacity 0.3s ease",
                        cursor: "pointer",
                        "&:hover": { opacity: 1 },
                    }}
                    onClick={() => handleViewReel()}
                >
                    <IconButton
                        sx={{
                            backgroundColor: "rgba(255, 255, 255, 0.9)",
                            color: "primary.main",
                            "&:hover": { backgroundColor: "white" },
                            width: 40,
                            height: 40,
                        }}

                    >
                        <PlayArrow sx={{ fontSize: 24 }} />
                    </IconButton>
                </Box>
                {selectedReel?.duration && <Chip
                    label={formatDuration(selectedReel?.duration || 0)}
                    size="small"
                    sx={{
                        position: "absolute",
                        bottom: 6,
                        right: 6,
                        backgroundColor: "rgba(0, 0, 0, 0.7)",
                        color: "white",
                        fontSize: "0.65rem",
                        height: 18,
                    }}
                />}
            </Box>
            <VideoDialog isVideoPlayerOpen={isVideoPlayerOpen} videoDetails={{ name: selectedReel?.name, video_sign_url: selectedReel?.video_sign_url }} setIsVideoPlayerOpen={setIsVideoPlayerOpen} />
        </>
    )
}

export default Video
