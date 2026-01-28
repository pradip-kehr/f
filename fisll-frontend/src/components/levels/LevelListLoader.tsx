import { Box, Card, Skeleton, Stack } from "@mui/material";

export const LevelCardSkeleton = () => {
    return (
        <Stack spacing={2}>
            <Card
                sx={{
                    borderRadius: 3,
                    p: 2,
                    boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 1,
                    width: "100%",
                    mx: "auto",
                }}
            >
                {/* Header */}
                <Box display="flex" alignItems="center" justifyContent="space-between">
                    <Skeleton variant="text" width={100} height={24} />
                    <Skeleton variant="rounded" width={80} height={24} />
                </Box>

                {/* Description */}
                <Skeleton variant="text" width="80%" height={20} />
                <Skeleton variant="text" width="60%" height={20} />

                {/* Footer Buttons */}
                <Box display="flex" alignItems="center" mt={1}>
                    <Skeleton variant="rounded" width={100} height={28} />
                    <Skeleton variant="rounded" width={100} height={28} />
                </Box>
            </Card>
        </Stack>
    );
};
