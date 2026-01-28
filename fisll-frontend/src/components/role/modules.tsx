import { ModuleDataType, PermissionsDataType, RoleDataType } from '@/services/role/types'
import { getAllPermission, getStatusColor, SIDEBAR_DETAILS, STATUS } from '@/util';
import { alpha, Avatar, Box, Button, Card, CardContent, Chip, CircularProgress, Grid, Paper, TextField, Typography, useTheme } from '@mui/material'
import { Dispatch, SetStateAction, useState } from 'react'

import Assignment from '@mui/icons-material/Assignment';

type Props = {
    selectedRole: RoleDataType | null;
    setSelectedRole: Dispatch<SetStateAction<RoleDataType | null>>
    modules: ModuleDataType[] | undefined
    isFetching: boolean
    isSaving: boolean
    isCreating: boolean
}

const ModuleList = ({ isCreating, selectedRole, setSelectedRole, modules, isFetching, isSaving }: Props) => {
    const theme = useTheme()
    const [searchTerm, setSearchTerm] = useState("")

    // const handleSelectAll = () => {
    //     if (!selectedRole) return
    //     const allModulePermission = modules?.map((m) => {
    //         return {
    //             ...getAllPermission(true),
    //             module_id: m.id,
    //             role_id: selectedRole?.id || ""
    //         }
    //     })
    //     setSelectedRole({
    //         ...selectedRole,
    //         Permissions: allModulePermission || [],
    //     })
    // }
    //
    // const handleSelectNone = () => {
    //     if (!selectedRole) return
    //     setSelectedRole({
    //         ...selectedRole,
    //         Permissions: [],
    //     })
    // }
    const handleModuleToggle = (module: ModuleDataType) => {
        const moduleId = module.id;
        if (!selectedRole) return
        const isSelected = !!selectedRole?.Permissions?.find(m => m.module_id === moduleId)
        let newPermissions: PermissionsDataType[] | undefined | any = [];
        const isParentAvailable = selectedRole?.Permissions?.find(m => m.module_id === module.parent);
        if (isSelected) {
            const getAllChild = modules?.filter(m => !!module?.parent && module?.parent === m?.parent && m?.id !== moduleId)?.map(m => m.id);
            const isOtherChildAvailable = selectedRole?.Permissions?.find(m => getAllChild?.includes(`${m.module_id}`) && m.can_view);
            if (!isParentAvailable && module?.parent) {
                newPermissions = [
                    ...(newPermissions || []),
                    {
                        ...getAllPermission(true),
                        module_id: module.parent || "",
                        role_id: selectedRole?.id || "",
                        // name: module?.slug || "",
                    }
                ]
            }
            newPermissions = [...selectedRole?.Permissions || [], ...newPermissions].map((m) => {
                if (m?.module_id === moduleId) {
                    return {
                        ...m,
                        ...getAllPermission(!m?.can_view),
                        module_id: moduleId,
                        role_id: selectedRole?.id || ""
                    }
                }
                return m
            }).map(m => {
                if (m?.module_id === module.parent) {
                    return {
                        ...m,
                        ...getAllPermission(isOtherChildAvailable ? true : !m?.can_view),
                        module_id: module.parent || "",
                        role_id: selectedRole?.id || "",
                        // name: module?.slug || "",
                    }
                }
                return m
            });
        } else {
            newPermissions = [
                ...(selectedRole?.Permissions || []),
                {
                    ...getAllPermission(true),
                    module_id: moduleId,
                    role_id: selectedRole?.id || "",
                    // name: module?.slug || "",
                },
                ...((module?.parent && !isParentAvailable) ? [{
                    ...getAllPermission(true),
                    module_id: module.parent || "",
                    role_id: selectedRole?.id || "",
                    // name: module?.slug || "",
                }] : [])
            ]
        }
        // console.log(newPermissions);
        // return;
        setSelectedRole({
            ...selectedRole,
            Permissions: newPermissions,
        })
    }

    const filteredModules = modules?.filter((module) => module?.label?.toLowerCase()?.includes(searchTerm?.toLowerCase()) && module?.path);
    return (
        <>
            {/* Search and Bulk Actions */}
            <Box sx={{ display: "flex", gap: 2, mb: 3, alignItems: "center", flexWrap: "wrap" }}>
                <TextField
                    placeholder="Search modules..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    size="small"
                    sx={{ flex: 1, minWidth: 200 }}
                />
            </Box>
            <Box>
                <Box sx={{ display: "flex", gap: 2, mb: 3, alignItems: "center", justifyContent: "space-between" }}>
                    <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
                        Module Permissions ({filteredModules?.length || 0})
                    </Typography>
                    <Box sx={{ display: "flex", gap: 2, justifyContent: "flex-end" }}>
                        <Button variant="outlined" onClick={() => setSelectedRole(null)}>
                            Cancel
                        </Button>
                        <Button loading={isSaving} type="submit" variant="contained">
                            {isCreating ?
                                (isSaving ? "Creating Role" : "Create Role") :
                                (isSaving ? "Updating Role" : "Update Changes")
                            }
                        </Button>
                    </Box>
                </Box>

                <Grid container spacing={2}>
                    {!isFetching && filteredModules?.map((module) => {
                        const isSelected = !!selectedRole?.Permissions?.find(m => m.module_id === module.id && m.can_view)
                        const slug = module?.slug as keyof typeof SIDEBAR_DETAILS;
                        const Icon = SIDEBAR_DETAILS[slug]?.icon || null;
                        return (
                            <Grid size={{ xs: 4 }} key={module.id}>
                                <Card
                                    onClick={() => {
                                        if (isSaving) return;
                                        handleModuleToggle(module)
                                    }}
                                    sx={{
                                        cursor: isSaving ? "not-allowed" : "pointer",
                                        height: 280,
                                        width: "100%",
                                        display: "flex",
                                        flexDirection: "column",
                                        position: "relative",
                                        overflow: "hidden",
                                        borderRadius: 3,
                                        transition: "all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)",
                                        border: "1px solid",
                                        borderColor: "divider",
                                        ...(module.status === STATUS.active.value && {
                                            boxShadow: "0 8px 32px rgba(25, 118, 210, 0.3)",
                                            "&::before": {
                                                content: '""',
                                                position: "absolute",
                                                top: 0,
                                                left: 0,
                                                right: 0,
                                                bottom: 0,
                                                pointerEvents: "none",
                                            },
                                            "&::after": {
                                                content: '""',
                                                position: "absolute",
                                                top: -2,
                                                left: -2,
                                                right: -2,
                                                bottom: -2,
                                                borderRadius: 3,
                                                zIndex: -1,
                                                backgroundSize: "400% 400%",
                                            },
                                        }),
                                    }}
                                >
                                    <CardContent
                                        sx={{
                                            p: 3,
                                            height: "100%",
                                            display: "flex",
                                            flexDirection: "column",
                                            justifyContent: "space-between",
                                        }}
                                    >
                                        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
                                            <Avatar
                                                sx={{
                                                    backgroundColor: isSelected
                                                        ? theme.palette.primary.main
                                                        : alpha(theme.palette.text.secondary, 0.1),
                                                    color: isSelected ? "#ffffff" : theme.palette.text.secondary,
                                                    width: 64,
                                                    height: 64,
                                                }}
                                            >
                                                {Icon&&<Icon
                                                    sx={{
                                                        fontSize: 32,
                                                        transition: "all 0.3s ease",
                                                    }}
                                                />}
                                            </Avatar>

                                            <Chip
                                                className="status-chip"
                                                label={isSelected ? "Active" : "Inactive"}
                                                size="small"
                                                sx={{
                                                    colot: "#fff",
                                                    bgcolor: getStatusColor(isSelected ? "active" : "inactive").backgroundColor,
                                                    fontWeight: 600,
                                                    transition: "all 0.3s ease",
                                                }}
                                            />
                                        </Box>

                                        <Box
                                            sx={{
                                                mb: 2,
                                                flex: 1,
                                                display: "flex",
                                                flexDirection: "column",
                                                justifyContent: "center",
                                            }}
                                        >
                                            <Typography
                                                variant="h6"
                                                component="h3"
                                                sx={{
                                                    fontWeight: 700,
                                                    mb: 0.5,
                                                    fontSize: "1.25rem",
                                                }}
                                            >
                                                {module.label}
                                            </Typography>
                                            <Typography
                                                variant="body2"
                                                sx={{
                                                    fontSize: "0.875rem",
                                                    fontWeight: 500,
                                                }}
                                            >
                                                {isSelected ? "Module is currently active" : "Module is disabled"}
                                            </Typography>
                                        </Box>

                                        {/* <Box sx={{ display: "flex", justifyContent: "flex-end" }}> */}
                                        {/*     <Switch */}
                                        {/*         checked={isSelected} */}
                                        {/*         onChange={() => handleModuleToggle(module.id)} */}
                                        {/*         sx={{ */}
                                        {/*             "& .MuiSwitch-switchBase.Mui-checked": { */}
                                        {/*                 color: theme.palette.primary.main, */}
                                        {/*             }, */}
                                        {/*             "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": { */}
                                        {/*                 backgroundColor: theme.palette.primary.main, */}
                                        {/*             }, */}
                                        {/*         }} */}
                                        {/*     /> */}
                                        {/* </Box> */}
                                    </CardContent>
                                </Card>
                            </Grid>

                        );

                    })}
                    {isFetching &&
                        <Box sx={{ display: 'flex', justifyContent: "center", width: "100%" }}>
                            <CircularProgress size={40} />
                        </Box>}
                    {!isFetching && filteredModules?.length === 0 && (
                        <Grid size={{ xs: 12, }} >
                            <Paper
                                sx={{
                                    textAlign: "center",
                                    py: 8,
                                    border: "2px dashed",
                                    borderColor: "divider",
                                    borderRadius: 3,
                                }}
                            >
                                <Assignment sx={{ fontSize: 80, color: "text.disabled", mb: 2 }} />
                                <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
                                    No Module found
                                </Typography>
                            </Paper>
                        </Grid>

                    )}
                </Grid>
            </Box>
        </>
    )
}

export default ModuleList
