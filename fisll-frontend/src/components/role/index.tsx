import type React from "react"
import { useState } from "react"
import {
    Box,
    Typography,
    TextField,
    Button,
    Card,
    CardContent,
    Grid,
    useTheme,
    alpha,
} from "@mui/material"
import RoleList from "./list"
import { RoleDataType, SaveRoleRequest } from "@/services/role/types"
import ModuleList from "./modules"
import { Controller, useForm } from "react-hook-form"
import { yupResolver } from "@hookform/resolvers/yup"
import * as yup from "yup"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createRole, getModules, updateRole } from "@/services/role"
import { toast } from "react-toastify"
import { REFETCH_INTERVAL_LONG } from "@/util"

import Security from "@mui/icons-material/Security"
interface FormData {
    display_name: string
    description: string
}

const validationSchema = yup.object({
    display_name: yup.string().required("Role name is required").trim(),
    description: yup.string().default(""),
})

export const RoleManagement: React.FC = () => {
    const theme = useTheme()
    const [selectedRole, setSelectedRole] = useState<RoleDataType | null>(null)
    const [isCreating, setIsCreating] = useState(false)
    const {
        control,
        handleSubmit,
        // reset,
        setValue,
        formState: { errors },
    } = useForm<FormData>({
        resolver: yupResolver(validationSchema),
        defaultValues: {
            display_name: "",
            description: "",
        },
    });
    const queryClient = useQueryClient()
    const { mutate: createRoleMutation, isPending } = useMutation({
        mutationKey: ["saveRole"],
        mutationFn: (data: SaveRoleRequest) => {
            if (data?.id) {
                return updateRole(data);
            } else {
                return createRole(data)
            }
        },
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ['getRoles'] })
            toast.success(data?.message);
            if (!selectedRole?.id)
                setSelectedRole(null)
        },
        onError: (error) => {
            console.error(error);
            toast.error(error?.message || "Failed to save the data. please try again");
        },
    })
    const { data: modules, isFetching: moduleLoading } = useQuery({
        queryKey: ["getModules"],
        queryFn: () => getModules(),
        staleTime: REFETCH_INTERVAL_LONG
    });

    const handleRoleSelect = (role: RoleDataType) => {
        setSelectedRole(role)
        setIsCreating(false)
        setValue("description", role?.description)
        setValue("display_name", role?.display_name)
    }

    const handleCreateNew = () => {
        setSelectedRole({
            id: "",
            display_name: "",
            description: "",
            Permissions: [],
            role_name: "",
        })
        setValue("description", "");
        setValue("display_name", "");
        setIsCreating(true);
    }

    const saveRole = (data: FormData) => {
        console.log("Data", selectedRole)
        createRoleMutation({
            id: selectedRole?.id,
            description: data?.description,
            display_name: data?.display_name,
            Permissions: selectedRole?.Permissions
        })
    }
    return (
        <Box sx={{}}>
            {/* Header */}
            <Box sx={{ mb: 4 }}>
                <Typography variant="h4" sx={{ fontWeight: 600, mb: 1 }}>
                    Role & Permission Management
                </Typography>
                <Typography variant="body1" color="text.secondary">
                    Create and manage user roles with module-based permissions
                </Typography>
            </Box>

            <Grid container spacing={3}>
                {/* Left Panel - Roles List */}
                <Grid size={{ xs: 12, md: 4 }}>
                    <RoleList handleCreateNew={handleCreateNew} handleRoleSelect={handleRoleSelect} selectedRole={selectedRole} />
                </Grid>

                {/* Right Panel - RoleDataType Configuration */}
                <Grid size={{ xs: 12, md: 8 }}>
                    {selectedRole ? (
                        <Card sx={{ borderRadius: 3 }}>
                            <CardContent sx={{ p: 3 }}>
                                <Box component={"form"} onSubmit={handleSubmit(saveRole)}>
                                    {/* RoleDataType Header */}
                                    <Box sx={{ mb: 4 }}>
                                        <Box sx={{ display: "flex", alignItems: "center", mb: 3 }}>
                                            <Box sx={{ flex: 1 }}>
                                                {/* <TextField
                                                fullWidth
                                                value={selectedRole?.display_name}
                                                onChange={(e) => setSelectedRole({ ...selectedRole, display_name: e.target.value })}
                                                placeholder="Role Name"
                                                variant="outlined"
                                                size="small"
                                                sx={{ mb: 1 }}
                                            /> */}
                                                {/* <TextField
                                                fullWidth
                                                value={selectedRole?.description}
                                                onChange={(e) => setSelectedRole({ ...selectedRole, description: e.target.value })}
                                                placeholder="Role Description"
                                                variant="outlined"
                                                size="medium"
                                            /> */}
                                                <Controller
                                                    name="display_name"
                                                    control={control}
                                                    render={({ field }) => (
                                                        <TextField
                                                            {...field}
                                                            label="Name"
                                                            fullWidth
                                                            size="small"
                                                            error={!!errors.display_name}
                                                            helperText={errors?.display_name?.message}
                                                            sx={{ mb: 2 }}
                                                        />
                                                    )}
                                                />
                                                <Controller
                                                    name="description"
                                                    control={control}
                                                    render={({ field }) => (
                                                        <TextField
                                                            {...field}
                                                            label="Description"
                                                            fullWidth
                                                        />
                                                    )}
                                                />

                                            </Box>
                                        </Box>
                                    </Box>
                                    <ModuleList isSaving={isPending} isCreating={isCreating} isFetching={moduleLoading} modules={modules} selectedRole={selectedRole} setSelectedRole={setSelectedRole} />
                                    {/* Action Buttons */}
                                    <Box sx={{ display: "flex", gap: 2, mt: 4, justifyContent: "flex-end" }}>
                                        <Button variant="outlined" onClick={() => setSelectedRole(null)}>
                                            Cancel
                                        </Button>
                                        <Button loading={isPending} type="submit" variant="contained">
                                            {isCreating ?
                                                (isPending ? "Creating Role" : "Create Role") :
                                                (isPending ? "Updating Role" : "Update Changes")
                                            }
                                        </Button>
                                    </Box>
                                </Box>
                            </CardContent>
                        </Card>
                    ) : (
                        <Card
                            sx={{
                                borderRadius: 3,
                                height: 400,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                backgroundColor: alpha(theme.palette.primary.main, 0.02),
                                border: `2px dashed ${alpha(theme.palette.primary.main, 0.2)}`,
                            }}
                        >
                            <Box sx={{ textAlign: "center" }}>
                                <Security sx={{ fontSize: 64, color: theme.palette.primary.main, mb: 2 }} />
                                <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
                                    Select a Role to Configure
                                </Typography>
                                <Typography variant="body2" color="text.secondary">
                                    Choose a role from the left panel or create a new one to manage permissions
                                </Typography>
                            </Box>
                        </Card>
                    )}
                </Grid>
            </Grid>
        </Box>
    )
}
