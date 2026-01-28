import {
    Box,
    Skeleton,
    Grid,
    Avatar,
    Typography,
    Tabs,
    Tab,
    Paper
} from '@mui/material'

const ReelSkeleton= () => {
    return (
        <Grid container spacing={2}>
            {/* Left Video Preview Area */}
            <Grid size={{ xs: 12, md: 4 }}>
                <Box sx={{ position: 'relative', width: '100%', aspectRatio: '9/16', borderRadius: 2, overflow: 'hidden' }}>
                    <Skeleton variant="rectangular" width="100%" height="100%" />
                    <Box sx={{ position: 'absolute', top: 8, left: 8 }}>
                        <Skeleton variant="text" width={50} height={24} />
                    </Box>
                    <Box sx={{ position: 'absolute', bottom: 8, right: 8 }}>
                        <Skeleton variant="text" width={40} height={20} />
                    </Box>
                </Box>
                <Box sx={{ mt: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Skeleton variant="circular">
                        <Avatar />
                    </Skeleton>
                    <Box>
                        <Skeleton variant="text" width={120} height={20} />
                        <Skeleton variant="text" width={80} height={16} />
                    </Box>
                </Box>
            </Grid>

            {/* Right Tabs and Comment Section */}
            <Grid size={{ xs: 12, md: 8 }}>
                <Paper elevation={0} sx={{ p: 2 }}>
                    {/* Tabs */}
                    <Tabs value={0}>
                        <Tab label={<Skeleton variant="text" width={70} />} />
                        <Tab label={<Skeleton variant="text" width={70} />} />
                        <Tab label={<Skeleton variant="text" width={70} />} />
                    </Tabs>

                    {/* Search Field */}
                    <Box sx={{ mt: 2 }}>
                        <Skeleton variant="rectangular" height={40} width="100%" sx={{ borderRadius: 2 }} />
                    </Box>

                    {/* No comments text */}
                    <Box sx={{ mt: 4 }}>
                        <Typography variant="body2" sx={{ textAlign: 'center', color: 'text.secondary' }}>
                            <Skeleton variant="text" width={120} sx={{ mx: 'auto' }} />
                        </Typography>
                    </Box>
                </Paper>
            </Grid>
        </Grid>
    )
}

export default ReelSkeleton
