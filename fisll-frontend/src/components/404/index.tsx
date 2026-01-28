import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { Box, Typography, Button, Stack, useTheme } from '@mui/material'

import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import HomeIcon from '@mui/icons-material/Home';

export default function NotFound() {
    const theme = useTheme()
    const navigate = useNavigate()
    const location = useLocation();

    const [rotate, setRotate] = useState(false)
    const from = location?.state?.from;
    
    useEffect(() => {
        const interval = setInterval(() => setRotate((prev) => !prev), 1500)
        return () => clearInterval(interval)
    }, [])

    return (
        <Box
            minHeight="100vh"
            display="flex"
            alignItems="center"
            justifyContent="center"
            sx={{
                backgroundColor: theme.palette.background.default,
                px: 3,
            }}
        >
            <Stack spacing={4} alignItems="center" textAlign="center">
                <Box
                    component="img"
                    src="/logo.png"
                    alt="404"
                    width={160}
                    height={160}
                    sx={{
                        transform: rotate ? 'rotate(2deg)' : 'rotate(-2deg)',
                        transition: 'transform 0.6s ease-in-out',
                        borderRadius: '50%',
                        boxShadow: theme.shadows[4],
                    }}
                />
                <Typography variant="h3" color="text.primary">
                    404 – Page Not Found
                </Typography>
                <Typography variant="body1" color="text.secondary" maxWidth={480}>
                    The page you're looking for might have been moved, deleted, or never existed. Let’s get you back on track.
                </Typography>
                <Box sx={{ display: 'flex', gap: 2 }}>
                    <Button
                        variant='contained'
                        component={Link}
                        to="/"
                        size="large"
                        sx={{ mt: 2 }}
                        aria-label="Return to Home"
                    >
                        <HomeIcon sx={{ mr: 1 }} />
                        Return to home
                    </Button>
                    <Button
                        onClick={() => navigate((from ? from : -1))}
                        variant="contained"
                        color="primary"
                        size="large"
                        sx={{ mt: 2 }}
                    >
                        <ArrowBackIcon sx={{ mr: 1 }} /> Back
                    </Button>
                </Box>
            </Stack >
        </Box >
    )
}