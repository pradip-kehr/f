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
import { TenantDataType } from "@/services/tenant/types"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { deleteTenantHandler } from "@/services/tenant"
import { toast } from "react-toastify"

import Close from "@mui/icons-material/Close"
import Warning from "@mui/icons-material/Warning"

interface DeleteConfirmationModalProps {
    open: boolean
    onClose: () => void
    tenant: TenantDataType | null
}

const DeleteConfirmationModal = ({
    open,
    onClose,
    tenant,
}: DeleteConfirmationModalProps) => {
    const queryClient = useQueryClient();
    const { mutate: deleteTenant, isPending } = useMutation({
        mutationFn: () => deleteTenantHandler(tenant?.id || ""),
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ['tenants'] })
            toast.success(data?.message);
            onClose();
        },
        onError: (error) => {
            toast.error(error?.message || "Failed to save the data. please try again");
        },
    })
    if (!tenant) return null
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
                    Delete Tenant
                </Typography>
                <IconButton onClick={onClose} size="small" disabled={isPending}>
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
                            {tenant.name || "this user"}.
                        </Typography>
                    </Typography>
                </Box>
            </DialogContent>

            <DialogActions sx={{ px: 3, pb: 3, pt: 1, gap: 1 }}>
                <Button
                    onClick={onClose}
                    variant="outlined"
                    disabled={isPending}
                // sx={{
                //     flex: 1,
                //     borderColor: "#E5E7EB",
                //     color: "#6B7280",
                //     "&:hover": {
                //         borderColor: "#D1D5DB",
                //         bgcolor: "#F9FAFB",
                //     },
                //     py: 1.5,
                //     fontSize: "1rem",
                //     fontWeight: 500,
                // }}
                >
                    Cancel
                </Button>
                <Button
                    onClick={() => deleteTenant()}
                    variant="contained"
                    disabled={isPending}
                // sx={{
                //     flex: 1,
                //     bgcolor: "#DC2626",
                //     "&:hover": {
                //         bgcolor: "#B91C1C",
                //     },
                //     py: 1.5,
                //     fontSize: "1rem",
                //     fontWeight: 600,
                // }}
                >
                    {isPending ? "Deleting..." : "Yes, Delete"}
                </Button>
            </DialogActions>
        </Dialog>
    )
}

export default DeleteConfirmationModal
