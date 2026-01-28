import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { Box, Button, Tab, Tabs, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from "@mui/material";

import LevelManagement from "../levels/Levels";
import Badges from "../badges";
import SubtitleManagement from "../sub-title/SubtitleManagement";
import XpManagement from "../xp/XpManagement";
import NotFound from "../404";
import TitleManagement from "../title/TitleManagement";
import { AddUserSandboxModel } from "./AddUserSandboxModel";
import { useGetAllUsersList, useUpdateSandBoxStatus, useGetUserToSandBox, useGetSandBoxStatus } from "@/services/gamification";

import VideogameAssetIcon from '@mui/icons-material/VideogameAsset';

const TabsComponent = [
    {
        label: "Levels",
        path: "levels",
    },
    {
        label: "Badges",
        path: "badges",
    },
    {
        label: "XP",
        path: "xp",
    },
    {
        label: "Sub-Titles",
        path: "subtitles",
    },
    {
        label: "Titles",
        path: "titles",
    },

]

const Gamifications = () => {
    const { type } = useParams();
    const [openSandBoxUserModal, setOpenSandBoxUserModal] = useState(false);
    const { data: users, isPending } = useGetAllUsersList();
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const { data: usersToSandBox, isPending: isPendingUsersToSandBox } = useGetUserToSandBox({ page, pageSize });
    const { data: sandBoxStatus, isPending: isPendingSandBoxStatus } = useGetSandBoxStatus();
    const { mutate: updateReelDetails, isPending: isUpdateStatusLoading } = useUpdateSandBoxStatus({
        onSuccess: () => {
            console.log("User added to sandbox successfully.")
        }
    })
    const updateSandboxStatus = (view: string) => {
        updateReelDetails(view);
    }
    const navigate = useNavigate();
    const tabContent = useMemo(() => {
        switch (type) {
            case "levels":
                return <LevelManagement />;
            case "badges":
                return <Badges />;
            case "subtitles":
                return <SubtitleManagement />;
            case "xp":
                return <XpManagement />;
            case "titles":
                return <TitleManagement />;
            default:
                return <NotFound />;
        }
    }, [type]);
    const OpenSandBoxUserModal = () => {
        setOpenSandBoxUserModal(true)
    }
    const handleChangePage = (_: React.ChangeEvent<unknown>, page: number) => {
        setPage(page);
    };
    const handlePageSizeChange = (pageSize: number) => {
        setPageSize(pageSize);
    };
    return (
        <Box sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}>
            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                    <VideogameAssetIcon color="primary" sx={{ fontSize: 40, mr: 1 }} />
                    <Box>
                        <Typography variant="h5" fontWeight="bold" color="text.primary">
                            Gamifications
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            Define and manage dynamic rules for your system
                        </Typography>
                    </Box>
                </Box>
                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                    {sandBoxStatus?.view === "sandbox" && (
                        <Tooltip title="Add User to Sandbox">
                            <Button onClick={OpenSandBoxUserModal}>SandBox User</Button>
                        </Tooltip>
                    )}
                    <ToggleButtonGroup
                        value={sandBoxStatus?.view}
                        disabled={isUpdateStatusLoading || isPendingSandBoxStatus}
                        exclusive
                        size="small"
                        onChange={(_, val) => val && updateSandboxStatus(val)}
                        sx={{ ml: 1 }}
                    >
                        <ToggleButton value="sandbox" aria-label="sandbox view">
                            <Typography variant="body2">SandBox</Typography>
                        </ToggleButton>
                        <ToggleButton value="live" aria-label="live view">
                            <Typography variant="body2">Live</Typography>
                        </ToggleButton>
                    </ToggleButtonGroup>
                </Box>
            </Box>

            <Box sx={{ borderBottom: 1, borderColor: "divider" }}>
                <Tabs
                    value={type}
                    onChange={(_, newValue) => navigate(`/gamification/${newValue}`)}
                    sx={{
                        position: "relative",
                        "& .MuiTab-root": {
                            textTransform: "none",
                            "&.Mui-selected": {
                                fontWeight: 600,
                            },
                        },
                        "& .MuiTabs-indicator": {
                            transition: "all 300ms cubic-bezier(0.4, 0, 0.2, 1) 0ms",
                            height: 4,
                            borderTopLeftRadius: 4,
                            borderTopRightRadius: 4,
                        },
                    }}
                >
                    {TabsComponent.map((tab) => (
                        <Tab
                            key={tab.path}
                            label={tab.label}
                            value={tab.path}
                        />
                    ))}
                </Tabs>
            </Box>
            <Box sx={{ flexGrow: 1, pt: 3 }}>
                {tabContent}
            </Box>
            <AddUserSandboxModel
                dialogOpen={openSandBoxUserModal}
                setDialogOpen={setOpenSandBoxUserModal}
                users={users || []}
                usersToSandBox={usersToSandBox?.data || []}
                isPending={isPending}
                page={page}
                pageSize={pageSize}
                totalCount={usersToSandBox?.total || 0}
                handleChangePage={handleChangePage}
                handlePageSizeChange={handlePageSizeChange}
                isPendingUsersToSandBox={isPendingUsersToSandBox}
            />
        </Box>
    )
}

export default Gamifications;
