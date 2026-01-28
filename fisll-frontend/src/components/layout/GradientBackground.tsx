import type React from "react"
import { Box, type BoxProps } from "@mui/material"

interface GradientBackgroundProps extends BoxProps {
    children: React.ReactNode
    variant?: "primary" | "secondary"
}

export const GradientBackground: React.FC<GradientBackgroundProps> = ({ children, variant = "primary", ...props }) => {
    const gradients = {
        primary: "linear-gradient(135deg, #1e40af 0%, #06b6d4 100%)",
        secondary: "linear-gradient(135deg, #3b82f6 0%, #67e8f9 100%)",
    }

    return (
        <Box
            sx={{
                background: gradients[variant],
                minHeight: "100vh",
                width: "100%",
                position: "relative",
                overflow: "hidden",
                "&::before": {
                    content: '""',
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background:
                        "radial-gradient(circle at 20% 80%, rgba(120, 119, 198, 0.3) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(255, 255, 255, 0.1) 0%, transparent 50%)",
                    pointerEvents: "none",
                },
            }}
            {...props}
        >
            {children}
        </Box >
    )
}
