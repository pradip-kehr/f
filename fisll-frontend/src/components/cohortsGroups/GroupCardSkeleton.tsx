import { Box, Card, Grid, Skeleton, Stack, alpha, useTheme } from '@mui/material';

export const GroupCardSkeleton = ({ count = 6 }) => {
    const theme = useTheme();
    
    return (
        <>
            {Array.from({ length: count }).map((_, index) => (
                <Grid size={{ xs: 12, md: 6, lg: 4 }} key={`skeleton-${index}`}>
                    <Card
                        sx={{
                            borderRadius: 3,
                            overflow: "hidden",
                            p: 2,
                            display: "flex",
                            alignItems: "center",
                            flexDirection: "column",
                            border: `1px solid ${alpha(theme.palette.grey[300], 0.5)}`,
                        }}
                    >
                        {/* Avatar Skeleton */}
                        <Skeleton
                            variant="circular"
                            sx={{
                                width: 85,
                                height: 85,
                                mb: 2,
                                backgroundColor: alpha(theme.palette.grey[300], 0.5),
                            }}
                        />
                        
                        {/* Name Skeleton */}
                        <Skeleton
                            variant="text"
                            sx={{
                                width: "60%",
                                height: 28,
                                mb: 1,
                                backgroundColor: alpha(theme.palette.grey[300], 0.5),
                            }}
                        />
                        
                        {/* Description Skeleton */}
                        <Skeleton
                            variant="text"
                            sx={{
                                width: "80%",
                                height: 22,
                                mb: 2,
                                backgroundColor: alpha(theme.palette.grey[300], 0.5),
                            }}
                        />
                        
                        <Box
                            sx={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                width: "100%",
                            }}
                        >
                            <Box sx={{ width: "100%" }}>
                                {/* Members Skeleton */}
                                <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, my: 1 }}>
                                    <Skeleton
                                        variant="circular"
                                        sx={{
                                            width: 14,
                                            height: 14,
                                            backgroundColor: alpha(theme.palette.grey[300], 0.5),
                                        }}
                                    />
                                    <Skeleton
                                        variant="text"
                                        sx={{
                                            width: "70%",
                                            height: 20,
                                            backgroundColor: alpha(theme.palette.grey[300], 0.5),
                                        }}
                                    />
                                </Box>
                                
                                {/* Date Skeleton */}
                                <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, my: 1 }}>
                                    <Skeleton
                                        variant="circular"
                                        sx={{
                                            width: 14,
                                            height: 14,
                                            backgroundColor: alpha(theme.palette.grey[300], 0.5),
                                        }}
                                    />
                                    <Skeleton
                                        variant="text"
                                        sx={{
                                            width: "80%",
                                            height: 20,
                                            backgroundColor: alpha(theme.palette.grey[300], 0.5),
                                        }}
                                    />
                                </Box>
                                
                                {/* Creator Section Skeleton */}
                                <Box
                                    sx={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 1.5,
                                        p: 2,
                                        backgroundColor: alpha(theme.palette.grey[100], 0.5),
                                        borderRadius: 2,
                                        border: `1px solid ${alpha(theme.palette.grey[300], 0.3)}`,
                                        minHeight: 56,
                                        mt: 1,
                                    }}
                                >
                                    <Box sx={{ display: "flex", alignItems: "center", gap: 2, my: 1, width: "100%" }}>
                                        <Skeleton
                                            variant="circular"
                                            sx={{
                                                width: 32,
                                                height: 32,
                                                backgroundColor: alpha(theme.palette.grey[300], 0.5),
                                            }}
                                        />
                                        
                                        <Box sx={{ flex: 1 }}>
                                            <Skeleton
                                                variant="text"
                                                sx={{
                                                    width: "70%",
                                                    height: 20,
                                                    backgroundColor: alpha(theme.palette.grey[300], 0.5),
                                                }}
                                            />
                                        </Box>
                                    </Box>
                                </Box>
                            </Box>
                        </Box>

                        {/* Actions Skeleton */}
                        <Stack direction="row" spacing={3} mt={2} justifyContent="center">
                            {[1, 2].map((item) => (
                                <Skeleton
                                    key={item}
                                    variant="circular"
                                    sx={{
                                        width: 32,
                                        height: 32,
                                        backgroundColor: alpha(theme.palette.grey[300], 0.5),
                                    }}
                                />
                            ))}
                        </Stack>
                    </Card>
                </Grid>
            ))}
        </>
    );
};