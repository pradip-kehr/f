import {
    Menu,
    MenuItem,
    Box,
    Divider,
    Typography,
    Fade,
    Zoom,
    useTheme,
    useMediaQuery,
    Avatar,
    Skeleton,
} from "@mui/material"
import { useEffect, useState } from "react"
import { useGetTenantsData } from "@/services/tenant"
import { TenantDataType } from "@/services/tenant/types"

import Business from "@mui/icons-material/Business"
import CheckCircle from "@mui/icons-material/CheckCircle"
import KeyboardArrowDown from "@mui/icons-material/KeyboardArrowDown"

const TenantSelection = () => {
    const [selectedTenant, setSelectedTenant] = useState<TenantDataType>()
    const [tenantMenuAnchor, setTenantMenuAnchor] = useState<null | HTMLElement>(null)
    const [isChangingTenant, setIsChangingTenant] = useState(false)
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down("md"));
    const { data: tenants, isFetching: loading } = useGetTenantsData({ page: 1, limit: 100, search: "", sortBy: "", sortOrder: "asc", is_deleted: false });

    useEffect(() => {
        setSelectedTenant(tenants?.data?.[0]);
    }, [JSON.stringify(tenants?.data)]);
    const handleTenantMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
        setTenantMenuAnchor(event.currentTarget)
    }

    const handleTenantMenuClose = () => {
        setTenantMenuAnchor(null)
    }

    const handleTenantChange = async (tenant: TenantDataType) => {
        if (tenant.id === selectedTenant?.id) {
            handleTenantMenuClose()
            return
        }

        setIsChangingTenant(true)

        // Simulate API call to switch tenant
        await new Promise((resolve) => setTimeout(resolve, 1000))

        setSelectedTenant(tenant)
        setIsChangingTenant(false)
        handleTenantMenuClose()

        // You can add actual tenant switching logic here
    }

    const getTenantInitials = (name: string) => {
        return name
            .split(" ")
            .map((word) => word.charAt(0))
            .join("")
            .toUpperCase()
            .slice(0, 2)
    }

    return (
        <>
            <Box sx={{ display: "flex", alignItems: "center", ml: 2 }}>
                <Box
                    onClick={handleTenantMenuOpen}
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1,
                        px: 2,
                        py: 1,
                        borderRadius: 2,
                        backgroundColor:
                            theme.palette.mode === "light" ? "rgba(15, 53, 105, 0.05)" : "rgba(15, 53, 105, 0.1)",
                        border: `1px solid ${theme.palette.mode === "light" ? "rgba(15, 53, 105, 0.2)" : "rgba(15, 53, 105, 0.3)"}`,
                        cursor: "pointer",
                        transition: "all 0.2s ease-in-out",
                        minWidth: isMobile ? 120 : 180,
                        maxWidth: isMobile ? 120 : 180,
                        "&:hover": {
                            backgroundColor:
                                theme.palette.mode === "light" ? "rgba(15, 53, 105, 0.08)" : "rgba(15, 53, 105, 0.15)",
                            transform: "translateY(-1px)",
                            boxShadow: "0 4px 12px rgba(15, 53, 105, 0.15)",
                        },
                    }}
                >
                    <Avatar
                        sx={{
                            width: 24,
                            height: 24,
                            fontSize: "0.6rem",
                            fontWeight: 600,
                            backgroundColor: "#3b82f6",
                            color: "#ffffff",
                        }}
                    >
                        {getTenantInitials(selectedTenant?.name || "")}
                    </Avatar>

                    {!isMobile && (
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Typography
                                variant="body2"
                                sx={{
                                    fontWeight: 600,
                                    fontSize: "0.8rem",
                                    color: theme.palette.text.primary,
                                    whiteSpace: "nowrap",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                }}
                            >
                                {selectedTenant?.name || ""}
                            </Typography>
                        </Box>
                    )}

                    <KeyboardArrowDown
                        sx={{
                            fontSize: "1rem",
                            color: theme.palette.text.secondary,
                            transition: "transform 0.2s ease-in-out",
                            transform: tenantMenuAnchor ? "rotate(180deg)" : "rotate(0deg)",
                        }}
                    />
                </Box>
            </Box>
            <Menu
                anchorEl={tenantMenuAnchor}
                open={Boolean(tenantMenuAnchor)}
                onClose={handleTenantMenuClose}
                transformOrigin={{ horizontal: "left", vertical: "top" }}
                anchorOrigin={{ horizontal: "left", vertical: "bottom" }}
                slotProps={{
                    paper: {
                        sx: {
                            mt: 1,
                            minWidth: 320,
                            maxWidth: 400,
                            borderRadius: 3,
                            boxShadow: "0 12px 40px rgba(0, 0, 0, 0.15)",
                            border: `1px solid ${theme.palette.mode === "light" ? "#e5e7eb" : "#374151"}`,
                            overflow: "hidden",
                        }
                    }
                }}
            >
                <Box sx={{ px: 3, py: 2, backgroundColor: theme.palette.mode === "light" ? "#f8fafc" : "#1e293b" }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 600, display: "flex", alignItems: "center", gap: 1 }}>
                        <Business fontSize="small" />
                        Switch Tenant
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                        Select a tenant to switch your workspace
                    </Typography>
                </Box>

                <Divider />

                <Box sx={{ maxHeight: 300, overflow: "auto" }}>
                    {!loading && tenants?.data.map((tenant, index) => (
                        <Fade in={true} timeout={200 + index * 100} key={tenant.id}>
                            <MenuItem
                                onClick={() => handleTenantChange(tenant)}
                                disabled={isChangingTenant}
                                sx={{
                                    px: 3,
                                    py: 2,
                                    backgroundColor:
                                        tenant.id === selectedTenant?.id
                                            ? theme.palette.mode === "light"
                                                ? "rgba(15, 53, 105, 0.08)"
                                                : "rgba(15, 53, 105, 0.12)"
                                            : "transparent",
                                    "&:hover": {
                                        backgroundColor:
                                            theme.palette.mode === "light" ? "rgba(15, 53, 105, 0.04)" : "rgba(15, 53, 105, 0.08)",
                                    },
                                    transition: "all 0.2s ease-in-out",
                                }}
                            >
                                <Box sx={{ display: "flex", alignItems: "center", gap: 2, width: "100%" }}>
                                    <Avatar
                                        sx={{
                                            width: 24,
                                            height: 24,
                                            fontSize: "0.8rem",
                                            fontWeight: 600,
                                            backgroundColor: "#3b82f6",
                                            color: "#ffffff",
                                        }}
                                    >
                                        {getTenantInitials(tenant?.name || "")}
                                    </Avatar>

                                    <Box sx={{ flex: 1, minWidth: 0 }}>
                                        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.5 }}>
                                            <Typography
                                                variant="body2"
                                                sx={{
                                                    fontWeight: 600,
                                                    color: theme.palette.text.primary,
                                                }}
                                            >
                                                {tenant.name}
                                            </Typography>
                                            {tenant.id === selectedTenant?.id && (
                                                <Zoom in={true}>
                                                    <CheckCircle
                                                        sx={{
                                                            fontSize: "1rem",
                                                            color: "#10b981",
                                                        }}
                                                    />
                                                </Zoom>
                                            )}
                                        </Box>
                                    </Box>
                                </Box>
                            </MenuItem>
                        </Fade>
                    ))}
                    {loading &&
                        [...new Array(2)].map((_, index) => {
                            return (
                                <Box key={index} sx={{ px: 3, py: 2, display: "flex", gap: 1, alignItems: "center" }}>
                                    <Skeleton variant="circular" width={24} height={24} />
                                    <Skeleton variant="rounded" width={"50%"} />
                                </Box>
                            )
                        })
                    }
                    {!tenants?.data?.length && !loading && <Typography variant="h6" sx={{display: "flex", justifyContent: "center", p: 2 }}>No tenant available</Typography>}
                </Box>

                <Divider />

                <Box sx={{ px: 3, py: 2 }}>
                    <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 0.5,
                        }}
                    >
                        <Business fontSize="small" />
                        Need to add a new tenant?
                    </Typography>
                </Box>
            </Menu >
        </>
    )
}

export default TenantSelection
