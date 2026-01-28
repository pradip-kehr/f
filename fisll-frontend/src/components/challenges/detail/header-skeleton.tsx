import { useNavigate } from "react-router"
import { Box, Card, IconButton, Skeleton, Stack, Typography } from "@mui/material"

import ArrowBack from "@mui/icons-material/ArrowBack"

export default function ChallengeDetailsSkeleton() {
    const navigate = useNavigate()
    
    return (
        <Card
            sx={{
                p: 3,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                borderRadius: 3,
                background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                color: "white",
                mb: 3,
            }}
        >
            {/* Left section */}
            <Box sx={{ flex: 1 }}>
                <Box sx={{ display: "flex", alignItems: "center", mb: 3, justifyContent: "space-between" }}>
                    <Box sx={{ display: "flex", alignItems: "center" }}>
                        <IconButton onClick={() => navigate("/challenges")} sx={{ color: "white", mr: 2 }}>
                            <ArrowBack />
                        </IconButton>
                        <Typography variant="h4" sx={{ fontWeight: 700 }}>
                            Challenge Details
                        </Typography>
                    </Box>
                </Box>
                {/* Title */}
                <Skeleton variant="text" width="60%" height={40} sx={{ bgcolor: "rgba(255,255,255,0.3)" }} />

                {/* Chips */}
                <Stack direction="row" spacing={1} mt={1}>
                    <Skeleton
                        variant="rounded"
                        width={60}
                        height={28}
                        sx={{ borderRadius: "16px", bgcolor: "rgba(255,255,255,0.3)" }}
                    />
                    <Skeleton
                        variant="rounded"
                        width={80}
                        height={28}
                        sx={{ borderRadius: "16px", bgcolor: "rgba(255,255,255,0.3)" }}
                    />
                </Stack>

                {/* Subtitle */}
                <Skeleton variant="text" width="40%" height={28} sx={{ mt: 2, bgcolor: "rgba(255,255,255,0.3)" }} />

                {/* Created by */}
                <Box mt={2} display="flex" alignItems="center" gap={1}>
                    <Skeleton variant="circular" width={24} height={24} sx={{ bgcolor: "rgba(255,255,255,0.3)" }} />
                    <Skeleton variant="text" width={120} height={24} sx={{ bgcolor: "rgba(255,255,255,0.3)" }} />
                </Box>
            </Box>

            {/* Right card (course preview) */}
            <Card
                sx={{
                    width: 300,
                    p: 2,
                    borderRadius: 3,
                    backgroundColor: "white",
                    color: "black",
                    display: "flex",
                    gap: 2,
                }}
            >
                <Skeleton variant="rounded" width="100%" height={140} sx={{ borderRadius: 2 }} />
                <Box sx={{}}>
                    <Skeleton variant="text" width="80%" height={30} sx={{ mt: 2 }} />
                    <Skeleton variant="text" width="80%" height={20} />

                    {/* Button skeleton */}
                    <Skeleton variant="rounded" width={100} height={36} sx={{ mt: 2, borderRadius: "20px" }} />
                </Box>
            </Card>
        </Card>
    )
}
