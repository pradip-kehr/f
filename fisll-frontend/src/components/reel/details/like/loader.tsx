import { Box, IconButton, Skeleton, Stack } from "@mui/material";
import Favorite from "@mui/icons-material/Favorite";
export const LikeLoader = () => {
    return (
        <Box
            sx={{
                bgcolor: 'background.paper',
                p: 2,
                borderRadius: 3,
                display: 'flex',
                alignItems: 'flex-start',
                gap: 2,
                boxShadow: 0,
                maxWidth: "100%",
            }}
        >
            <Skeleton variant="circular" width={40} height={40} />
            <Box flex={1}>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                    <Stack spacing={0.5}>
                        <Skeleton variant="text" width={100} height={20} />
                        <Skeleton variant="text" width={60} height={16} />
                    </Stack>
                    <IconButton disabled size="small">
                        <Favorite fontSize="small" />
                    </IconButton>
                </Stack>
            </Box>
        </Box>
    );
};
