import type React from "react"
import { Box, Skeleton, useTheme, Card, CardContent, useMediaQuery } from "@mui/material"
import { Logo } from "../layout/logo"

export const GlobalLoader: React.FC = () => {
    const theme = useTheme()
    const isMobile = useMediaQuery(theme.breakpoints.down("md"))
    return (
        <Box sx={{ display: "flex", maxHeight: "100vh", overflow: "hidden", backgroundColor: theme.palette.background.default }}>
            {/* Sidebar Skeleton */}
            <Box
                sx={{
                    width: 223,
                    flexShrink: 0,
                    backgroundColor: theme.palette.mode === "light" ? "#ffffff" : "#1e293b",
                    display: { xs: "none", md: "block" },
                }}
            >
                {/* Logo Section */}
                <Box sx={{ p: 2, }}>
                    <Logo
                        size={isMobile ? "small" : "medium"}
                        showText={true}
                        textVariant={isMobile ? "short" : "full"}
                    />
                </Box>

                {/* Menu Items */}
                <Box sx={{ p: 2 }}>
                    {[...Array(8)].map((_, index) => (
                        <Box key={index} sx={{ mb: 1 }}>
                            <Box
                                sx={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 2,
                                    p: 1.5,
                                    borderRadius: 2,
                                    backgroundColor: "transparent", // First item appears "active"
                                }}
                            >
                                <Skeleton variant="circular" width={20} height={20} />
                                <Skeleton variant="text" width={100} height={16} />
                            </Box>
                        </Box>
                    ))}
                </Box>

                {/* Footer */}
                <Box
                    sx={{
                        position: "absolute",
                        bottom: 0,
                        left: 0,
                        right: 0,
                        width: 223,
                        p: 2,
                        borderTop: `1px solid ${theme.palette.divider}`,
                    }}
                >
                    <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <Skeleton variant="text" width={80} height={14} />
                        <Skeleton variant="circular" width={24} height={24} />
                    </Box>
                </Box>
            </Box>

            {/* Main Content Area */}
            <Box sx={{ flex: 1, display: "flex", flexDirection: "column" }}>
                {/* Header Skeleton */}
                <Box
                    sx={{
                        height: 64,
                        backgroundColor: theme.palette.mode === "light" ? "#ffffff" : "#1e293b",
                        borderBottom: `1px solid ${theme.palette.mode === "light" ? "#e5e7eb" : "#334155"}`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        p: 3,

                    }}
                >
                    {/* Left side - Mobile menu + Logo */}
                    <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                        {/* Logo (mobile) */}
                        <Box sx={{ display: { xs: "flex", md: "none" }, alignItems: "center", gap: 1 }}>
                            <Logo
                                size={isMobile ? "small" : "medium"}
                                showText={true}
                                textVariant={isMobile ? "short" : "full"}
                            />
                        </Box>

                    </Box>

                    {/* Right side - Search, Theme toggle, Notifications, Profile */}
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        {/* Tenant Selector */}
                        <Box >
                            <Skeleton variant="rounded" width={200} height={40} sx={{ borderRadius: 2 }} />
                        </Box>
                        {/* Notifications */}
                        <Skeleton variant="circular" width={32} height={32} />

                        {/* Profile */}
                        <Skeleton variant="circular" width={36} height={36} />
                    </Box>
                </Box>

                {/* Content Area Skeleton */}
                <Box sx={{ flex: 1, p: 3, backgroundColor: theme.palette.mode === "light" ? "#f9fafb" : "#0f172a" }}>
                    {/* Page Header */}
                    <Box sx={{ mb: 4 }}>
                        <Skeleton variant="text" width={300} height={32} sx={{ mb: 1 }} />
                        <Skeleton variant="text" width={500} height={20} />
                    </Box>

                    {/* Content Cards Grid */}
                    <Box
                        sx={{
                            display: "grid",
                            gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", lg: "1fr 1fr 1fr 1fr" },
                            gap: 3,
                            mb: 4,
                        }}
                    >
                        {[...Array(4)].map((_, index) => (
                            <Card key={index} sx={{ borderRadius: 3 }}>
                                <CardContent sx={{ p: 2 }}>
                                    <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 2 }}>
                                        <Skeleton variant="circular" width={32} height={32} />
                                        <Skeleton variant="text" width={60} height={24} />
                                    </Box>
                                    <Skeleton variant="text" width="100%" height={16} sx={{ mb: 1 }} />
                                    <Skeleton variant="text" width="80%" height={14} />
                                </CardContent>
                            </Card>
                        ))}
                    </Box>

                    {/* Main Content Area */}
                    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "2fr 1fr" }, gap: 3 }}>
                        {/* Left Column - Main Chart/Table */}
                        <Card sx={{ borderRadius: 3 }}>
                            <CardContent sx={{ p: 3 }}>
                                <Box sx={{ mb: 3 }}>
                                    <Skeleton variant="text" width={200} height={24} sx={{ mb: 1 }} />
                                    <Skeleton variant="text" width={300} height={16} />
                                </Box>

                                {/* Chart/Table Area */}
                                <Box sx={{ height: 300, display: "flex", flexDirection: "column", gap: 2 }}>
                                    {[...Array(6)].map((_, index) => (
                                        <Box key={index} sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                                            <Skeleton variant="circular" width={24} height={24} />
                                            <Skeleton variant="text" width="30%" height={16} />
                                            <Skeleton variant="text" width="20%" height={16} />
                                            <Skeleton variant="text" width="25%" height={16} />
                                            <Box sx={{ flex: 1 }} />
                                            <Skeleton variant="text" width="15%" height={16} />
                                        </Box>
                                    ))}
                                </Box>
                            </CardContent>
                        </Card>

                        {/* Right Column - Activity/Stats */}
                        <Card sx={{ borderRadius: 3 }}>
                            <CardContent sx={{ p: 3 }}>
                                <Skeleton variant="text" width={150} height={24} sx={{ mb: 3 }} />

                                {/* Activity Items */}
                                <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                                    {[...Array(5)].map((_, index) => (
                                        <Box
                                            key={index}
                                            sx={{ pb: 2, borderBottom: index < 4 ? `1px solid ${theme.palette.divider}` : "none" }}
                                        >
                                            <Skeleton variant="text" width="90%" height={16} sx={{ mb: 1 }} />
                                            <Skeleton variant="text" width="60%" height={14} />
                                        </Box>
                                    ))}
                                </Box>
                            </CardContent>
                        </Card>
                    </Box>
                </Box>
            </Box>
        </Box>
    )
}
