import { Card, Grid, Skeleton, alpha, useTheme } from '@mui/material';
export const CohortGroupForumsSkeleton = ({ count = 6 }) => {
    const theme = useTheme();
    return (
        <>
            {Array.from({ length: count }).map((_, index) => (
                <Grid size={{ xs: 12, md: 6, lg: 4 }} mb={1} key={`skeleton-${index}`}>
                    <Card
                        sx={{
                            borderRadius: 3,
                            overflow: "hidden",
                            p: 2,
                            display: "flex",
                            alignItems: "left",
                            flexDirection: "column",
                            border: `1px solid ${alpha(theme.palette.grey[300], 0.5)}`,
                        }}
                    >
                        <Skeleton
                            variant="circular"
                            sx={{
                                width: 85,
                                height: 85,
                                mb: 2,
                                backgroundColor: alpha(theme.palette.grey[300], 0.5),
                            }}
                        />
                        <Skeleton
                            variant="text"
                            sx={{
                                width: "60%",
                                height: 28,
                                mb: 1,
                                backgroundColor: alpha(theme.palette.grey[300], 0.5),
                            }}
                        />
                        <Skeleton
                            variant="text"
                            sx={{
                                width: "80%",
                                height: 22,
                                mb: 2,
                                backgroundColor: alpha(theme.palette.grey[300], 0.5),
                            }}
                        />
                    </Card>
                </Grid>
            ))}
        </>
    );
};