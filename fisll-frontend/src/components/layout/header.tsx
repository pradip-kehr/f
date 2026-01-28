

import type React from "react"
import { useState } from "react"
import {
    AppBar,
    Toolbar,
    IconButton,
    Avatar,
    Menu,
    MenuItem,
    Box,
    Divider,
    ListItemIcon,
    ListItemText,
    Typography,
    useTheme,
    useMediaQuery,
    CircularProgress,
} from "@mui/material"
import { Logo } from "./logo"
import { signOut } from "@aws-amplify/auth"
import { toast } from "react-toastify"
import { useNavigate } from "react-router"
import TenantSelection from "./tenant-selection"
import { useAppSelector } from "@/hooks/reduxHooks"
import { getAvatarInitials } from "@/util"
import { useDispatch } from "react-redux"
import { setUserDetails } from "@/store/user"

import Help from "@mui/icons-material/Help"
import MenuIcon from "@mui/icons-material/Menu"
import Logout from "@mui/icons-material/Logout"
import Person from "@mui/icons-material/Person"

interface HeaderWithLogoProps {
    onMobileMenuClick?: () => void
}

export const Header: React.FC<HeaderWithLogoProps> = ({ onMobileMenuClick }) => {
    const theme = useTheme()
    const dispatch = useDispatch();
    const navigate = useNavigate()
    const profile = useAppSelector(store => store?.user?.details)
    const isMobile = useMediaQuery(theme.breakpoints.down("md"));

    const [loader, setLoader] = useState(false);
    const [profileMenuAnchor, setProfileMenuAnchor] = useState<null | HTMLElement>(null)
    // const [notificationsAnchor, setNotificationsAnchor] = useState<null | HTMLElement>(null)

    const handleProfileMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
        setProfileMenuAnchor(event.currentTarget)
    }

    const handleProfileMenuClose = () => {
        setProfileMenuAnchor(null)
    }

    // const handleNotificationsOpen = (event: React.MouseEvent<HTMLElement>) => {
    //     setNotificationsAnchor(event.currentTarget)
    // }
    //
    // const handleNotificationsClose = () => {
    //     setNotificationsAnchor(null)
    // }

    const handleLogoClick = () => {
        // Navigate to dashboard or home
        console.log("Logo clicked - navigate to dashboard")
    }
    const signOutHandler = () => {
        setLoader(true);
        dispatch(setUserDetails({}))
        signOut().then(() => {
            navigate("/sign-in");
        }).catch((e) => {
            console.log(e)
            toast.error("Failed to signout.pease try again.");
        }).finally(() => {
            setLoader(false);
        });
    }

    return (
        <>
            <AppBar
                position="fixed"
                elevation={0}
                sx={{
                    zIndex: theme.zIndex.drawer + 1,
                    backgroundColor: theme.palette.mode === "light" ? "#ffffff" : "#1e293b",
                    borderBottom: `1px solid ${theme.palette.mode === "light" ? "#e5e7eb" : "#334155"}`,
                    color: theme.palette.mode === "light" ? "#1f2937" : "#f8fafc",
                    backdropFilter: "blur(10px)",
                    transition: "all 0.3s ease-in-out",
                    paddingRight: "0px !important"
                }}
            >
                <Toolbar sx={{ justifyContent: "space-between", px: { xs: 2, sm: 3 } }}>
                    {/* Left Section */}
                    <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                        {/* Only show menu button on mobile */}
                        {isMobile && onMobileMenuClick && (
                            <IconButton
                                edge="start"
                                onClick={onMobileMenuClick}
                                sx={{
                                    color: "inherit",
                                    transition: "all 0.2s ease-in-out",
                                    "&:hover": {
                                        backgroundColor:
                                            theme.palette.mode === "light" ? "rgba(0, 0, 0, 0.04)" : "rgba(255, 255, 255, 0.08)",
                                        transform: "scale(1.05)",
                                    },
                                }}
                            >
                                <MenuIcon />
                            </IconButton>
                        )}

                        {/* Logo Component */}
                        <Logo
                            size={isMobile ? "small" : "medium"}
                            showText={true}
                            textVariant={isMobile ? "short" : "full"}
                            onClick={handleLogoClick}
                        />
                    </Box>
                    {/* Right Section */}
                    <Box sx={{ display: "flex", alignItems: "left", gap: 1, }}>
                        <TenantSelection />
                        {/* Theme Toggle */}
                        {/* <ThemeToggle size="small" /> */}

                        {/* Notifications */}
                        {/* <IconButton */}
                        {/*     onClick={handleNotificationsOpen} */}
                        {/*     sx={{ */}
                        {/*         color: "inherit", */}
                        {/*         // transition: "all 0.2s ease-in-out", */}
                        {/*         "&:hover": { */}
                        {/*             backgroundColor: theme.palette.mode === "light" ? "rgba(0, 0, 0, 0.04)" : "rgba(255, 255, 255, 0.08)", */}
                        {/*             transform: "scale(1.05)", */}
                        {/*         }, */}
                        {/*     }} */}
                        {/* > */}
                        {/*     <Badge badgeContent={3} color="error"> */}
                        {/*         <Notifications /> */}
                        {/*     </Badge> */}
                        {/* </IconButton> */}

                        {/* User Profile */}
                        <IconButton
                            onClick={handleProfileMenuOpen}
                            sx={{
                                p: 0.5,
                                transition: "all 0.2s ease-in-out",
                                "&:hover": {
                                    transform: "scale(1.05)",
                                },
                            }}
                        >
                            <Avatar
                                src={profile?.profile_url || undefined}
                                sx={{
                                    width: 36,
                                    height: 36,
                                    background: "linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%)",
                                    fontSize: "1rem",
                                    fontWeight: 600,
                                }}
                            >
                                {getAvatarInitials(`${profile?.first_name || ""} ${profile?.last_name || ""}`)}
                            </Avatar>
                        </IconButton>
                    </Box>
                </Toolbar>
                {/* Profile Menu */}
                <Menu
                    anchorEl={profileMenuAnchor}
                    open={Boolean(profileMenuAnchor)}
                    onClose={handleProfileMenuClose}
                    transformOrigin={{ horizontal: "right", vertical: "top" }}
                    anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
                    disableAutoFocusItem
                    disableRestoreFocus
                    PaperProps={{
                        sx: {
                            mt: 1,
                            minWidth: 200,
                            borderRadius: 2,
                            boxShadow: "0 8px 30px rgba(0, 0, 0, 0.12)",
                            border: `1px solid ${theme.palette.mode === "light" ? "#e5e7eb" : "#374151"}`,
                        },
                    }}
                >
                    <Box sx={{ px: 2, py: 1.5 }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                            {profile?.first_name || ""}&nbsp;{profile?.last_name || ""}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            {profile?.email || ""}
                        </Typography>
                    </Box>
                    <Divider />
                    <MenuItem onClick={() => {
                        navigate("/profile");
                        handleProfileMenuClose()
                    }}>
                        <ListItemIcon>
                            <Person fontSize="small" />
                        </ListItemIcon>
                        <ListItemText>Profile</ListItemText>
                    </MenuItem>
                    {/* <MenuItem onClick={handleProfileMenuClose}>
                    <ListItemIcon>
                        <Settings fontSize="small" />
                    </ListItemIcon>
                    <ListItemText>Settings</ListItemText>
                </MenuItem> */}
                    <MenuItem onClick={handleProfileMenuClose}>
                        <ListItemIcon>
                            <Help fontSize="small" />
                        </ListItemIcon>
                        <ListItemText>Help & Support</ListItemText>
                    </MenuItem>
                    <Divider />
                    <MenuItem onClick={signOutHandler}>
                        <ListItemIcon>
                            <Logout fontSize="small" />
                        </ListItemIcon>
                        <ListItemText>Sign Out</ListItemText>
                        {loader && <CircularProgress size={20} color="inherit" />}
                    </MenuItem>
                </Menu>

                {/* <Menu */}
                {/*     anchorEl={notificationsAnchor} */}
                {/*     open={Boolean(notificationsAnchor)} */}
                {/*     onClose={handleNotificationsClose} */}
                {/*     transformOrigin={{ horizontal: "right", vertical: "top" }} */}
                {/*     anchorOrigin={{ horizontal: "right", vertical: "bottom" }} */}
                {/*     disableAutoFocusItem */}
                {/*     disableRestoreFocus */}
                {/*     slotProps={{ */}
                {/*         paper: { */}
                {/*             sx: { */}
                {/*                 mt: 1, */}
                {/*                 minWidth: 300, */}
                {/*                 maxWidth: 400, */}
                {/*                 borderRadius: 2, */}
                {/*                 boxShadow: "0 8px 30px rgba(0, 0, 0, 0.12)", */}
                {/*                 border: `1px solid ${theme.palette.mode === "light" ? "#e5e7eb" : "#374151"}`, */}
                {/*                 transformOrigin: "right top !important", */}
                {/*             } */}
                {/*         }, */}
                {/*         list: { */}
                {/*             sx: { */}
                {/*                 py: 0, */}
                {/*             } */}
                {/*         } */}
                {/*     }} */}
                {/* > */}
                {/*     <Box sx={{ px: 2, py: 1.5 }}> */}
                {/*         <Typography variant="subtitle2" sx={{ fontWeight: 600 }}> */}
                {/*             Notifications */}
                {/*         </Typography> */}
                {/*     </Box> */}
                {/*     <Divider /> */}
                {/*     <MenuItem onClick={handleNotificationsClose} sx={{ py: 1 }}> */}
                {/*         <Box> */}
                {/*             <Typography variant="body2" sx={{ fontWeight: 500 }}> */}
                {/*                 New user registered */}
                {/*             </Typography> */}
                {/*             <Typography variant="caption" color="text.secondary"> */}
                {/*                 2 minutes ago */}
                {/*             </Typography> */}
                {/*         </Box> */}
                {/*     </MenuItem> */}
                {/*     <MenuItem onClick={handleNotificationsClose}> */}
                {/*         <Box> */}
                {/*             <Typography variant="body2" sx={{ fontWeight: 500 }}> */}
                {/*                 System update completed */}
                {/*             </Typography> */}
                {/*             <Typography variant="caption" color="text.secondary"> */}
                {/*                 1 hour ago */}
                {/*             </Typography> */}
                {/*         </Box> */}
                {/*     </MenuItem> */}
                {/*     <MenuItem onClick={handleNotificationsClose}> */}
                {/*         <Box> */}
                {/*             <Typography variant="body2" sx={{ fontWeight: 500 }}> */}
                {/*                 Monthly report ready */}
                {/*             </Typography> */}
                {/*             <Typography variant="caption" color="text.secondary"> */}
                {/*                 3 hours ago */}
                {/*             </Typography> */}
                {/*         </Box> */}
                {/*     </MenuItem> */}
                {/* </Menu> */}
            </AppBar>
        </>
    )
}
