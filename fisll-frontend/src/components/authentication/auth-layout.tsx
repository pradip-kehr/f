import { Navigate } from 'react-router';
import { Box, CircularProgress, Grid, Typography } from '@mui/material'
import useIsAuthorize from '@/hooks/useIsAuthorize';
import { GradientBackground } from '@/components/layout/GradientBackground'

export default function AuthLayout({ children }: { children?: React.ReactNode }) {
    const { isAuthenticated, loading } = useIsAuthorize();
    if (isAuthenticated === null || loading) return <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        height="100vh"
        width="100vw"
    >
        <CircularProgress />
    </Box>
    console.log("isAuthenticated", isAuthenticated, loading)
    if (isAuthenticated) {
        return <Navigate to={"/"} />
    }
    return (
        <Grid container sx={{ minHeight: '100vh' }}>
            <Grid size={{ md: 6 }} sx={{ display: { xs: 'none', md: 'flex', } }}>
                <GradientBackground>
                    <Box
                        sx={{
                            height: '100% !important',
                            width: '100%',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'center',
                            alignItems: 'center',
                            px: 4,
                            textAlign: 'center',
                        }}
                    >
                        <Box mb={4}>
                            <img
                                src="/logo.png"
                                alt="FISLL Arena Logo"
                                style={{ maxWidth: '200px', height: 'auto' }}
                            />
                        </Box>
                        <Typography variant="h4" fontWeight={700} color="white" gutterBottom>
                            FISLL Arena
                        </Typography>
                        <Typography variant="h6" fontWeight={500} color="white" gutterBottom>
                            Build Character. Impact the World.
                        </Typography>
                        <Typography variant="body1" color="white">
                            Powered by NBA legend Allan Houston,<br />
                            FISLL Arena helps you.
                        </Typography>
                    </Box>
                </GradientBackground>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
                <Box
                    component="main"
                    sx={{
                        boxSizing: 'border-box',
                        bgcolor: 'background.default',
                        overflowX: 'hidden',
                        height: '100vh',
                    }}
                >
                    {children}
                </Box>
            </Grid>
        </Grid>
    )
}
