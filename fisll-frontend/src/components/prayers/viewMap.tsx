import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Typography,    
    IconButton,
} from "@mui/material"
import { PrayerDataType } from "@/services/prayers/type"
import GoogleMapWithMarker from "./GoogleMap";

import Close from "@mui/icons-material/Close"

interface MapViewModalProps {
    open: boolean
    onClose: () => void
    prayer?: PrayerDataType | null
}

const MapViewModal = ({
    open,
    onClose,
    prayer,
}: MapViewModalProps) => {
    
    if (!prayer) return null
    return (
        <Dialog

            open={open}
            onClose={onClose}
            maxWidth="lg"
            fullWidth
            PaperProps={{
                sx: {
                    borderRadius: "12px",
                    p: 1,
                },
            }}
        >
            <DialogTitle component={"div"} sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", px: 3}}>
                <Typography variant="h6" sx={{ fontWeight: 600, display: "flex", alignItems: "center", gap: 1 }}>
                    Map View
                </Typography>
                <IconButton onClick={onClose} size="small">
                    <Close />
                </IconButton>
            </DialogTitle>

            <DialogContent sx={{ pt: 2, pb: 1 }}>
                <GoogleMapWithMarker
                    lat={prayer.latitude ? parseFloat(prayer.latitude) : 0 }
                    lng={prayer.longitude ? parseFloat(prayer.longitude) : 0}
                    zoom={14}
                 />
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 3, pt: 1, gap: 1 }}>
                <Button
                    onClick={onClose}
                    variant="outlined"                    
                >
                    Cancel
                </Button>                
            </DialogActions>
        </Dialog>
    )
}

export default MapViewModal
