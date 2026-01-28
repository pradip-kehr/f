import type React from "react"
import { useState, useEffect } from "react"
import {
    Box,
    Typography,
    Button,
    Container,
    Fade,
    Slide,
    Zoom,
} from "@mui/material"
import { getCurrentUser, signOut } from "@aws-amplify/auth"
import { setUserDetails } from "@/store/user"
import { useAppDispatch } from "@/hooks/reduxHooks"
import { toast } from "react-toastify"
import { useNavigate } from "react-router"

import Apple from "@mui/icons-material/Apple"
import Logout from "@mui/icons-material/Logout"
import Android from "@mui/icons-material/Android"

interface DownloadButtonProps {
    platform: "android" | "ios"
    delay: number
}

const DownloadButton: React.FC<DownloadButtonProps> = ({ platform, delay }) => {
    const [isVisible, setIsVisible] = useState(false)
    const [isHovered, setIsHovered] = useState(false)

    useEffect(() => {
        const timer = setTimeout(() => setIsVisible(true), delay)
        return () => clearTimeout(timer)
    }, [delay])

    const isAndroid = platform === "android"
    const icon = isAndroid ? <Android /> : <Apple />
    const title = isAndroid ? "Get it on" : "Download on the"
    const subtitle = isAndroid ? "Google Play" : "App Store"
    const bgGradient = isAndroid
        ? "linear-gradient(135deg, #34d399 0%, #10b981 100%)"
        : "linear-gradient(135deg, #000000 0%, #374151 100%)"

    return (
        <Slide direction="up" in={isVisible} timeout={800}>
            <Button
                variant="contained"
                size="large"
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                sx={{
                    background: bgGradient,
                    color: "white",
                    borderRadius: 2,
                    px: 4,
                    py: 2,
                    minWidth: 200,
                    height: 64,
                    fontSize: "1rem",
                    fontWeight: 600,
                    textTransform: "none",
                    boxShadow: isAndroid ? "0 8px 24px rgba(52, 211, 153, 0.3)" : "0 8px 24px rgba(0, 0, 0, 0.3)",
                    transition: "all 0.3s ease-in-out",
                    "&:hover": {
                        transform: "translateY(-4px) scale(1.05)",
                        boxShadow: isAndroid ? "0 12px 32px rgba(52, 211, 153, 0.4)" : "0 12px 32px rgba(0, 0, 0, 0.4)",
                    },
                }}
                startIcon={
                    <Box
                        sx={{
                            transform: isHovered ? "rotate(360deg)" : "rotate(0deg)",
                            transition: "transform 0.6s ease-in-out",
                        }}
                    >
                        {icon}
                    </Box>
                }
            >
                <Box sx={{ textAlign: "left" }}>
                    <Typography variant="caption" display="block" sx={{ opacity: 0.9 }}>
                        {title}
                    </Typography>
                    <Typography variant="body1" fontWeight={700}>
                        {subtitle}
                    </Typography>
                </Box>
            </Button>
        </Slide>
    )
}


export const AppDownloadPage: React.FC = () => {
    const [showContent, setShowContent] = useState(false)
    const [userId, setUserId] = useState<string | null>(null);
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const checkUser = async () => {
        try {
            const userDetails = await getCurrentUser()
            setUserId(userDetails?.username || null)
        } catch (err) {
            console.warn("Error fetching current user:", err)
        }
    }
    useEffect(() => {
        checkUser();
        const timer = setTimeout(() => setShowContent(true), 300)
        return () => clearTimeout(timer)
    }, [])

    const stats = [
        { number: "1M+", label: "Downloads" },
        { number: "4.8", label: "Rating" },
        { number: "50K+", label: "Reviews" },
    ]
    const signOutHandler = () => {
        dispatch(setUserDetails({}))
        signOut().then(() => {
            navigate("/");
        }).catch((e) => {
            console.log(e)
            toast.error("Failed to signout.pease try again.");
        }).finally(() => {
        });
    }
    return (
        <>
            {userId && <Box sx={{ display: "flex", justifyContent: "flex-end", p: 2 }}>
                <Typography variant="body2" sx={{ mr: 2 }} onClick={() => signOutHandler()}>
                    <Logout sx={{ cursor: "pointer" }} titleAccess="Logout" />
                </Typography>
            </Box>}
            <Container maxWidth="lg" sx={{ py: 8, height: "100vh", display: "flex", flexDirection: "column", justifyContent: "center" }}>
                {/* Hero Section */}
                <Fade in={showContent} timeout={1000}>
                    <Box sx={{ textAlign: "center", mb: 8 }}>
                        <Box mb={4}>
                            <img
                                src="/logo.png"
                                alt="FISLL Arena Logo"
                                style={{ maxWidth: '200px', height: 'auto' }}
                            />
                        </Box>
                        <Typography
                            variant="h2"
                            component="h1"
                            fontWeight={800}
                            sx={{
                                background: "linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%)",
                                backgroundClip: "text",
                                WebkitBackgroundClip: "text",
                                WebkitTextFillColor: "transparent",
                                mb: 2,
                                fontSize: { xs: "2.5rem", md: "3.5rem" },
                            }}
                        >
                            Download FISLL Arena App
                        </Typography>

                        <Typography variant="h5" color="text.secondary" sx={{ mb: 4, maxWidth: 600, mx: "auto" }}>
                            To experience the excitement of FISLL Arena on your mobile device. Download now to join our vibrant community, track your progress, and stay updated—available for both Android and iOS.
                        </Typography>
                        {/* Stats */}
                        <Box sx={{ display: "flex", justifyContent: "center", gap: 4, mb: 6, flexWrap: "wrap" }}>
                            {stats.map((stat, index) => (
                                <Zoom in={showContent} timeout={1000} style={{ transitionDelay: `${index * 200}ms` }} key={stat.label}>
                                    <Box sx={{ textAlign: "center" }}>
                                        <Typography variant="h4" fontWeight={700} color="primary">
                                            {stat.number}
                                        </Typography>
                                        <Typography variant="body2" color="text.secondary">
                                            {stat.label}
                                        </Typography>
                                    </Box>
                                </Zoom>
                            ))}
                        </Box>

                        {/* Download Buttons */}
                        <Box sx={{ display: "flex", gap: 3, justifyContent: "center", flexWrap: "wrap", mb: 8 }}>
                            <DownloadButton platform="android" delay={800} />
                            <DownloadButton platform="ios" delay={1000} />
                        </Box>
                    </Box>
                </Fade>
            </Container>
        </>
    )
}
