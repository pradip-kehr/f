import { Dialog, DialogContent, DialogTitle, IconButton, Typography, } from "@mui/material";
import Close from "@mui/icons-material/Close";

type Props = {
    open: boolean
    onClose: () => void
    details?: { name?: string, source?: string }
}
const AudioPlayer = ({ open, onClose, details }: Props) => {
    return (
        <Dialog
            open={open}
            onClose={() => onClose()}
            maxWidth="md"
            fullWidth
        >
            <DialogTitle component={"div"} sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <Typography variant="h6" fontWeight={600}>
                    {details?.name}
                </Typography>
                <IconButton onClick={() => onClose()}>
                    <Close />
                </IconButton>
            </DialogTitle>
            <DialogContent sx={{ p: 4, position: "relative" }}>
                <audio controls autoPlay loop style={{ width: "100%",borderRadius: 12,backgroundColor: "rgb(18, 21, 226)" }}>
                    <source src={details?.source} />
                    Your browser does not support the audio element.
                </audio>
            </DialogContent>
        </Dialog>
    )
}

export default AudioPlayer;
