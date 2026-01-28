

import type React from "react"
import { Avatar, Box, Typography, useTheme } from "@mui/material"

interface LogoProps {
    size?: "small" | "medium" | "large"
    showText?: boolean
    textVariant?: "full" | "short"
    onClick?: () => void
}

export const Logo: React.FC<LogoProps> = ({ size = "medium", showText = true, onClick }) => {
    const theme = useTheme()

    const sizes = {
        small: { width: 28, height: 28, fontSize: "0.7rem" },
        medium: { width: 36, height: 36, fontSize: "0.8rem" },
        large: { width: 48, height: 48, fontSize: "1rem" },
    }

    const textSizes = {
        small: "1rem",
        medium: "1.25rem",
        large: "1.5rem",
    }

    return (
        <Box
            sx={{
                display: "flex",
                alignItems: "center",
                gap: 1.5,
                cursor: onClick ? "pointer" : "default",
            }}
            onClick={onClick}
        >
            {/* Logo Icon */}
            <Box
                sx={{
                    width: sizes[size].width,
                    height: sizes[size].height,
                    background: "linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%)",
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    position: "relative",
                    boxShadow: "0 4px 12px rgba(59, 130, 246, 0.3)",
                    transition: "all 0.3s ease-in-out",
                    "&:hover": onClick
                        ? {
                            transform: "scale(1.05) rotate(5deg)",
                            boxShadow: "0 6px 16px rgba(59, 130, 246, 0.4)",
                        }
                        : {},
                    "&::before": {
                        content: '""',
                        position: "absolute",
                        width: "60%",
                        height: "60%",
                        background: "rgba(255, 255, 255, 0.2)",
                        borderRadius: "50%",
                        top: "20%",
                        left: "20%",
                    },
                }}
            >
                <Avatar
                    src={"/logo.png"}
                    sx={{
                        width: "100%",
                        height: "100%",
                    }}
                >
                    FS
                </Avatar>
            </Box>

            {/* Logo Text */}
            {showText && (
                <Typography
                    variant="h6"
                    sx={{
                        fontWeight: 600,
                        fontSize: textSizes[size],
                        background:
                            theme.palette.mode === "light"
                                ? "linear-gradient(135deg,rgb(4, 4, 4) 0%, #0891b2 100%)"
                                : "linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%)",
                        backgroundClip: "text",
                        WebkitBackgroundClip: "text",
                        WebkitTextFillColor: "transparent",
                        transition: "all 0.2s ease-in-out",
                        "&:hover": onClick
                            ? {
                                transform: "translateX(2px)",
                            }
                            : {},
                    }}
                >
                    {/* {textVariant === "full" ? : "IQ"} */}
                    {__APP_NAME__}
                </Typography>
            )}
        </Box>
    )
}
