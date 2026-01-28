
import { Box, Skeleton, Stack, useTheme, useMediaQuery } from "@mui/material";

export default function CourseDetailsSkeleton() {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down("md"));

    return (
        <Box sx={{ p: 2 }}>
            <Box
                sx={{
                    display: "flex",
                    flexDirection: isMobile ? "column" : "row",
                    alignItems: isMobile ? "flex-start" : "center",
                    justifyContent: "space-between",
                    p: 3,
                    gap: 3,
                    boxShadow: "0px 4px 20px rgba(0,0,0,0.08)", 
                    borderRadius: 2, 
                    backgroundColor: "transparent", 
                }}
            >
                <Box sx={{ flex: 1 }}>
                    <Skeleton variant="circular" width={60} height={60} sx={{ mb: 2 }} />
                    <Skeleton variant="text" width="50%" height={32} sx={{ mb: 1 }} />
                    <Skeleton variant="text" width="70%" height={20} sx={{ mb: 2 }} />
                    <Stack direction="row" spacing={1}>
                        <Skeleton variant="rounded" width={60} height={24} />
                        <Skeleton variant="rounded" width={80} height={24} />
                        <Skeleton variant="rounded" width={100} height={24} />
                    </Stack>
                </Box>

                <Skeleton
                    variant="rounded"
                    width={isMobile ? "100%" : 250}
                    height={isMobile ? 180 : 140}
                    sx={{ flexShrink: 0 }}
                />
            </Box>

            <Stack
                direction={isMobile ? "column" : "row"}
                spacing={2}
                sx={{ mt: 3 }}
            >
                {[1, 2, 3, 4].map((i) => (
                    <Skeleton
                        key={i}
                        variant="rounded"
                        height={80}
                        sx={{ flex: 1, borderRadius: 3 }}
                    />
                ))}
            </Stack>

            <Box sx={{ mt: 3 }}>
                {[1, 2].map((i) => (
                    <Box
                        key={i}
                        sx={{
                            bgcolor: "background.paper",
                            p: 2,
                            mb: 2,
                            borderRadius: 3,
                        }}
                    >
                        <Skeleton variant="text" width="60%" height={24} sx={{ mb: 1 }} />
                        <Skeleton variant="text" width="80%" height={18} sx={{ mb: 1 }} />
                        <Skeleton variant="text" width="80%" height={18} sx={{ mb: 1 }} />
                        <Skeleton variant="text" width="80%" height={18} sx={{ mb: 1 }} />
                        <Skeleton variant="rounded" width={100} height={24} />
                    </Box>
                ))}
            </Box>
        </Box>
    );
}
