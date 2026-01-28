
import type React from "react"
import { useState, useEffect } from "react"
import {
    Box,
    Typography,
    Button,
    Container,
    Card,
    CardContent,
    useTheme,
    alpha,
    Fade,
    Zoom,
    Slide,
    IconButton,
    Tooltip,
} from "@mui/material"
import LockIcon from '@mui/icons-material/Lock';
import ShieldIcon from '@mui/icons-material/Shield';
import KeyIcon from '@mui/icons-material/Key';
import VpnKeyIcon from '@mui/icons-material/VpnKey';
import SecurityIcon from '@mui/icons-material/Security';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import WarningIcon from '@mui/icons-material/Warning';
import HomeIcon from '@mui/icons-material/Home';
import HelpIcon from '@mui/icons-material/Help';
import { useNavigate } from "react-router";

interface UnauthorizedPageProps {
    onGoHome?: () => void
    onContactSupport?: () => void
    onRetry?: () => void
    errorCode?: string
    message?: string
}

export const UnauthorizedPage: React.FC<UnauthorizedPageProps> = ({
    onGoHome,
    onContactSupport,
    // onRetry,
    errorCode = "403",
    message = "You don't have permission to access this resource",
}) => {
    const theme = useTheme()
    const [mounted, setMounted] = useState(false)
    const [floatingIcons, setFloatingIcons] = useState<Array<{ id: number; icon: React.ReactElement; delay: number }>>([])
    const navigate = useNavigate()
    useEffect(() => {
        setMounted(true)

        // Create floating security icons
        const icons = [
            { id: 1, icon: <LockIcon />, delay: 0 },
            { id: 2, icon: <ShieldIcon />, delay: 0.5 },
            { id: 3, icon: <KeyIcon />, delay: 1 },
            { id: 4, icon: <VpnKeyIcon />, delay: 1.5 },
            { id: 5, icon: <SecurityIcon />, delay: 2 },
            { id: 6, icon: <AdminPanelSettingsIcon />, delay: 2.5 },
        ]
        setFloatingIcons(icons)
    }, [])


    const handleGoHome = () => {
        if (onGoHome) {
            onGoHome?.();
        } else {
            navigate("/");
        }
    }

    const handleContactSupport = () => {
        onContactSupport?.();
    }

    // const handleRetry = () => {
    //     onRetry?.();
    // }

    return (
        <Box
            sx={{
                minHeight: "100vh",
                background:
                    theme.palette.mode === "light"
                        ? "linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
                        : "linear-gradient(135deg, #2D1B69 0%, #11998e 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                position: "relative",
                overflow: "hidden",
                "&::before": {
                    content: '""',
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: `
            radial-gradient(circle at 20% 20%, ${alpha("#ffffff", 0.1)} 0%, transparent 50%),
            radial-gradient(circle at 80% 80%, ${alpha("#ffffff", 0.1)} 0%, transparent 50%),
            radial-gradient(circle at 40% 60%, ${alpha("#ffffff", 0.05)} 0%, transparent 50%)
          `,
                    animation: "backgroundPulse 8s infinite alternate",
                    "@keyframes backgroundPulse": {
                        "0%": { opacity: 0.3 },
                        "100%": { opacity: 0.7 },
                    },
                },
            }}
        >
            {/* Floating Security Icons */}
            {floatingIcons.map((item) => (
                <Box
                    key={item.id}
                    sx={{
                        position: "absolute",
                        color: alpha("#ffffff", 0.1),
                        fontSize: "3rem",
                        animation: `float-${item.id} 6s infinite ease-in-out`,
                        animationDelay: `${item.delay}s`,
                        [`@keyframes float-${item.id}`]: {
                            "0%, 100%": {
                                transform: `translate(${Math.random() * 100}vw, ${Math.random() * 100}vh) rotate(0deg)`,
                            },
                            "50%": {
                                transform: `translate(${Math.random() * 100}vw, ${Math.random() * 100}vh) rotate(180deg)`,
                            },
                        },
                    }}
                >
                    {item.icon}
                </Box>
            ))}

            {/* Animated Grid Pattern */}
            <Box
                sx={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundImage: `
            linear-gradient(${alpha("#ffffff", 0.05)} 1px, transparent 1px),
            linear-gradient(90deg, ${alpha("#ffffff", 0.05)} 1px, transparent 1px)
          `,
                    backgroundSize: "50px 50px",
                    animation: "gridMove 20s infinite linear",
                    "@keyframes gridMove": {
                        "0%": { transform: "translate(0, 0)" },
                        "100%": { transform: "translate(50px, 50px)" },
                    },
                }}
            />

            <Container maxWidth="md">
                <Fade in={mounted} timeout={800}>
                    <Card
                        sx={{
                            borderRadius: 6,
                            overflow: "hidden",
                            backgroundColor: alpha(theme.palette.background.paper, 0.95),
                            backdropFilter: "blur(20px)",
                            border: `1px solid ${alpha("#ffffff", 0.2)}`,
                            boxShadow: "0 20px 60px rgba(0, 0, 0, 0.3)",
                            position: "relative",
                        }}
                    >
                        {/* Animated Top Border */}
                        <Box
                            sx={{
                                height: 4,
                                background: "linear-gradient(90deg, #ff6b6b, #4ecdc4, #45b7d1, #96ceb4, #feca57)",
                                backgroundSize: "300% 100%",
                                animation: "gradientShift 3s infinite",
                                "@keyframes gradientShift": {
                                    "0%": { backgroundPosition: "0% 50%" },
                                    "50%": { backgroundPosition: "100% 50%" },
                                    "100%": { backgroundPosition: "0% 50%" },
                                },
                            }}
                        />

                        <CardContent sx={{ p: 6, textAlign: "center", position: "relative" }}>
                            {/* Main Lock Icon with Animation */}
                            <Zoom in={mounted} timeout={1000}>
                                <Box
                                    sx={{
                                        position: "relative",
                                        display: "inline-block",
                                        mb: 4,
                                    }}
                                >
                                    <Box
                                        sx={{
                                            width: 120,
                                            height: 120,
                                            borderRadius: "50%",
                                            background: `linear-gradient(135deg, ${theme.palette.error.main} 0%, ${theme.palette.error.dark} 100%)`,
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            position: "relative",
                                            animation: "pulse 2s infinite",
                                            boxShadow: `0 0 0 0 ${alpha(theme.palette.error.main, 0.7)}`,
                                            "@keyframes pulse": {
                                                "0%": {
                                                    transform: "scale(0.95)",
                                                    boxShadow: `0 0 0 0 ${alpha(theme.palette.error.main, 0.7)}`,
                                                },
                                                "70%": {
                                                    transform: "scale(1)",
                                                    boxShadow: `0 0 0 20px ${alpha(theme.palette.error.main, 0)}`,
                                                },
                                                "100%": {
                                                    transform: "scale(0.95)",
                                                    boxShadow: `0 0 0 0 ${alpha(theme.palette.error.main, 0)}`,
                                                },
                                            },
                                        }}
                                    >
                                        <LockIcon sx={{ fontSize: "3rem", color: "#ffffff" }} />
                                    </Box>

                                    {/* Rotating Warning Icons */}
                                    {[0, 1, 2, 3].map((index) => (
                                        <Box
                                            key={index}
                                            sx={{
                                                position: "absolute",
                                                top: "50%",
                                                left: "50%",
                                                width: 24,
                                                height: 24,
                                                color: theme.palette.warning.main,
                                                animation: `orbit-${index} 4s infinite linear`,
                                                [`@keyframes orbit-${index}`]: {
                                                    "0%": {
                                                        transform: `translate(-50%, -50%) rotate(${index * 90}deg) translateX(80px) rotate(-${index * 90}deg)`,
                                                    },
                                                    "100%": {
                                                        transform: `translate(-50%, -50%) rotate(${index * 90 + 360}deg) translateX(80px) rotate(-${index * 90 + 360}deg)`,
                                                    },
                                                },
                                            }}
                                        >
                                            <WarningIcon />
                                        </Box>
                                    ))}
                                </Box>
                            </Zoom>

                            {/* Error Code */}
                            <Slide direction="up" in={mounted} timeout={1200}>
                                <Typography
                                    variant="h1"
                                    sx={{
                                        fontSize: { xs: "4rem", md: "6rem" },
                                        fontWeight: 800,
                                        background: `linear-gradient(135deg, ${theme.palette.error.main} 0%, ${theme.palette.error.dark} 100%)`,
                                        backgroundClip: "text",
                                        WebkitBackgroundClip: "text",
                                        WebkitTextFillColor: "transparent",
                                        mb: 2,
                                        textShadow: "0 4px 20px rgba(0, 0, 0, 0.1)",
                                        animation: "textGlow 3s infinite alternate",
                                        "@keyframes textGlow": {
                                            "0%": { filter: "brightness(1)" },
                                            "100%": { filter: "brightness(1.2)" },
                                        },
                                    }}
                                >
                                    {errorCode}
                                </Typography>
                            </Slide>

                            {/* Main Title */}
                            <Slide direction="up" in={mounted} timeout={1400}>
                                <Typography
                                    variant="h2"
                                    sx={{
                                        fontSize: { xs: "1.5rem", md: "2rem" },
                                        fontWeight: 700,
                                        color: theme.palette.text.primary,
                                        mb: 2,
                                    }}
                                >
                                    Access Denied
                                </Typography>
                            </Slide>

                            {/* Description */}
                            <Slide direction="up" in={mounted} timeout={1600}>
                                <Typography
                                    variant="body1"
                                    sx={{
                                        color: theme.palette.text.secondary,
                                        mb: 4,
                                        maxWidth: 500,
                                        mx: "auto",
                                        lineHeight: 1.6,
                                    }}
                                >
                                    {message}. Please contact your administrator or try logging in with appropriate credentials.
                                </Typography>
                            </Slide>

                            {/* Interactive Elements */}
                            <Slide direction="up" in={mounted} timeout={1800}>
                                <Box sx={{ mb: 4 }}>
                                    <Box
                                        sx={{
                                            display: "flex",
                                            flexWrap: "wrap",
                                            gap: 2,
                                            justifyContent: "center",
                                            mb: 3,
                                        }}
                                    >
                                        <Button
                                            variant="contained"
                                            startIcon={<HomeIcon />}
                                            onClick={handleGoHome}
                                            sx={{
                                                borderRadius: 3,
                                                px: 3,
                                                py: 1.5,
                                                textTransform: "none",
                                                fontWeight: 600,
                                                background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
                                                boxShadow: `0 4px 20px ${alpha(theme.palette.primary.main, 0.3)}`,
                                                transition: "all 0.3s ease-in-out",
                                                "&:hover": {
                                                    transform: "translateY(-2px)",
                                                    boxShadow: `0 8px 30px ${alpha(theme.palette.primary.main, 0.4)}`,
                                                },
                                            }}
                                        >
                                            Go Home
                                        </Button>
                                        {/* <Button */}
                                        {/*     variant="outlined" */}
                                        {/*     startIcon={<RefreshIcon />} */}
                                        {/*     onClick={handleRetry} */}
                                        {/*     sx={{ */}
                                        {/*         borderRadius: 3, */}
                                        {/*         px: 3, */}
                                        {/*         py: 1.5, */}
                                        {/*         textTransform: "none", */}
                                        {/*         fontWeight: 600, */}
                                        {/*         borderColor: theme.palette.secondary.main, */}
                                        {/*         color: theme.palette.secondary.main, */}
                                        {/*         transition: "all 0.3s ease-in-out", */}
                                        {/*         "&:hover": { */}
                                        {/*             transform: "translateY(-2px)", */}
                                        {/*             backgroundColor: alpha(theme.palette.secondary.main, 0.1), */}
                                        {/*             boxShadow: `0 4px 20px ${alpha(theme.palette.secondary.main, 0.2)}`, */}
                                        {/*         }, */}
                                        {/*     }} */}
                                        {/* > */}
                                        {/*     Try Again */}
                                        {/* </Button> */}
                                    </Box>

                                    {/* Quick Actions */}
                                    <Box sx={{ display: "flex", justifyContent: "center", gap: 1 }}>
                                        <Tooltip title="Contact Support">
                                            <IconButton
                                                onClick={handleContactSupport}
                                                sx={{
                                                    backgroundColor: alpha(theme.palette.info.main, 0.1),
                                                    color: theme.palette.info.main,
                                                    border: `1px solid ${alpha(theme.palette.info.main, 0.3)}`,
                                                    transition: "all 0.3s ease-in-out",
                                                    "&:hover": {
                                                        backgroundColor: alpha(theme.palette.info.main, 0.2),
                                                        transform: "scale(1.1) rotate(5deg)",
                                                        boxShadow: `0 4px 15px ${alpha(theme.palette.info.main, 0.3)}`,
                                                    },
                                                }}
                                            >
                                                <HelpIcon />
                                            </IconButton>
                                        </Tooltip>

                                        <Tooltip title="Security Info">
                                            <IconButton
                                                sx={{
                                                    backgroundColor: alpha(theme.palette.warning.main, 0.1),
                                                    color: theme.palette.warning.main,
                                                    border: `1px solid ${alpha(theme.palette.warning.main, 0.3)}`,
                                                    transition: "all 0.3s ease-in-out",
                                                    "&:hover": {
                                                        backgroundColor: alpha(theme.palette.warning.main, 0.2),
                                                        transform: "scale(1.1) rotate(-5deg)",
                                                        boxShadow: `0 4px 15px ${alpha(theme.palette.warning.main, 0.3)}`,
                                                    },
                                                }}
                                            >
                                                <SecurityIcon />
                                            </IconButton>
                                        </Tooltip>
                                    </Box>
                                </Box>
                            </Slide>

                            {/* Footer Info */}
                            <Fade in={mounted} timeout={2000}>
                                <Box
                                    sx={{
                                        pt: 3,
                                        borderTop: `1px solid ${alpha(theme.palette.text.secondary, 0.1)}`,
                                    }}
                                >
                                    <Typography variant="caption" color="text.secondary">
                                        If you believe this is an error, please contact your system administrator
                                    </Typography>
                                </Box>
                            </Fade>
                        </CardContent>

                        {/* Animated Bottom Accent */}
                        <Box
                            sx={{
                                height: 2,
                                background: `linear-gradient(90deg, ${theme.palette.error.main}, ${theme.palette.warning.main}, ${theme.palette.error.main})`,
                                backgroundSize: "200% 100%",
                                animation: "bottomAccent 4s infinite",
                                "@keyframes bottomAccent": {
                                    "0%": { backgroundPosition: "0% 50%" },
                                    "50%": { backgroundPosition: "100% 50%" },
                                    "100%": { backgroundPosition: "0% 50%" },
                                },
                            }}
                        />
                    </Card>
                </Fade>
            </Container>

            {/* Floating Particles */}
            {[...Array(20)].map((_, index) => (
                <Box
                    key={index}
                    sx={{
                        position: "absolute",
                        width: Math.random() * 4 + 2,
                        height: Math.random() * 4 + 2,
                        backgroundColor: alpha("#ffffff", 0.3),
                        borderRadius: "50%",
                        animation: `particle-${index} ${Math.random() * 10 + 10}s infinite linear`,
                        [`@keyframes particle-${index}`]: {
                            "0%": {
                                transform: `translate(${Math.random() * 100}vw, 100vh) scale(0)`,
                                opacity: 0,
                            },
                            "10%": {
                                opacity: 1,
                                transform: `translate(${Math.random() * 100}vw, 90vh) scale(1)`,
                            },
                            "90%": {
                                opacity: 1,
                                transform: `translate(${Math.random() * 100}vw, 10vh) scale(1)`,
                            },
                            "100%": {
                                transform: `translate(${Math.random() * 100}vw, -10vh) scale(0)`,
                                opacity: 0,
                            },
                        },
                    }}
                />
            ))}
        </Box>
    )
}
