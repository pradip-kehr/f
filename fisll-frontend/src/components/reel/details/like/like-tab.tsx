import { useEffect, useState, } from 'react'
import { Avatar, Box, List, ListItem, ListItemAvatar, ListItemText, Typography, useTheme } from '@mui/material'
import { DEFAULT_LIMIT, formatDate, } from '@/util'
import { useGetReelLikes } from '@/services/reel'
import { ExclusiveStartKey, LikeDataType } from '@/services/reel/type'
import { LikeLoader } from './loader'
import LoadMore from '../load-more'

import Favorite from '@mui/icons-material/Favorite'

type Props = {
    reel_id?: string,
}

const LikeTab = ({ reel_id, }: Props) => {
    const theme = useTheme()
    const [exclusiveStartKey, setExclusiveStartKey] = useState<ExclusiveStartKey | null>(null);
    const [search] = useState("")
    const { data: userLikes, isFetching } = useGetReelLikes({ reel_id: reel_id || "", exclusive_start_key: exclusiveStartKey, pageSize: DEFAULT_LIMIT, search: search })
    const [data, setData] = useState<LikeDataType[]>([])

    useEffect(() => {
        setData((prev) => {
            return Array.from(
                new Map([...prev, ...(userLikes?.data || [])].map(item => [item.like_id, item])).values()
            )
        })

    }, [userLikes?.data])

    const handleLoadMore = () => {
        if (!userLikes || !userLikes?.exclusive_start_key || isFetching) return
        setExclusiveStartKey(userLikes?.exclusive_start_key)
    }
    return (
        <>
            {/* <Search setSearch={(e) => {
                setSearch(e);
                setExclusiveStartKey(null)
            }} /> */}
            <List>

                {data.map((like, index) => (
                    <ListItem
                        key={like?.like_id || index}
                        sx={{
                            borderRadius: 2,
                            mb: 1,
                            backgroundColor:
                                theme.palette.mode === "light" ? "rgba(0, 0, 0, 0.02)" : "rgba(255, 255, 255, 0.05)",
                            "&:hover": {
                                backgroundColor:
                                    theme.palette.mode === "light" ? "rgba(0, 0, 0, 0.04)" : "rgba(255, 255, 255, 0.08)",
                            },
                        }}
                    >
                        <ListItemAvatar>
                            <Avatar src={like?.user_profile || "./default-profile-image.png"} />
                        </ListItemAvatar>
                        <ListItemText
                            primary={
                                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                    <Typography variant="subtitle2" fontWeight={600}>
                                        {like.first_name || ""} {like.last_name || ""}
                                    </Typography>
                                    <Box
                                        sx={{
                                            width: 14,
                                            height: 14,
                                            borderRadius: "50%",
                                            backgroundColor: "#1da1f2",
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                        }}
                                    >
                                        <Typography sx={{ color: "white", fontSize: "0.5rem" }}>✓</Typography>
                                    </Box>
                                </Box>
                            }
                            secondary={
                                <Box sx={{ display: "flex", alignItems: "center", gap: 2, mt: 0.5 }}>
                                    <Typography variant="caption" color="text.secondary">
                                        {like.display_name}
                                    </Typography>
                                    {/* <Typography variant="caption" color="text.secondary"> */}
                                    {/*     {formatNumber(like.user.followers)} followers */}
                                    {/* </Typography> */}
                                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                                        <Typography variant="caption" color="text.secondary">
                                            {formatDate(like.createdAt)}
                                        </Typography>
                                    </Box>
                                </Box>
                            }
                            slotProps={{
                                secondary: {
                                    component: 'div'
                                },
                                primary: {
                                    component: "div"
                                }
                            }}
                        />
                        <Favorite sx={{ color: "#e53e3e" }} />
                    </ListItem>
                ))}
                {isFetching && [...new Array(3)].map((_, i) => {
                    return <LikeLoader key={i} />
                })}
                {!isFetching && data.length === 0 && (
                    <Typography variant="body2" sx={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
                        No likes found
                    </Typography>
                )}
            </List>
            {userLikes?.exclusive_start_key &&
                <LoadMore onClick={handleLoadMore} isLoading={isFetching} />
            }
        </>
    )
}

export default LikeTab
