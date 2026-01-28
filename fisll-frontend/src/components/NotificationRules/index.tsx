import { useState } from "react";

import NotificationRules from "./NotificationListViewCard";
import EditNotificationRuleModal from "./EditNotificationRuleModal";
import DeleteNotificationRuleModal from "./DeleteNotificationRuleModal";

import { useGetNotificationRules } from "@/services/notifications";
import { NotificationRuleType } from "@/services/notifications/type";

import CustomPagination from "@/components/common/CustomPagination";
import { Box, Typography } from "@mui/material";
import NotificationsActiveIcon from "@mui/icons-material/NotificationsActive";

const NotificationRuleList = () => {    
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)    
    const [deleteRule, setDeleteRule] = useState<any>(null)
    const [editModalOpen, setEditModalOpen] = useState(false)
    const [selectedRule, setSelectedRule] = useState<any>(null)
    const [deleteModalOpen, setDeleteModalOpen] = useState(false)
    const { data: rulesData } = useGetNotificationRules(page,pageSize);

    const handleAddClick = () => {
        setSelectedRule(null)
        setEditModalOpen(true)
    }
    const handleEditClick = (rule: any) => {
        setSelectedRule(rule)
        setEditModalOpen(true)
    }
    const handleEditModalClose = () => {
        setSelectedRule(null)
        setEditModalOpen(false)
    }
    const handlePageSizeChange = (newSize: number) => {
        setPageSize(newSize)
        setPage(1)
    }
    const handleChangePage = (_event: unknown, newPage: number) => {                
        setPage(newPage)
    }
    const handleDelete = async (rule: NotificationRuleType) => {
        console.log(rule);
        setDeleteRule(rule)
        setDeleteModalOpen(true)
    };
    const handleDeleteModalClose = () => {
        setDeleteRule(null)
        setDeleteModalOpen(false)
    }
    return (
        <Box sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}>
            <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                    <NotificationsActiveIcon color="primary" sx={{ fontSize: 40, mr: 1 }} />
                    <Box>
                        <Typography variant="h5" fontWeight="bold" color="text.primary">
                            Notification Rule
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            Define and manage notification rules for your system
                        </Typography>
                    </Box>
                </Box>
            </Box>
            <NotificationRules rules={rulesData?.data || []} onDelete={(rule:NotificationRuleType) =>handleDelete(rule)} onEdit={handleEditClick} handleAddClick={handleAddClick} />
            <CustomPagination
                filteredData={rulesData?.data || []}
                page={page}
                limit={pageSize}
                total={rulesData?.total || 0}
                handlePageSizeChange={handlePageSizeChange}
                handleChangePage={handleChangePage}
                name="Notification Rules"
            />
            {editModalOpen && 
                <EditNotificationRuleModal
                    open={editModalOpen}
                    onClose={handleEditModalClose}
                    rule={selectedRule}                
                />
            }
            {deleteModalOpen && 
                <DeleteNotificationRuleModal
                    open={deleteModalOpen}
                    onClose={handleDeleteModalClose}
                    rule={deleteRule}                
                />
            }
        </Box>
    );
};

export default NotificationRuleList;
