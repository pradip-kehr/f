import { deleteRole, getRoles } from '@/services/role'
import { RoleDataType } from '@/services/role/types'
import { REFETCH_INTERVAL_SHORT, systemRole } from '@/util'
import { alpha, Avatar, Box, Button, Card, CardContent, Fade, IconButton, Skeleton, Stack, Typography, useTheme } from '@mui/material'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'react-toastify'

import Add from '@mui/icons-material/Add'
import Delete from '@mui/icons-material/Delete'
import VerifiedUser from '@mui/icons-material/VerifiedUser'
import RestoreOutlined from '@mui/icons-material/RestoreOutlined'

type Props = {
    handleCreateNew: () => void
    handleRoleSelect: (role: RoleDataType) => void
    selectedRole: RoleDataType | null
}

const RoleList = ({ handleCreateNew, handleRoleSelect, selectedRole }: Props) => {
    const theme = useTheme()
    const { data: roles, isPending: loading } = useQuery({
        queryKey: ['getRoles',],
        queryFn: () => getRoles(),
        staleTime: REFETCH_INTERVAL_SHORT,
    });
    const [deleteRoleId, setDeleteRoleId] = useState("");
    const queryClient = useQueryClient();
    const { mutate: deleteRoleHandler, isPending } = useMutation({
        mutationKey: ["saveRole"],
        mutationFn: deleteRole,
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ['getRoles'] })
            toast.success(data?.message);
            setDeleteRoleId("")
        },
        onError: (error) => {
            console.error(error);
            toast.error(error?.message || "Failed to delete role. please try again");
            setDeleteRoleId("")
        },
    })
    return (
        <>
            <Card sx={{ height: "fit-content", borderRadius: 3, /* height: "74vh", overflowY: "auto" */ }}>
                <CardContent sx={{ p: 3 }}>
                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3, position: "sticky", top: 0, backgroundColor: "#fff", zIndex: 999 }}>
                        <Typography variant="h6" sx={{ fontWeight: 600 }}>
                            Roles ({roles?.length || 0})
                        </Typography>
                        <Button
                            variant="contained"
                            startIcon={<Add />}
                            onClick={handleCreateNew}
                            sx={{
                                borderRadius: 2,
                                textTransform: "none",
                            }}
                        >
                            Create Role
                        </Button>
                    </Box>

                    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                        {!loading && roles?.map((role, index) => (
                            <Fade in={true} timeout={200 + index * 100} key={role.id}>
                                <Card
                                    onClick={() => handleRoleSelect(role)}
                                    sx={{
                                        cursor: "pointer",
                                        border: `2px solid ${selectedRole?.id === role.id ? theme.palette.primary.main : "transparent"}`,
                                        backgroundColor:
                                            selectedRole?.id === role.id
                                                ? alpha(theme.palette.primary.main, 0.05)
                                                : theme.palette.background.paper,
                                        transition: "all 0.2s ease-in-out",
                                        "&:hover": {
                                            transform: "translateY(-2px)",
                                            boxShadow: `0 8px 25px ${alpha(theme.palette.primary.main, 0.15)}`,
                                            border: `2px solid ${alpha(theme.palette.primary.main, 0.3)}`,
                                        },
                                    }}
                                >
                                    <CardContent sx={{ p: 2 }}>
                                        <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 1 }}>
                                            <Avatar
                                                sx={{
                                                    backgroundColor: theme.palette.primary.main,
                                                    width: 32,
                                                    height: 32,
                                                    fontSize: "0.8rem",
                                                }}
                                            >
                                                <VerifiedUser />
                                                {/* {role?.isSystem ? <Shield /> : <VerifiedUser />} */}
                                            </Avatar>
                                            <Box sx={{ flex: 1, minWidth: 0 }}>
                                                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                                                    {role.display_name}
                                                </Typography>
                                                {/* <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}> */}
                                                {/*     {role.Permissions?.length || 0} modules */}
                                                {/* </Typography> */}
                                            </Box>
                                            {!systemRole?.includes(role?.role_name) && <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                                {deleteRoleId === role?.id ?
                                                    <IconButton
                                                        disabled={isPending}
                                                        size="small"
                                                        sx={{
                                                            color: "#6B7280",
                                                            animation: 'spin 1s linear infinite',
                                                            '@keyframes spin': {
                                                                from: { transform: 'rotate(360deg)' },
                                                                to: { transform: 'rotate(0deg)' }
                                                            }
                                                        }}>
                                                        <RestoreOutlined />
                                                    </IconButton>
                                                    : <IconButton
                                                        size="small"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            deleteRoleHandler(role.id || "")
                                                            setDeleteRoleId(role.id || "")
                                                        }}
                                                        sx={{
                                                            color: theme.palette.error.main,
                                                            opacity: 0.7,
                                                            transition: "all 0.2s ease-in-out",
                                                            "&:hover": {
                                                                opacity: 1,
                                                                backgroundColor: alpha(theme.palette.error.main, 0.1),
                                                                transform: "scale(1.1)",
                                                            },
                                                        }}
                                                    >
                                                        <Delete fontSize="small" />
                                                    </IconButton>}
                                            </Box>}
                                            {/* {role.isSystem && (
                                                <Chip
                                                    label="System"
                                                    size="small"
                                                    sx={{
                                                        height: 20,
                                                        fontSize: "0.6rem",
                                                        backgroundColor: alpha(theme.palette.error.main, 0.1),
                                                        color: theme.palette.error.main,
                                                    }}
                                                />
                                            )} */}
                                        </Box>
                                        <Typography variant="body2" color="text.secondary" sx={{ fontSize: "0.75rem" }}>
                                            {role.description}
                                        </Typography>
                                    </CardContent>
                                </Card>
                            </Fade>
                        ))}
                        {loading &&
                            [...new Array(3)]?.map((_, index) => {
                                return (
                                    <Card
                                        key={index}
                                        sx={{
                                            display: 'flex',
                                            alignItems: 'flex-start',
                                            padding: 2,
                                            borderRadius: 3,
                                            boxShadow: 1,
                                            maxWidth: "100%",
                                            minHeight: 100,
                                        }}
                                    >
                                        <Skeleton variant="circular" width={40} height={40} />
                                        <Box sx={{ marginLeft: 2, flex: 1 }}>
                                            <Stack spacing={0.5}>
                                                <Skeleton variant="text" width="30%" height={20} />
                                                <Skeleton variant="text" width="20%" height={18} />
                                                <Skeleton variant="text" width="40%" height={18} />
                                            </Stack>
                                        </Box>
                                    </Card>
                                )
                            })
                        }
                    </Box>
                </CardContent>
            </Card>
        </>
    )
}

export default RoleList
