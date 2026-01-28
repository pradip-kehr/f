import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Typography,
    Box,
    IconButton,
} from "@mui/material"
import { useParams } from "react-router"
import Close from "@mui/icons-material/Close"
import { useSendNotificationForCourseMeeting } from "@/services/course"

interface NotificationConfirmationModalProps {
    open: boolean
    onClose: () => void
    section_id: string
}

const SendNotificationConfirm = ({
    open,
    onClose,
    section_id,
}: NotificationConfirmationModalProps) => {
    const { id } = useParams<{ id: string }>();
    const { mutate: sendNotification, isPending } = useSendNotificationForCourseMeeting({onSuccess: () => onClose()});

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth="xs"
            fullWidth
            PaperProps={{
                sx: {
                    borderRadius: "12px",
                    p: 1,
                },
            }}
        >
            <DialogTitle component={"div"} sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", pb: 1 }}>
                <Typography variant="h6" sx={{ fontWeight: 600, }}>
                    Send Notification
                </Typography>
                <IconButton onClick={onClose} size="small" disabled={false}>
                    <Close />
                </IconButton>
            </DialogTitle>

            <DialogContent sx={{ pt: 2, pb: 1 }}>

                {/* Warning Message */}
                <Box sx={{ textAlign: "center", mb: 2 }}>
                    <Typography variant="h6" sx={{ fontWeight: 600, mb: 1, color: "#1F2937" }}>
                        Are you sure?
                    </Typography>
                    <Typography variant="body2" sx={{ color: "#6B7280", lineHeight: 1.6 }}>
                        Are you sure you want to send this notification to all users subscribed to this game?
                    </Typography>
                </Box>
            </DialogContent>

            <DialogActions sx={{ px: 3, pb: 3, pt: 1, gap: 1 }}>
                <Button
                    onClick={onClose}
                    variant="outlined"
                    disabled={false}

                >
                    Cancel
                </Button>
                <Button
                    onClick={() =>{
                        console.log(id, section_id)
                        if (!id || !section_id) return;
                        sendNotification({
                            id,
                            section_id,
                        })
                    }}
                    variant="contained"
                    disabled={isPending}
                >

                    {isPending ? "Sending..." : "Yes, Send"}
                </Button>
            </DialogActions>
        </Dialog>
    )
}

export default SendNotificationConfirm
