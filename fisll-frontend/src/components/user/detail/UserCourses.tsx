import { useUserCourseActivities } from "@/services/challenges"
import { CourseDataActivity } from "@/services/challenges/type"
import { UserDataType } from "@/services/user/types"
import { useNavigate } from "react-router"
import { Box, Card, CardContent, Grid, Skeleton, Stack, Typography } from "@mui/material"

const UserCourses = ({ user }: { user?: UserDataType }) => {
    const navigate = useNavigate();
    const { data: userCourses, isPending } = useUserCourseActivities(user?.id)
    
    return (
        <Grid container spacing={3} sx={{ overflow: "auto", height: "calc(100vh - 200px)" }} >
            {!isPending && userCourses?.data?.map((activity: CourseDataActivity) => (
                <Grid size={{ xs: 12, sm: 6, lg: 4 }} key={activity.id}>
                    <Card
                        sx={{
                            height: "100%",
                            borderRadius: 3,
                            overflow: "hidden",
                            transition: "all 0.3s ease",
                            cursor: "pointer",
                            "&:hover": {
                                transform: "translateY(-8px)",
                                boxShadow: "0 20px 60px rgba(0, 0, 0, 0.15)",
                            },
                        }}
                        onClick={() => {
                            navigate(`/games/${activity.id}`)
                        }}
                    >
                        <Box sx={{ position: "relative", height: 200, overflow: "hidden" }}>
                            <img
                                src={activity.thumbnail || "/placeholder.svg"}
                                alt={activity.title}
                                style={{
                                    width: "100%",
                                    height: "100%",
                                    objectFit: "cover",
                                    transition: "transform 0.3s ease",
                                }}
                            />

                        </Box>
                        <CardContent sx={{ p: 3 }}>
                            <Typography variant="body1" sx={{ fontWeight: 600, mb: 3 }}>
                                {activity.title}
                            </Typography>
                            <Typography variant="body2" sx={{ mb: 3 }}>
                                {activity.description}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
            ))}
            {userCourses?.data?.length === 0 &&
                <Grid size={{ xs: 12, sm: 12, lg: 12 }}>
                    <Typography variant="body2" sx={{ textAlign: "center", mt: 3 }}>
                        No Data Found
                    </Typography>
                </Grid>
            }
            {isPending &&
                <Grid container spacing={2} sx={{ width: "100%" }}>
                    {Array.from({ length: 3 }).map((_, i) => (
                        <Grid size={{ xs: 12, sm: 6, md: 4 }} key={i}>
                            <Card>
                                <Skeleton variant="rectangular" height={200} animation="wave" />
                                <CardContent>
                                    <Skeleton variant="text" height={28} width="80%" animation="wave" />
                                    <Skeleton variant="text" height={18} width="60%" animation="wave" />
                                    <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                                        <Skeleton variant="circular" width={32} height={32} animation="wave" />
                                        <Skeleton variant="circular" width={32} height={32} animation="wave" />
                                        <Skeleton variant="rectangular" width={80} height={28} animation="wave" />
                                    </Stack>
                                </CardContent>
                            </Card>
                        </Grid>
                    ))}
                </Grid>
            }
        </Grid>
    )
}

export default UserCourses;
