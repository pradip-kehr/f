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
    FormControl,
    InputLabel,
    Select,
    MenuItem,
} from "@mui/material"
import { useForm, Controller } from "react-hook-form"
import { yupResolver } from "@hookform/resolvers/yup"
import * as yup from "yup"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "react-toastify"
import { phoneRegex, systemRole } from "@/util"
import { createTenantStaffHandler, updateTenantStaffHandler } from "@/services/tenant-staff"
import { SaveTenantStaffType, TenantStaffDataType } from "@/services/tenant-staff/types"
import { RoleDataType } from "@/services/role/types"

import Close from "@mui/icons-material/Close"

// Validation schema
const validationSchema = yup.object({
    first_name: yup.string().required("First name is required").trim(),
    last_name: yup.string().required("Last name is required").trim(),
    group: yup.string().required("User role is required").trim(),
    email: yup.string().required("Email is required").email("Email is invalid"),
    phone: yup.string()
        .required("Phone number is required")
        .trim()
        .matches(phoneRegex, "Phone number is invalid"),
    // status: yup.string().required("Status is required"),
})

type FormData = {
    first_name: string
    last_name: string
    group: string
    email: string
    phone: string
    // status: string
}

interface EditTenantStaffModalProps {
    open: boolean
    onClose: () => void
    tenantStaff: TenantStaffDataType | null;
    roles?: RoleDataType[]
}

const EditTenantStaffModal = ({ open, onClose, tenantStaff, roles }: EditTenantStaffModalProps) => {
    const {
        control,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<FormData>({
        resolver: yupResolver(validationSchema),
        defaultValues: {
            first_name: "",
            last_name: "",
            group: "",
            email: "",
            phone: "",
            // status: "active",
        },
    });
    const queryClient = useQueryClient();
    const { isPending: isSubmitting, mutate: saveTenant } = useMutation({
        mutationFn: async (newTodo: Partial<SaveTenantStaffType>) => {
            if (newTodo?.id)
                return await updateTenantStaffHandler(newTodo)
            else
                return await createTenantStaffHandler(newTodo)
        },
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ['getTenantStaff'] })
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
            first_name: tenantStaff?.first_name || "",
            last_name: tenantStaff?.last_name || "",
            group: tenantStaff?.group || "",
            email: tenantStaff?.email || "",
            phone: tenantStaff?.phone || "",
            // status: tenantStaff?.status || "active",
        })
    }, [tenantStaff, reset])
    const onSubmit = async (data: FormData) => {
        const updatedTenant: Partial<SaveTenantStaffType> = {
            id: tenantStaff?.id || "",
            first_name: data?.first_name || "",
            last_name: data?.last_name || "",
            group: data.group,
            email: data.email,
            phone: data.phone,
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
                    {tenantStaff?.id ? 'Edit' : "Add"} Tenant Staff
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
                        name="first_name"
                        control={control}
                        render={({ field }) => (
                            <TextField
                                {...field}
                                label="First Name"
                                fullWidth
                                error={!!errors.first_name}
                                helperText={errors.first_name?.message}
                            />
                        )}
                    />
                    <Controller
                        name="last_name"
                        control={control}
                        render={({ field }) => (
                            <TextField
                                {...field}
                                label="Last Name"
                                fullWidth
                                error={!!errors.last_name}
                                helperText={errors.last_name?.message}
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
                                disabled={!!tenantStaff?.id}
                                label="Email"
                                type="email"
                                fullWidth
                                error={!!errors.email}
                                helperText={errors.email?.message}
                            />
                        )}
                    />
                    <Controller
                        name="group"
                        control={control}
                        render={({ field }) => (
                            <FormControl fullWidth>
                                <InputLabel>Select role</InputLabel>
                                <Select  {...field} label="Select role" disabled={!!tenantStaff?.id} error={!!errors?.group}>
                                    {roles?.filter(value => !systemRole?.includes(value?.role_name))?.map((role) => {
                                        return (
                                            <MenuItem value={role?.id}>{role?.display_name}</MenuItem>
                                        )
                                    })}
                                </Select>
                                <Typography variant="body2" color="error" sx={{ ml: 2 }}>{errors?.group?.message}</Typography>
                            </FormControl>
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

export default EditTenantStaffModal
