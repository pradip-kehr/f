import { useEffect } from "react"
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    Button,
    IconButton,
    Typography,
    Box,
} from "@mui/material"
import { useForm, Controller } from "react-hook-form"
import { yupResolver } from "@hookform/resolvers/yup"
import * as yup from "yup"
import { TenantDataType } from "@/services/tenant/types"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { createTenantHandler, updateTenantHandler } from "@/services/tenant"
import { toast } from "react-toastify"
import { phoneRegex } from "@/util"

import Close from "@mui/icons-material/Close"

// Validation schema
const validationSchema = yup.object({
    name: yup.string().required("Name is required").trim(),
    address: yup.string().required("Tenant name is required").trim(),
    email: yup.string().required("Email is required").email("Email is invalid"),
    phone: yup.string()
        .required("Phone number is required")
        .trim()
        .matches(phoneRegex, "Phone number is invalid"),
    // status: yup.string().required("Status is required"),
})

type FormData = {
    name: string
    address: string
    email: string
    phone: string
    // status: string
}

interface EditTenantModalProps {
    open: boolean
    onClose: () => void
    tenant: TenantDataType | null
    // onSave: (updatedTenant: TenantDataType) => Promise<void>;
}

const EditTenantModal = ({ open, onClose, tenant }: EditTenantModalProps) => {
    const {
        control,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<FormData>({
        resolver: yupResolver(validationSchema),
        defaultValues: {
            name: "",
            address: "",
            email: "",
            phone: "",
            // status: "active",
        },
    });
    const queryClient = useQueryClient();
    const { isPending: isSubmitting, mutate: saveTenant } = useMutation({
        mutationFn: async (newTodo: TenantDataType) => {
            if (newTodo?.id)
                return await updateTenantHandler(newTodo)
            else
                return await createTenantHandler(newTodo)
        },
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ['tenants'] })
            toast.success(data?.message);
            onClose();
            reset({});
        },
        onError: (error) => {
            toast.error(error?.message || "Failed to save the data. please try again");
        },
    })
    // Reset form when tenant changes
    useEffect(() => {
        reset({
            name: tenant?.name || "",
            address: tenant?.address || "",
            email: tenant?.email || "",
            phone: tenant?.phone || "",
            // status: tenant?.status || "active",
        })
    }, [tenant, reset])
    const onSubmit = async (data: FormData) => {
        const updatedTenant: TenantDataType = {
            id: tenant?.id || "",
            name: data.name,
            address: data.address,
            email: data.email,
            phone: data.phone,
            username: tenant?.username
            // status: data.status,
        }
        saveTenant(updatedTenant)
    }

    const handleClose = () => {
        reset()
        onClose()
    }

    return (
        <Dialog
            open={open}
            onClose={handleClose}
            maxWidth="sm"
            fullWidth
            PaperProps={{
                sx: {
                    borderRadius: "12px",
                    p: 1,
                },
            }}
        >
            <DialogTitle component={"div"} sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", pb: 1 }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    {tenant?.id ? 'Edit' : "Add"} Tenant
                </Typography>
                <IconButton onClick={handleClose} size="small">
                    <Close />
                </IconButton>
            </DialogTitle>

            <DialogContent sx={{ pt: 2 }}>
                <Box
                    component="form"
                    onSubmit={handleSubmit(onSubmit)}
                    sx={{ display: "flex", flexDirection: "column", gap: 2.5, mt: 3 }}

                >
                    <Controller
                        name="name"
                        control={control}
                        render={({ field }) => (
                            <TextField
                                {...field}
                                label="Name"
                                fullWidth
                                error={!!errors.name}
                                helperText={errors.name?.message}
                            />
                        )}
                    />
                    {/* Email */}
                    <Controller
                        name="email"
                        control={control}
                        render={({ field }) => (
                            <TextField
                                {...field}
                                label="Email"
                                type="email"
                                fullWidth
                                disabled={!!tenant?.id}
                                error={!!errors.email}
                                helperText={errors.email?.message}
                            />
                        )}
                    />
                    <Controller
                        name="address"
                        control={control}
                        render={({ field }) => (
                            <TextField
                                {...field}
                                label="Address"
                                fullWidth
                                error={!!errors.address}
                                helperText={errors.address?.message}
                            />
                        )}
                    />



                    {/* Phone */}
                    <Controller
                        name="phone"
                        control={control}
                        render={({ field }) => (
                            <TextField
                                {...field}
                                label="Phone"
                                fullWidth
                                error={!!errors.phone}
                                helperText={errors.phone?.message}
                            />
                        )}
                    />


                    {/* Status */}
                    {/* <FormControl fullWidth error={!!errors.status}>
                        <InputLabel id="status-label">Status</InputLabel>
                        <Controller
                            name="status"
                            control={control}
                            render={({ field }) => (
                                <Select {...field} labelId="status-label" label="Status">
                                    <MenuItem value="active">Active</MenuItem>
                                    <MenuItem value="deactivate">Deactivate</MenuItem>
                                    <MenuItem value="suspend">Suspend</MenuItem>
                                </Select>
                            )}
                        />
                        {errors.status && (
                            <Typography variant="caption" sx={{ color: "#d32f2f", mt: 0.5, ml: 1.75 }}>
                                {errors.status.message}
                            </Typography>
                        )}
                    </FormControl> */}
                </Box>
            </DialogContent>

            <DialogActions sx={{ px: 3, pb: 3, pt: 1 }}>
                <Button
                    onClick={handleClose}
                    variant="outlined"
                    disabled={isSubmitting}
                    sx={{
                        borderColor: "#E5E7EB",
                        color: "#6B7280",
                        "&:hover": {
                            borderColor: "#D1D5DB",
                            bgcolor: "#F9FAFB",
                        },
                    }}
                >
                    Cancel
                </Button>
                <Button
                    onClick={handleSubmit(onSubmit)}
                    variant="contained"
                    disabled={isSubmitting}
                    sx={{
                        bgcolor: "#8B5CF6",
                        "&:hover": {
                            bgcolor: "#7C3AED",
                        },
                    }}
                >
                    {isSubmitting ? "Saving..." : "Save"}
                </Button>
            </DialogActions>
        </Dialog>
    )
}

export default EditTenantModal
