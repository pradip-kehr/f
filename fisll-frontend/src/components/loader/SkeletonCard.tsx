import type React from "react"
import { Card, CardContent, Skeleton, Box } from "@mui/material"

interface SkeletonCardProps {
    variant?: "stats" | "chart" | "list" | "profile"
    height?: number
}

export const SkeletonCard: React.FC<SkeletonCardProps> = ({ variant = "stats", height = 200 }) => {
    const renderContent = () => {
        switch (variant) {
            case "stats":
                return (
                    <>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 2 }}>
                            <Skeleton variant="circular" width={32} height={32} />
                            <Skeleton variant="text" width={80} height={24} />
                        </Box>
                        <Skeleton variant="text" width="100%" height={16} sx={{ mb: 1 }} />
                        <Skeleton variant="text" width="70%" height={14} />
                    </>
                )

            case "chart":
                return (
                    <>
                        <Skeleton variant="text" width={150} height={24} sx={{ mb: 3 }} />
                        <Box sx={{ height: height - 100 }}>
                            <Skeleton variant="rectangular" width="100%" height="100%" />
                        </Box>
                    </>
                )

            case "list":
                return (
                    <>
                        <Skeleton variant="text" width={120} height={24} sx={{ mb: 2 }} />
                        {[...Array(4)].map((_, index) => (
                            <Box key={index} sx={{ mb: 2, pb: 2, borderBottom: "1px solid #eee" }}>
                                <Skeleton variant="text" width="90%" height={16} sx={{ mb: 1 }} />
                                <Skeleton variant="text" width="60%" height={14} />
                            </Box>
                        ))}
                    </>
                )

            case "profile":
                return (
                    <>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 3 }}>
                            <Skeleton variant="circular" width={48} height={48} />
                            <Box>
                                <Skeleton variant="text" width={120} height={20} sx={{ mb: 1 }} />
                                <Skeleton variant="text" width={80} height={16} />
                            </Box>
                        </Box>
                        <Skeleton variant="text" width="100%" height={16} sx={{ mb: 1 }} />
                        <Skeleton variant="text" width="80%" height={16} sx={{ mb: 1 }} />
                        <Skeleton variant="text" width="60%" height={16} />
                    </>
                )

            default:
                return <Skeleton variant="rectangular" width="100%" height={height} />
        }
    }

    return (
        <Card sx={{ borderRadius: 3, height: height }}>
            <CardContent sx={{ p: 3 }}>{renderContent()}</CardContent>
        </Card>
    )
}
