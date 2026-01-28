import React, { useEffect } from "react"
import { useState } from "react"
import {
    Drawer,
    List,
    ListItem,
    ListItemButton,
    ListItemText,
    Box,
    Typography,
    Collapse,
    Tooltip,
    IconButton,
    useTheme,
    useMediaQuery,
    ListItemIcon,
} from "@mui/material"
import { Link, useLocation } from "react-router"
import { COLLAPSED_WIDTH, DRAWER_WIDTH, matchReactRouterRoute, SIDEBAR_DETAILS } from "@/util"
import { useAppSelector } from "@/hooks/reduxHooks"
import { ModuleItemWithChildrenType, ModuleWithPermissionType } from "@/services/tenant-staff/types"

import ExpandLess from "@mui/icons-material/ExpandLess"
import ExpandMore from "@mui/icons-material/ExpandMore"
import ChevronLeft from "@mui/icons-material/ChevronLeft"
import ChevronRight from "@mui/icons-material/ChevronRight"

interface SidebarProps {
    open: boolean
    onClose: () => void
    collapsed: boolean
    onToggleCollapse: () => void
}
export const Sidebar = ({ open, onClose, collapsed, onToggleCollapse }: SidebarProps) => {
    const theme = useTheme()
    const isMobile = useMediaQuery(theme.breakpoints.down("md"))
    const [expandedItems, setExpandedItems] = useState<string[]>(["analytics"]);
    const location = useLocation();
    const userDetails = useAppSelector((state) => state.user?.details);
    const [menuItems, setMenuItems] = useState<ModuleItemWithChildrenType[]>([]);

    const handleItemClick = (item: ModuleItemWithChildrenType) => {
        if (item.children) {
            if (collapsed && !isMobile) {
                // If sidebar is collapsed, first expand it then open the submenu
                onToggleCollapse()
                setTimeout(() => {
                    setExpandedItems((prev) =>
                        prev.includes(item.id) ? prev.filter((id) => id !== item.id) : [...prev, item.id],
                    )
                }, 300) // Wait for the sidebar to expand
            } else {
                setExpandedItems((prev) => (prev.includes(item.id) ? prev.filter((id) => id !== item.id) : [...prev, item.id]))
            }
        } else {
            if (isMobile) {
                onClose()
            }
        }
    }

    const nestModules = (modules: ModuleWithPermissionType[]): ModuleItemWithChildrenType[] => {
        const grouped = modules?.filter((value) => !!value?.permission?.can_view)
            .reduce((acc, mod) => {
                (acc[mod.parent ?? 'root'] ||= []).push(mod)
                return acc
            }, {} as Record<string, ModuleItemWithChildrenType[]>)
        const build = (parent: string | null): ModuleItemWithChildrenType[] =>
            (grouped[parent ?? 'root'] || []).map((mod) => ({
                ...mod,
                children: build(mod.id),
            }))

        return build(null)
    }

    useEffect(() => {
        if (userDetails?.modules) {
            const nestedModules = nestModules(userDetails?.modules || [])
            setMenuItems(nestedModules)
        }
    }, [userDetails?.modules])
    const renderMenuItem = (item: ModuleItemWithChildrenType, level = 0) => {
        const isExpanded = expandedItems.includes(item.id)
        const hasChildren = item.children && item.children.length > 0;
        const isActive = matchReactRouterRoute(item?.dynamic_path || item?.path || "", location?.pathname) &&!hasChildren
        const slug = item?.slug as keyof typeof SIDEBAR_DETAILS;
        const Icon = SIDEBAR_DETAILS[slug]?.icon || null;
        const menuButton = (
            <ListItemButton
                onClick={() => handleItemClick(item)}
                sx={{
                    minHeight: 48,
                    px: level === 0 ? 2 : 3,
                    py: 1,
                    borderRadius: 2,
                    mx: 1,
                    mb: 0.5,
                    backgroundColor: (isActive && !collapsed) ? theme.palette.mode === "light"
                        ? "rgba(37, 99, 235, 0.08)"
                        : "rgba(59, 130, 246, 0.12)"
                        : "transparent",
                    color: isActive ? (theme.palette.mode === "light" ? "#2563eb" : "#60a5fa") : "inherit",
                    transition: "all 0.2s ease-in-out",
                    "&:hover": {
                        backgroundColor: theme.palette.mode === "light" ? "rgba(37, 99, 235, 0.04)" : "rgba(59, 130, 246, 0.08)",
                        transform: "translateX(4px)",
                    },
                }}
            >
                {Icon && <ListItemIcon
                    sx={{
                        minWidth: collapsed && !isMobile ? 0 : 40,
                        color: "inherit",
                        justifyContent: "center",
                    }}
                >
                    {<Icon />}
                </ListItemIcon>}
                {(!collapsed || isMobile) && (
                    <>
                        <ListItemText
                            primary={item.label}
                            sx={{
                                "& .MuiListItemText-primary": {
                                    fontSize: "0.875rem",
                                    fontWeight: isActive ? 600 : 400,
                                },
                            }}

                        />
                        {hasChildren && (isExpanded ? <ExpandLess /> : <ExpandMore />)}
                    </>
                )}
            </ListItemButton>
        )

        return (
            <React.Fragment key={item.id}>
                {hasChildren ? (
                    <Tooltip title={item.label} placement="right">
                        <ListItem disablePadding>{menuButton}</ListItem>
                    </Tooltip>
                ) : (
                    <Link to={item?.path || ""} style={{ textDecoration: "none", color: theme.palette.primary.main }}>
                        <ListItem disablePadding>
                            {menuButton}
                        </ListItem>
                    </Link>
                )}

                {hasChildren && (
                    <Collapse in={isExpanded} timeout="auto" unmountOnExit>
                        <List component="div" disablePadding>
                            {item.children?.map((child) => renderMenuItem(child, level + 1))}
                        </List>
                    </Collapse>
                )}
            </React.Fragment>
        )
    }

    const drawerContent = (
        <Box sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
            {/* Logo Section */}
            <Box
                sx={{
                    p: collapsed && !isMobile ? 1 : 2,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: collapsed && !isMobile ? "center" : "flex-start",
                    minHeight: 64,
                    // borderBottom: `1px solid ${theme.palette.mode === "light" ? "#e5e7eb" : "#374151"}`,
                }}
            >
                <Box
                    sx={{
                        width: 32,
                        height: 32,
                        background: "linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%)",
                        borderRadius: "50%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                    }}
                >
                    <Typography sx={{ color: "#ffffff", fontSize: "0.75rem", fontWeight: 600 }}></Typography>
                </Box>
                {(!collapsed || isMobile) && (
                    <Typography
                        variant="h6"
                        sx={{
                            ml: 2,
                            fontWeight: 600,
                            background: "linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%)",
                            backgroundClip: "text",
                            WebkitBackgroundClip: "text",
                            WebkitTextFillColor: "transparent",
                        }}
                    >
                        {__APP_NAME__}
                    </Typography>
                )}

                {/* Mobile Close Button */}
                {isMobile && (
                    <IconButton
                        onClick={onClose}
                        sx={{
                            ml: "auto",
                            color: theme.palette.text.secondary,
                            "&:hover": {
                                backgroundColor: theme.palette.mode === "light" ? "rgba(0, 0, 0, 0.04)" : "rgba(255, 255, 255, 0.08)",
                            },
                        }}
                    >
                        <ChevronLeft />
                    </IconButton>
                )}
            </Box>

            {/* Navigation Menu */}
            <Box sx={{ flex: 1, overflow: "auto", py: 1 }}>
                <List>{menuItems.map((item) => renderMenuItem(item))}</List>
            </Box>

            <Box
                sx={{
                    p: 2,
                    borderTop: `1px solid ${theme.palette.mode === "light" ? "#e5e7eb" : "#374151"}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: collapsed && !isMobile ? "center" : "space-between",
                }}
            >
                {/* Version number - only show when expanded or on mobile */}
                {(!collapsed || isMobile) && (
                    <Typography variant="caption" color="text.secondary">
                        Version {__APP_VERSION__}
                    </Typography>
                )}

                {/* Collapse/Expand Toggle Button - don't show on mobile */}
                {!isMobile && (
                    <Tooltip title={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
                        <IconButton
                            onClick={onToggleCollapse}
                            size="small"
                            sx={{
                                border: `1px solid ${theme.palette.mode === "light" ? "#e5e7eb" : "#374151"}`,
                                borderRadius: "50%",
                                color: theme.palette.text.secondary,
                                backgroundColor: theme.palette.mode === "light" ? "#f9fafb" : "#1e293b",
                                transition: "all 0.2s ease-in-out",
                                "&:hover": {
                                    backgroundColor: theme.palette.mode === "light" ? "#f3f4f6" : "#1e293b",
                                    transform: "scale(1.1)",
                                },
                                ...(collapsed && {
                                    marginLeft: "auto",
                                    marginRight: "auto",
                                }),
                            }}
                        >
                            {collapsed ? <ChevronRight /> : <ChevronLeft />}
                        </IconButton>
                    </Tooltip>
                )}
            </Box>
        </Box>
    )

    if (isMobile) {
        return (
            <Drawer
                variant="temporary"
                open={open}
                onClose={onClose}
                ModalProps={{
                    keepMounted: true, // Better open performance on mobile
                }}
                sx={{
                    "& .MuiDrawer-paper": {
                        width: DRAWER_WIDTH,
                        boxSizing: "border-box",
                        backgroundColor: theme.palette.mode === "light" ? "#ffffff" : "#1e293b",
                        borderRight: `1px solid ${theme.palette.mode === "light" ? "#e5e7eb" : "#334155"}`,
                    },
                }}
            >
                {drawerContent}
            </Drawer>
        )
    }

    return (
        <Drawer
            variant="permanent"
            sx={{
                width: collapsed ? COLLAPSED_WIDTH : DRAWER_WIDTH,
                flexShrink: 0,
                transition: "width 0.3s ease-in-out",
                "& .MuiDrawer-paper": {
                    width: collapsed ? COLLAPSED_WIDTH : DRAWER_WIDTH,
                    boxSizing: "border-box",
                    backgroundColor: theme.palette.mode === "light" ? "#ffffff" : "#1e293b",
                    borderRight: `1px solid ${theme.palette.mode === "light" ? "#e5e7eb" : "#334155"}`,
                    transition: "width 0.3s ease-in-out",
                    overflowX: "hidden",
                },
            }}
        >
            {drawerContent}
        </Drawer>
    )
}
