import { Dialog, DialogTitle, DialogContent, Box, Typography, IconButton, Fade } from "@mui/material"

import ChallangeReelDetail from "../add-edit/reel-detail"

import { UploadState } from "@/services/reel/type"
import { ChallengeType } from "@/services/challenges/type"

import Close from "@mui/icons-material/Close"

interface CreateChallengeDialogProps {
    open: boolean
    onClose: () => void
    setReelUploads: React.Dispatch<React.SetStateAction<UploadState[]>>
    reelUploads: UploadState[]
    challengeData?: ChallengeType
}

export const AddChallengeReel = ({ open, onClose, setReelUploads, challengeData }: CreateChallengeDialogProps) => {
    const handleClose = () => {
        onClose()
    }

    return (
        <Dialog
            open={open}
            onClose={() => {}}
            maxWidth="md"
            fullWidth
            slotProps={{
                paper: {
                    sx: {
                        borderRadius: 4,
                    },
                },
            }}
        >
            <DialogTitle
                component={"div"}
                sx={{
                    position: "relative",
                    pb: 2,
                    borderBottom: "1px solid",
                    borderColor: "divider",
                }}
            >
                <Box
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                    }}
                >
                    <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                        <Typography variant="h5" fontWeight={700}>
                            Add Challenge Reel
                        </Typography>
                    </Box>
                    <IconButton onClick={handleClose} sx={{}}>
                        <Close />
                    </IconButton>
                </Box>
            </DialogTitle>

            <DialogContent sx={{ p: 4, pb: 0 }}>
                <Box sx={{ mt: 3 }}>
                    <Fade in timeout={500}>
                        <Box>
                            <ChallangeReelDetail
                                cancelButtonName="Cancel"
                                setReelUploads={setReelUploads}
                                onClose={handleClose}
                                challengeData={challengeData}
                                handleBack={handleClose}
                            />
                        </Box>
                    </Fade>
                </Box>
            </DialogContent>
        </Dialog>
    )
}
