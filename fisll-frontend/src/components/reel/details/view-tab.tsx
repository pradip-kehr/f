import { useGetReelViews } from '@/services/reel';
import { theme } from '@/theme';
import { formatDate } from '@/util';
import { Avatar, Box, Card, Typography } from '@mui/material';
type Props = {
    reel_id: string,
}
const ViewTab = ({ reel_id }: Props) => {
    const { data } = useGetReelViews({ id: reel_id })
    return (
        <>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
                {data?.data?.map((viewitem, index) => (
                    <Card
                        key={index}
                        sx={{
                            p: 0,
                            backgroundColor:
                                theme.palette.mode === "light" ? "rgba(0, 0, 0, 0.02)" : "rgba(255, 255, 255, 0.05)",
                            // border: comment.reported ? "1px solid #f44336" : "none",
                            boxShadow: "none",
                            borderRadius: 2,
                            overflow: "hidden",
                        }}
                        onClick={(e) => {
                            e.stopPropagation()
                        }}
                    >
                        <Box sx={{ p: 2 }}>
                            <Box sx={{ display: "flex", gap: 2 }}>
                                <Avatar src={viewitem.user.profile_url || "/default-profile-image.png"} sx={{ width: 40, height: 40 }} />
                                <Box sx={{ flex: 1 }} >
                                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1, mb: 1 }}>
                                        <Box>
                                            <Typography variant="subtitle2" fontWeight={600}>
                                                {viewitem.user.first_name || ""} {viewitem.user.last_name || ""}
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary">
                                                {viewitem.user?.display_name}
                                            </Typography>
                                        </Box>
                                        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                            <Typography variant="caption" color="text.secondary">
                                                {formatDate(viewitem.createdAt)}
                                            </Typography>
                                        </Box>
                                    </Box>
                                </Box>
                            </Box>
                        </Box>
                    </Card>
                ))}
            </Box>
        </>
    )
}

export default ViewTab;
