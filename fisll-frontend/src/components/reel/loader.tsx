import {
    Box,
    Card,
    CardContent,
    Skeleton,
    useTheme,
    Grid,
    Avatar,
} from '@mui/material';

type SkeletonReelCardProps = {
    count?: number;
};

const ReelLoader = ({ count = 1 }: SkeletonReelCardProps) => {
    const theme = useTheme();

    return (
        <>
            {Array.from({ length: count }).map((_, index) => (
                <Grid size={{ xs: 10, sm: 5, md: 3, lg: 2 }} key={`skeleton-${index}`}>
                    <Card
                        sx={{
                            borderRadius: 3,
                            overflow: 'hidden',
                            background: theme.palette.mode === 'light'
                                ? 'rgba(255,255,255,0.9)'
                                : 'rgba(30,41,59,0.9)',
                            backdropFilter: 'blur(20px)',
                            border: `1px solid ${theme.palette.mode === 'light'
                                ? 'rgba(0,0,0,0.05)'
                                : 'rgba(255,255,255,0.1)'
                                }`,
                        }}
                    >
                        {/* Thumbnail Skeleton */}
                        <Box
                            sx={{
                                position: 'relative',
                                aspectRatio: '16/16',
                                width: '100%',
                                backgroundColor: 'rgba(0,0,0,0.05)',
                            }}
                        >
                            <Skeleton
                                variant="rectangular"
                                width="100%"
                                height="100%"
                                animation="wave"
                            />
                        </Box>

                        <CardContent sx={{ p: 2 }}>
                            {/* Title */}
                            <Skeleton variant="text" width="80%" height={24} sx={{ mb: 1 }} />

                            {/* Creator Info */}
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                                <Skeleton variant="circular">
                                    <Avatar sx={{ width: 24, height: 24 }} />
                                </Skeleton>
                                <Skeleton variant="text" width={60} height={16} />
                            </Box>

                            {/* Stats */}
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                                {Array.from({ length: 3 }).map((__, i) => (
                                    <Skeleton key={i} variant="text" width={40} height={16} />
                                ))}
                            </Box>

                            {/* Tags */}
                            <Box sx={{ display: 'flex', gap: 0.5 }}>
                                <Skeleton variant="rounded" height={20} width={50} />
                                <Skeleton variant="rounded" height={20} width={40} />
                            </Box>
                        </CardContent>
                    </Card>
                </Grid>
            ))}
        </>
    );
};

export default ReelLoader;