import VideoPicker from "@/components/common/video/video-picker"
import { useVideoDetail } from "@/hooks/useVideoDetail";
import { useGenerateChallengeIntroUploadUrl } from "@/services/challenges";
import { ChallengeType } from "@/services/challenges/type";
import { Box, Button, CircularProgress, Typography } from "@mui/material";
import { useState } from "react";
import { ChallengeIntroVideoUploadState } from "@/services/challenges/type";


type Props = {
    onClose: () => void
    challenge?: ChallengeType
    challengeUploads: ChallengeIntroVideoUploadState[]
    setChallengeUploads: React.Dispatch<React.SetStateAction<ChallengeIntroVideoUploadState[]>>
}

const UploadChallengeIntroVideo = ({ onClose, challenge, setChallengeUploads }: Props) => {
    const [uploadFile, setUploadFile] = useState<{ file?: File, hash?: string }>();
    const [error, setError] = useState<string>("");
    const { duration, isFetching } = useVideoDetail(uploadFile?.file);
    const { data: s3VideoUploadUrl, mutateAsync: generateVideoUploadUrl, isPending: generateSignUrlLoader } = useGenerateChallengeIntroUploadUrl();
    const handleUploadVideo = () => {
        if (!uploadFile?.file) {
            setError("Please select a video to upload");
            return;
        } else if ((duration || 0) > 600) {
            setError("Video duration should be less than 10 minutes (600 seconds).");
            return;
        }
        setChallengeUploads(prev => [...prev, {
            id: challenge?.id || "",
            file: uploadFile?.file!,
            status: "uploading",
            videoUploadUrl: s3VideoUploadUrl?.signedUrl || "",
            file_path: s3VideoUploadUrl?.file_path || "",
            hash: uploadFile?.hash || "",
        }]);
        onClose();
    }
    return (
        <>
            <Box sx={{ mb: 3 }}>
                <Typography variant="body1" color="" sx={{ ml: 2 }}>Select challenge intro video</Typography>
                <VideoPicker accept_file_types="video/*" generateVideoUploadUrl={generateVideoUploadUrl} setUploadFile={setUploadFile} uploadFile={uploadFile} generateSignUrlLoader={generateSignUrlLoader} />
                <Typography variant="body2" color="error" sx={{ ml: 2 }}>{error}</Typography>
            </Box>
            <Box sx={{ p: 3, position: "sticky", bottom: 0, backgroundColor: "white", display: "flex", gap: 2, justifyContent: "end" }}>
                <Button
                    onClick={onClose}
                    variant="outlined"
                    disabled={isFetching}
                    sx={{
                        textTransform: "none",
                        fontWeight: 600,
                        px: 3,
                        borderRadius: 2,
                    }}
                >
                    Skip
                </Button>
                <Button
                    type='submit'
                    disabled={isFetching}
                    variant="contained"
                    sx={{
                        textTransform: "none",
                        fontWeight: 600,
                        px: 4,
                        borderRadius: 2,
                    }}
                    onClick={() => {
                        handleUploadVideo();
                    }}
                >
                    {isFetching && <CircularProgress size={20} color='inherit' sx={{ mr: 1 }} />}
                    {"Upload"}
                </Button>
            </Box>
        </>
    )
}

export default UploadChallengeIntroVideo
