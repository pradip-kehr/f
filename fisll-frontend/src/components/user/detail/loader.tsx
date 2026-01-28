import { Box, Card, CardContent, Grid, Skeleton, Tab, Tabs, useTheme } from "@mui/material"

const LoaderUserDetailPage = () => {
    const theme = useTheme()
    return (
        <Box sx={{ backgroundColor: theme.palette.mode === "light" ? "#f9fafb" : "#0f172a" }}>
            {/* Header Skeleton */}
            <Box
                sx={{
                    top: 0,
                    zIndex: 10,
                    backgroundColor: theme.palette.mode === "light" ? "#ffffff" : "#1e293b",
                    borderBottom: `1px solid ${theme.palette.mode === "light" ? "#e5e7eb" : "#334155"}`,
                    backdropFilter: "blur(10px)",
                }}
            >
                <Box sx={{ px: 3, py: 2 }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 2 }}>
                        <Skeleton variant="circular" width={40} height={40} />
                        <Skeleton variant="text" width={200} height={32} />
                        <Skeleton variant="rectangular" width={60} height={24} sx={{ borderRadius: 1 }} />
                        <Skeleton variant="rectangular" width={60} height={24} sx={{ borderRadius: 1 }} />
                    </Box>

                    <Box sx={{ display: "flex", alignItems: "center", gap: 3 }}>
                        <Skeleton variant="circular" width={80} height={80} />
                        <Box sx={{ flex: 1 }}>
                            <Skeleton variant="text" width="70%" height={24} sx={{ mb: 0.5 }} />
                            <Box sx={{ display: "flex", alignItems: "center", gap: 2, flexWrap: "wrap" }}>
                                <Skeleton variant="text" width={100} height={16} />
                                <Skeleton variant="text" width={120} height={16} />
                                <Skeleton variant="text" width={80} height={16} />
                            </Box>
                        </Box>
                    </Box>
                </Box>

                {/* Tabs Skeleton */}
                <Box sx={{ px: 3, pb: 0 }}>
                    <Tabs
                        value={0} // Default to first tab for skeleton
                        sx={{
                            borderRadius: "12px 12px 0 0",
                            "& .MuiTabs-flexContainer": {
                                gap: 1,
                                p: 1,
                            },
                            "& .MuiTab-root": {
                                minHeight: 48,
                                textTransform: "none",
                                fontWeight: 500,
                                borderRadius: 2,
                                color: theme.palette.text.secondary,
                                transition: "all 0.2s ease-in-out",
                                "&:hover": {
                                    backgroundColor:
                                        theme.palette.mode === "light" ? "rgba(59, 130, 246, 0.08)" : "rgba(255, 255, 255, 0.05)",
                                    color: theme.palette.text.primary,
                                },
                                "&.Mui-selected": {
                                    backgroundColor: theme.palette.mode === "light" ? "#ffffff" : "rgba(59, 130, 246, 0.15)",
                                    color: theme.palette.primary.main,
                                    fontWeight: 600,
                                    boxShadow:
                                        theme.palette.mode === "light" ? "0 2px 8px rgba(0, 0, 0, 0.1)" : "0 2px 8px rgba(0, 0, 0, 0.3)",
                                    border: theme.palette.mode === "light" ? "1px solid #e5e7eb" : "1px solid rgba(255, 255, 255, 0.1)",
                                },
                            },
                            "& .MuiTabs-indicator": {
                                display: "none",
                            },
                        }}
                    >
                        <Tab
                            label={<Skeleton variant="text" width={80} />}
                            icon={<Skeleton variant="circular" width={24} height={24} />}
                            iconPosition="start"
                        />
                        <Tab
                            label={<Skeleton variant="text" width={80} />}
                            icon={<Skeleton variant="circular" width={24} height={24} />}
                            iconPosition="start"
                        />
                        <Tab
                            label={<Skeleton variant="text" width={80} />}
                            icon={<Skeleton variant="circular" width={24} height={24} />}
                            iconPosition="start"
                        />
                    </Tabs>
                </Box>
            </Box>

            {/* Content Skeleton (Profile Tab) */}
            <Box sx={{ p: 3 }}>
                <Grid container spacing={3}>

                    {/* Personal Information Skeleton */}
                    <Grid size={{ xs: 12, lg: 8 }}>
                        <Card sx={{ borderRadius: 3, mb: 3 }}>
                            <CardContent sx={{ p: 3 }}>
                                <Grid container spacing={3}>
                                    {[...Array(6)].map((_, i) => (
                                        <Grid size={{ xs: 12, sm: 6 }} key={i}>
                                            <Skeleton variant="rectangular" height={56} sx={{ borderRadius: 1 }} />
                                        </Grid>
                                    ))}
                                    <Grid size={{ xs: 12 }}>
                                        <Skeleton variant="rectangular" height={120} sx={{ borderRadius: 1 }} />
                                    </Grid>
                                </Grid>
                            </CardContent>
                        </Card>

                        {/* Security Settings Skeleton */}
                        <Card sx={{ borderRadius: 3, mb: 3 }}>
                            <CardContent sx={{ p: 3 }}>
                                <Skeleton variant="text" width="50%" height={32} sx={{ mb: 3 }} />
                                <Grid container spacing={3}>
                                    <Grid size={{ xs: 12, sm: 6 }}>
                                        <Skeleton variant="rectangular" height={60} sx={{ borderRadius: 1 }} />
                                    </Grid>
                                    <Grid size={{ xs: 12, sm: 6 }}>
                                        <Skeleton variant="rectangular" height={60} sx={{ borderRadius: 1 }} />
                                    </Grid>
                                </Grid>
                            </CardContent>
                        </Card>

                        {/* Notification Preferences Skeleton */}
                        <Card sx={{ borderRadius: 3 }}>
                            <CardContent sx={{ p: 3 }}>
                                <Skeleton variant="text" width="55%" height={32} sx={{ mb: 3 }} />
                                <Grid container spacing={3}>
                                    {[...Array(3)].map((_, i) => (
                                        <Grid size={{ xs: 12, sm: 4 }} key={i}>
                                            <Skeleton variant="rectangular" height={60} sx={{ borderRadius: 1 }} />
                                        </Grid>
                                    ))}
                                </Grid>
                            </CardContent>
                        </Card>
                    </Grid>

                    {/* Account Summary Sidebar Skeleton */}
                    <Grid size={{ xs: 12, lg: 4 }}>
                        <Card sx={{ borderRadius: 3, mb: 3 }}>
                            <CardContent sx={{ p: 3 }}>
                                <Skeleton variant="text" width="70%" height={32} sx={{ mb: 2 }} />
                                {[...Array(3)].map((_, i) => (
                                    <Box key={i} sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
                                        <Skeleton variant="circular" width={24} height={24} />
                                        <Skeleton variant="text" width="80%" height={20} />
                                    </Box>
                                ))}
                            </CardContent>
                        </Card>


                    </Grid>
                </Grid>
            </Box>
        </Box>
    )
}

export default LoaderUserDetailPage;