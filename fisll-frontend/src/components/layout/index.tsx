import { useLayoutEffect, useState } from "react"
import { Box, useTheme, useMediaQuery } from "@mui/material"
import { Header } from "./header"
import { Sidebar } from "./sidebar"
import { Outlet, useLocation, useNavigate } from "react-router"
import { useAppSelector } from "@/hooks/reduxHooks"

const MainLayout = () => {
    const theme = useTheme()
    const isMobile = useMediaQuery(theme.breakpoints.down("md"))
    const [sidebarOpen, setSidebarOpen] = useState(!isMobile)
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
    const userDetails = useAppSelector((store) => store?.user?.details);
    const navigate = useNavigate();
    const location = useLocation();
    useLayoutEffect(() => {
        if (userDetails && location.pathname === "/") {
            const firstModule = userDetails?.modules?.find((module) => module?.permission?.can_view && !!module.path);
            navigate(firstModule?.path || "/");
        }
    }, [JSON.stringify(userDetails)]);
    // Handle mobile menu toggle
    const handleMobileMenuToggle = () => {
        if (isMobile) {
            setSidebarOpen(!sidebarOpen)
        }
    }

    // Handle sidebar collapse toggle
    const handleSidebarToggle = () => {
        setSidebarCollapsed(!sidebarCollapsed)
    }

    const handleSidebarClose = () => {
        setSidebarOpen(false)
    }

    // const DRAWER_WIDTH = 280
    // const COLLAPSED_WIDTH = 64

    return (
        <Box sx={{ display: "flex", minHeight: "100vh" }}>
            {/* Header */}
            <Header onMobileMenuClick={isMobile ? handleMobileMenuToggle : undefined} />

            {/* Sidebar */}
            <Sidebar
                open={sidebarOpen}
                onClose={handleSidebarClose}
                collapsed={sidebarCollapsed}
                onToggleCollapse={handleSidebarToggle}
            />

            {/* Main Content */}
            <Box
                component="main"
                sx={{
                    flexGrow: 1,
                    mt: 8, // Account for header height
                    // pl: isMobile ? 0 : sidebarCollapsed ? `${COLLAPSED_WIDTH}px` : `${DRAWER_WIDTH}px`,
                    transition: "padding-left 0.3s ease-in-out",
                    height: "90vh",
                    overflowY: "auto"
                }}
            >
                <Box sx={{ p: 3 }}><Outlet /></Box>
            </Box>
        </Box>
    )
}
export default MainLayout
