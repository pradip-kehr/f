import type React from "react"
import { useState } from "react"
import {
    Dialog,
    DialogTitle,
    DialogContent,
    Box,
    Typography,
    IconButton,
    useTheme,
    Fade,
    Stepper,
    stepConnectorClasses,
    styled,
    StepConnector,
    Step,
    StepLabel,
} from "@mui/material"
import ChallangeDetail from "./challange-detail"
import { ChallengeType } from "@/services/challenges/type"
import UploadChallengeIntroVideo from "./upload-challenge-intro-video"
import { ChallengeIntroVideoUploadState } from "@/services/challenges/type"

import Close from "@mui/icons-material/Close"
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents"
import VideoLibraryIcon from "@mui/icons-material/VideoLibrary"
import CheckIcon from "@mui/icons-material/Check"

interface CreateChallengeDialogProps {
    open: boolean
    onClose: () => void
    onSubmit: (challengeData: any) => void
    // setReelUploads: React.Dispatch<React.SetStateAction<UploadState[]>>
    // reelUploads: UploadState[]
    challengeUploads: ChallengeIntroVideoUploadState[]
    setChallengeUploads: React.Dispatch<React.SetStateAction<ChallengeIntroVideoUploadState[]>>
}

const steps = ["Challenge Details", "Challenge Intro Video"];
export const CreateChallengeDialog: React.FC<CreateChallengeDialogProps> = ({ open, onClose,challengeUploads, setChallengeUploads }) => {
    const [activeStep, setActiveStep] = useState(0)
    const [createdChallenge, setCreatedChallenge] = useState<ChallengeType>();
    const handleClose = () => {
        setActiveStep(0);
        setCreatedChallenge(undefined);
        onClose()
    }
    const handleNext = () => {
        setActiveStep(activeStep + 1);
    }
    // const handleBack = () => {
    //     setActiveStep(activeStep - 1);
    // }
    return (
        <Dialog
            open={open}
            onClose={() => { }}
            maxWidth="md"
            fullWidth
            slotProps={{
                paper: {
                    sx: {
                        borderRadius: 4,
                        // minHeight: "70vh",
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
                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                        <Box
                            sx={{
                                p: 1,
                                borderRadius: 2,
                                backgroundColor: "rgba(255, 255, 255, 0.2)",
                            }}
                        >
                            <EmojiEventsIcon />
                        </Box>
                        <Typography variant="h5" fontWeight={700}>
                            Create New Challenge
                        </Typography>
                    </Box>
                    <IconButton onClick={handleClose} sx={{}}>
                        <Close />
                    </IconButton>
                </Box>
            </DialogTitle>

            <DialogContent sx={{ p: 4, pb: 0 }}>
                <Box sx={{ mt: 3 }}>
                    <Box sx={{ mb: 4 }}>
                        <Stepper activeStep={activeStep} connector={<CustomStepConnector />} sx={{ mb: 4 }}>
                            {steps.map((step,) => {
                                return (
                                    <Step key={step}>
                                        <StepLabel StepIconComponent={CustomStepIcon}>
                                            <Typography variant="subtitle1" fontWeight={600}>
                                                {step}
                                            </Typography>
                                        </StepLabel>
                                    </Step>
                                )

                            })}
                        </Stepper>
                    </Box>
                    <Fade in timeout={500}>
                        <Box>
                            {activeStep === 0 && <ChallangeDetail setChallangeData={setCreatedChallenge} challengeData={createdChallenge} onClose={handleClose} nextStep={handleNext} />}
                            {activeStep === 1 && <UploadChallengeIntroVideo onClose={handleClose} challenge={createdChallenge} challengeUploads={challengeUploads} setChallengeUploads={setChallengeUploads} />}
                            {/* {activeStep === 1 && <ChallangeReelDetail setReelUploads={setReelUploads} onClose={handleClose} challengeData={createdChallenge} handleBack={handleBack} />} */}
                        </Box>
                    </Fade>
                </Box>
            </DialogContent>

            {/* <DialogActions sx={{ p: 3, justifyContent: "end", position: "relative", bottom: 0, bakcgroundColor: "background.default" }}> */}
            {/* </DialogActions> */}
        </Dialog>
    )
}
export const CustomStepConnector = styled(StepConnector)(({ theme }) => ({
    [`&.${stepConnectorClasses.alternativeLabel}`]: {
        top: 22,
    },
    [`&.${stepConnectorClasses.active}`]: {
        [`& .${stepConnectorClasses.line}`]: {
            background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
        },
    },
    [`&.${stepConnectorClasses.completed}`]: {
        [`& .${stepConnectorClasses.line}`]: {
            background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
        },
    },
    [`& .${stepConnectorClasses.line}`]: {
        height: 3,
        border: 0,
        backgroundColor: theme.palette.divider,
        borderRadius: 1,
    },
}))
export const CustomStepIcon = (props: any) => {
    const { active, completed, className, icon } = props
    const theme = useTheme()
    const icons: { [index: string]: React.ReactElement } = {
        1: <EmojiEventsIcon />,
        2: <VideoLibraryIcon />,
    }

    return (
        <Box
            className={className}
            sx={{
                backgroundColor: completed || active ? "transparent" : theme.palette.grey[300],
                background: completed || active ? "linear-gradient(135deg, #667eea 0%, #764ba2 100%)" : theme.palette.grey[300],
                zIndex: 1,
                color: "#fff",
                width: 50,
                height: 50,
                display: "flex",
                borderRadius: "50%",
                justifyContent: "center",
                alignItems: "center",
                boxShadow: completed || active ? "0 4px 10px 0 rgba(102, 126, 234, 0.25)" : "none",
                transition: "all 0.3s ease",
            }}
        >
            {completed ? <CheckIcon /> : icons[String(icon)]}
        </Box>
    )
}
