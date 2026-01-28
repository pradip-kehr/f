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
import { NfcTag } from "./types"

import Close from "@mui/icons-material/Close"
import Warning from "@mui/icons-material/Warning"

interface DeleteNfcTagModalProps {
    open: boolean
    onClose: () => void
    onConfirm: () => void
    isPending: boolean
    tags: (NfcTag | null)[]
}

const DeleteNfcTagModal = ({
    open,
    onClose,
    onConfirm,
    isPending,
    tags,
}: DeleteNfcTagModalProps) => {
    const isBulk = tags.length > 1
    const singleTag = tags.length === 1 ? tags[0] : null

    if (tags.length === 0) return null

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
                <Typography variant="h6" sx={{ fontWeight: 600, color: "#DC2626" }}>
                    {isBulk ? "Delete Selected Smart Links" : "Delete Smart Link"}
                </Typography>
                <IconButton onClick={onClose} size="small">
                    <Close />
                </IconButton>
            </DialogTitle>

            <DialogContent sx={{ pt: 2, pb: 1 }}>
                <Box sx={{ display: "flex", justifyContent: "center", mb: 3 }}>
                    <Box
                        sx={{
                            width: 64,
                            height: 64,
                            borderRadius: "50%",
                            backgroundColor: "#FEE2E2",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                        }}
                    >
                        <Warning sx={{ color: "#DC2626", fontSize: "2rem" }} />
                    </Box>
                </Box>

                <Box sx={{ textAlign: "center", mb: 2 }}>
                    <Typography variant="h6" sx={{ fontWeight: 600, mb: 1, color: "#1F2937" }}>
                        Are you sure?
                    </Typography>
                    <Typography variant="body2" sx={{ color: "#6B7280", lineHeight: 1.6 }}>
                        {isBulk ? (
                            <>
                                You are about to delete{" "}
                                <Typography component="span" sx={{ fontWeight: 600, color: "#1F2937" }}>
                                    {tags.length} selected Smart Links.
                                </Typography>
                            </>
                        ) : (
                            <>
                                You are about to delete the Smart Link with token &nbsp;
                                <Typography component="span" sx={{ fontWeight: 600, color: "#1F2937" }}>
                                    {singleTag?.token}.
                                </Typography>
                            </>
                        )}
                        <br />
                        This action cannot be undone.
                    </Typography>
                </Box>
            </DialogContent>

            <DialogActions sx={{ px: 3, pb: 3, pt: 1, gap: 1 }}>
                <Button onClick={onClose} variant="outlined" disabled={isPending} fullWidth>
                    Cancel
                </Button>
                <Button onClick={onConfirm} variant="contained" color="error" disabled={isPending} fullWidth>
                    {isPending ? "Deleting..." : "Yes, Delete"}
                </Button>
            </DialogActions>
        </Dialog>
    )
}

export default DeleteNfcTagModal