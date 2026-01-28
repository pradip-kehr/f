import { Dispatch, SetStateAction, useEffect } from "react";
import { alpha, Box, Chip, LinearProgress, Typography, useTheme } from "@mui/material";

import { useUploadProcessor } from "@/hooks/use-upload-processor";

import { REEL_VISIBILITY, UploadState } from "@/services/reel/type";
import { getStatusColor, STATUS } from "@/util";
import { useSaveReelData } from "@/services/reel";

type Props = {
    reelUploadData?: UploadState;
    setReelUploads: Dispatch<SetStateAction<UploadState[]>>
}
const UploadChallengeReelLoader = ({ reelUploadData, setReelUploads }: Props) => {
    const theme = useTheme();
    const { mutateAsync: saveReelData, submittedAt } = useSaveReelData(() => {
    });
    const { status, startUpload, uploadProgress, setStatus: setUploadStatus } = useUploadProcessor({
        id: "video-upload",
        file: reelUploadData?.file,
        md5_hash: reelUploadData?.hash || "",
        uploadUrl: reelUploadData?.videoUploadUrl || "",
        onUploadSuccess: () => {
            if (!submittedAt) {
                saveReelData({
                    videoUrl: reelUploadData?.videoUrl || "",
                    category: reelUploadData?.category || "",
                    description: reelUploadData?.description || "",
                    name: reelUploadData?.name || "",
                    tags: reelUploadData?.tags || "",
                    duration: reelUploadData?.duration || 0,
                    challenge_id: reelUploadData?.id || "",
                    is_challenge: true,
                    visibility: reelUploadData?.visibility || REEL_VISIBILITY.public.value,
                }).then((res) => {
                    if (res) {
                        setUploadStatus(STATUS.processing.value);
                        setReelUploads(prev => prev.filter((u) => u.videoUrl !== reelUploadData?.videoUrl));
                    }
                }).catch((error) => {
                    console.error("Error", error)
                });
            }
            // queryClient.invalidateQueries({ queryKey: ["useGetReelByChallengeId", { page: 1, pageSize: 10, search: "", reel_type: "all", challenge_id: reelUploadData?.id }] })
        }
    });
    useEffect(() => {
        if (reelUploadData?.id) {
            startUpload();
        }
    }, [JSON.stringify(reelUploadData)]);
    return (

        <Box sx={{ mb: 2 }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.5 }}>
                <Chip label={status} size="small" sx={{ fontWeight: 600, color: getStatusColor(status).color, backgroundColor: getStatusColor(status).backgroundColor }} />
                <Typography variant="caption" color="text.secondary">
                    {uploadProgress}%
                </Typography>
            </Box>
            <LinearProgress
                variant="determinate"
                value={uploadProgress}
                sx={{
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: alpha(theme.palette.primary.main, 0.1),
                    "& .MuiLinearProgress-bar": {
                        borderRadius: 3,
                        background: "linear-gradient(90deg, #667eea 0%, #764ba2 100%)",
                    },
                }}
            />
        </Box>
    )
}
export default UploadChallengeReelLoader;
