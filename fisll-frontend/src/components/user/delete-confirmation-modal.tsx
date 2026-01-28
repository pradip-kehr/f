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
import { UserDataType } from "@/services/user/types"
import { useDeleteUser } from "@/services/user"

import Close from "@mui/icons-material/Close"
import Warning from "@mui/icons-material/Warning"


interface DeleteConfirmationModalProps {
    open: boolean
    onClose: () => void
    user?: UserDataType | null
}

const DeleteConfirmationModal = ({
    open,
    onClose,
    user,
}: DeleteConfirmationModalProps) => {
    const { mutate: deleteUser, isPending: loading } = useDeleteUser(() => {
        onClose();
    });
    if (!user) return null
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
                    Delete User
                </Typography>
                <IconButton onClick={onClose} size="small" disabled={loading}>
                    <Close />
                </IconButton>
            </DialogTitle>

            <DialogContent sx={{ pt: 2, pb: 1 }}>
                {/* Warning Icon */}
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


                {/* Warning Message */}
                <Box sx={{ textAlign: "center", mb: 2 }}>
                    <Typography variant="h6" sx={{ fontWeight: 600, mb: 1, color: "#1F2937" }}>
                        Are you sure?
                    </Typography>
                    <Typography variant="body2" sx={{ color: "#6B7280", lineHeight: 1.6 }}>
                        You are about to delete &nbsp;
                        <Typography component="span" sx={{ fontWeight: 600, color: "#1F2937" }}>
                            {user.first_name || "this user"}.
                        </Typography>
                    </Typography>
                </Box>
            </DialogContent>

            <DialogActions sx={{ px: 3, pb: 3, pt: 1, gap: 1 }}>
                <Button
                    onClick={onClose}
                    variant="outlined"
                    disabled={loading}
                >
                    Cancel
                </Button>
                <Button
                    onClick={() => {
                        console.log(user)
                        if (user?.id)
                            deleteUser(user?.id)
                    }}
                    variant="contained"
                    disabled={loading}
                >
                    {loading ? "Deleting..." : "Yes, Delete"}
                </Button>
            </DialogActions>
        </Dialog>
    )
}

export default DeleteConfirmationModal
