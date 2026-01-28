import { useState } from "react"
import {
    Box,
    Tabs,
    Tab,
    useTheme,
} from "@mui/material"
import UserProfileHeader from "./header"
import { Navigate, useParams } from "react-router"
import Profile from "./profile"
import Activity from "./activity"
import LoaderUserDetailPage from "./loader"
import { useUserDetailsById } from "@/services/user"
// import UserChatUsers  from "./chatDetails"
import UserUploadedChallenges from "./UserUploadedChallenges"
import UserUploadedReels from "./UserUploadedReels"
import UserCourses from "./UserCourses"
import UserXpPoints from "./UserXpPoints"
import UserFriendList from "./UserFriendList"
import UserBadges from "./UserBadges"
import MultipleSession from "./multipleSession"

// import Chat from "@mui/icons-material/Chat"
import Bolt from "@mui/icons-material/Bolt"
import Stars from "@mui/icons-material/Stars"
import Login from "@mui/icons-material/Login"
import Person from "@mui/icons-material/Person"
import School from "@mui/icons-material/School"
import History from "@mui/icons-material/History"
import Theaters from "@mui/icons-material/Theaters"
import EmojiEvents from "@mui/icons-material/EmojiEvents"
import Diversity3Icon from '@mui/icons-material/Diversity3';
import WorkspacePremium from "@mui/icons-material/WorkspacePremium"
import UserSubTitles from "./UserSubtitles"

export const UserDetailPage = () => {
    const theme = useTheme()

    const [currentTab, setCurrentTab] = useState(0)

    const params = useParams();
    const { data: user, isPending } = useUserDetailsById(params?.id);
    
    if (isPending) {
        return <LoaderUserDetailPage />
    }
    
    if (!!user && !user?.id) return <Navigate to={"/404"} state={{ from: "/users" }} />

    return (
        <Box sx={{ /* minHeight: "100vh",  */backgroundColor: theme.palette.mode === "light" ? "#f9fafb" : "#0f172a" }}>
            {/* Header */}
            <Box
                sx={{
                    // position: "sticky",
                    top: 0,
                    zIndex: 10,
                    backgroundColor: theme.palette.mode === "light" ? "#ffffff" : "#1e293b",
                    borderBottom: `1px solid ${theme.palette.mode === "light" ? "#e5e7eb" : "#334155"}`,
                    backdropFilter: "blur(10px)",
                }}
            >

                <UserProfileHeader user={user} />
                {/* Tabs */}
                <Box sx={{ px: 3, pb: 0 }}>
                    <Tabs
                        value={currentTab}
                        onChange={(_, newValue) => setCurrentTab(newValue)}
                        sx={{
                            borderRadius: "12px 12px 0 0",
                            "& .MuiTabs-flexContainer": {
                                gap: 1,
                                p: 1,
                                overflow: "auto",
                            },
                            "& .MuiTab-root": {
                                minHeight: 48,
                                textTransform: "none",
                                fontWeight: 500,
                                borderRadius: 2,
                                color: theme.palette.text.secondary,
                                transition: "all 0.2s ease-in-out",
                                "&:hover": {
                                    backgroundColor:
                                        theme.palette.mode === "light" ? "rgba(59, 130, 246, 0.08)" : "rgba(255, 255, 255, 0.05)",
                                    color: theme.palette.text.primary,
                                },
                                "&.Mui-selected": {
                                    backgroundColor: theme.palette.mode === "light" ? "#ffffff" : "rgba(59, 130, 246, 0.15)",
                                    color: theme.palette.primary.main,
                                    fontWeight: 600,
                                    boxShadow:
                                        theme.palette.mode === "light" ? "0 2px 8px rgba(0, 0, 0, 0.1)" : "0 2px 8px rgba(0, 0, 0, 0.3)",
                                    border: theme.palette.mode === "light" ? "1px solid #e5e7eb" : "1px solid rgba(255, 255, 255, 0.1)",
                                },
                            },
                            "& .MuiTabs-indicator": {
                                display: "none", // Hide the default indicator since we're using contained style
                            },
                        }}
                    >
                        <Tab label="Profile" value={0} icon={<Person />} iconPosition="start" />
                        <Tab label="Activity" value={1} icon={<History />} iconPosition="start" />
                        <Tab label="Sessions" value={2} icon={<Login />} iconPosition="start" />
                        {/* <Tab label="Chat" value={3} icon={<Chat />} iconPosition="start" />                         */}
                        <Tab label="Reels" value={4} icon={<Theaters />} iconPosition="start" />                        
                        <Tab label="Challenges" value={5} icon={<EmojiEvents />} iconPosition="start" />                        
                        <Tab label="Subscribed Games" value={6} icon={<School />} iconPosition="start" />                        
                        <Tab label="XP Points" value={7} icon={<Bolt />} iconPosition="start" /> 
                        <Tab label="Friend List" value={8} icon={<Diversity3Icon />} iconPosition="start" />
                        <Tab label="Badges" value={9} icon={<WorkspacePremium />} iconPosition="start" />
                        <Tab label="Sub Titles" value={10} icon={<Stars />} iconPosition="start" />
                    </Tabs>
                </Box>
            </Box>

            {/* Content */}
            <Box sx={{ p: 3 }}>
                {/* Profile Tab */}
                {currentTab === 0 && (
                    <Profile user={user} />
                )}

                {/* Activity Tab */}
                {currentTab === 1 && (
                    <Activity userId={user?.username} id={user?.id} />
                )}

                {/* Videos Tab */}
                {currentTab === 2 && (
                    <MultipleSession  user={user} />
                )}
                {/* {currentTab === 3 && (
                    <UserChatUsers user={user}  />
                )} */}
                {currentTab === 4 && (
                    <UserUploadedReels user={user}  />
                )}
                {currentTab === 5 && (
                    <UserUploadedChallenges user={user}  />
                )}
                {currentTab === 6 && (
                    <UserCourses user={user}  />
                )}
                {currentTab === 7 && (
                    <UserXpPoints user={user}  />
                )}
                {currentTab === 8 && (
                    <UserFriendList user={user}  />
                )}
                {currentTab === 9 && (
                    <UserBadges user={user} />
                )}
                {currentTab === 10 && (
                    <UserSubTitles user={user} />
                )}
            </Box>
        </Box>
    )
}
