import { Box, Card, CardContent, Skeleton, Stack } from "@mui/material";

const ChallengeLisingLoader: React.FC = () => {
    return (
        <Card
            variant="outlined"
            sx={{

                borderRadius: 3,
                minHeight: 260,
                display: "flex",
                flexDirection: "column",
            }}
        >
            <CardContent>
                <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                    <Skeleton variant="rounded" width={60} height={24} />
                    <Skeleton variant="circular" width={32} height={32} />
                </Stack>
                <Skeleton variant="text" width="70%" height={28} />
                <Skeleton variant="text" width="40%" height={20} />

                <Stack direction="row" spacing={1} mt={2} alignItems="center">
                    <Skeleton variant="circular" width={20} height={20} />
                    <Skeleton variant="text" width="30%" height={20} />
                </Stack>

                <Box mt={1}>
                    <Skeleton variant="rounded" width={120} height={22} />
                </Box>

                <Stack direction="row" spacing={4} mt={2}>
                    <Skeleton variant="text" width={40} height={24} />
                    <Skeleton variant="text" width={40} height={24} />
                    <Skeleton variant="text" width={40} height={24} />
                </Stack>
            </CardContent>

            <Box
                sx={{
                    mt: "auto",
                    px: 2,
                    py: 1.5,
                    borderTop: "1px solid",
                    borderColor: "divider",
                    display: "flex",
                    alignItems: "center",
                    gap: 2,
                }}
            >
                <Skeleton variant="circular" width={40} height={40} />
                <Skeleton variant="text" width="50%" height={22} />
            </Box>
        </Card>
    );
};
export default ChallengeLisingLoader;
