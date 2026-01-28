import { useEffect } from "react";
import { getStatusColor, STATUS } from "@/util";
import { useUploadProcessor } from "@/hooks/use-upload-processor";
import { alpha, Box, Chip, LinearProgress, Typography, useTheme } from "@mui/material";
import { useUpdateChallenge } from "@/services/challenges";
import { ChallengeIntroVideoUploadState } from "@/services/challenges/type";

type Props = {
    challengeUploads: ChallengeIntroVideoUploadState
    setChallengeUploads: React.Dispatch<React.SetStateAction<ChallengeIntroVideoUploadState[]>>
}
const UploadProcessIntroVideo = ({ challengeUploads, setChallengeUploads }: Props) => {
    const theme = useTheme();
    const { mutate: updateChallengeHandler, } = useUpdateChallenge(() => {
        setChallengeUploads(prev => prev.filter((u) => u.id !== challengeUploads?.id));
    });
    const { status, startUpload, uploadProgress, setStatus: setUploadStatus,/* loading: fileUploading*/ } = useUploadProcessor({
        id: "video-upload",
        file: challengeUploads?.file,
        uploadUrl: challengeUploads?.videoUploadUrl || "",
        md5_hash: challengeUploads?.hash,
        onUploadSuccess: () => {
            if (!challengeUploads?.file_path) {
                setUploadStatus(STATUS.error.value);
                return;
            }
            updateChallengeHandler({ video_url: challengeUploads?.file_path, id: challengeUploads?.id });
            setUploadStatus(STATUS.processing.value);
        }
    });
    useEffect(() => {
        if (challengeUploads?.id) {
            setUploadStatus(STATUS.uploading.value);
            startUpload();
        }
    }, [JSON.stringify(challengeUploads)]);



    return (
        <>
            <Box sx={{ mb: 1 }}>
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
            <Box sx={{ flex: 1 }} />
        </>
    )
}
export default UploadProcessIntroVideo;
