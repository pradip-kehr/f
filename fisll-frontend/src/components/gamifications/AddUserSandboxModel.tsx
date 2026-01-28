import { useState } from "react";
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Box, TextField, Autocomplete, Divider, Table, TableHead, TableRow, TableCell, TableBody, Avatar, Typography, IconButton } from "@mui/material";
import { AddUserSandBox, DeleteUserSandBox } from "@/services/gamification";
import { UserDataType } from "@/services/user/types";
import CustomPagination from "../common/CustomPagination";
import TableSkeleton from "../common/table-skeleton";
import { getAvatarColor, getAvatarInitials } from "@/util";
import DeleteConfirmationModal from "./DeleteConfirmationModal";

import Delete from "@mui/icons-material/Delete";

interface AddUserSandboxModelProps {
    dialogOpen: boolean;
    setDialogOpen: (open: boolean) => void;
    users: UserDataType[];
    usersToSandBox: UserDataType[];
    isPending: boolean;
    page: number;
    pageSize: number;
    totalCount: number;
    handleChangePage: (event: React.ChangeEvent<unknown>, page: number) => void;
    handlePageSizeChange: (pageSize: number) => void;
    isPendingUsersToSandBox: boolean;
}

const AddUserSandboxModel: React.FC<AddUserSandboxModelProps> = ({ dialogOpen, setDialogOpen, users, usersToSandBox, isPending, page, pageSize, totalCount, handleChangePage, handlePageSizeChange, isPendingUsersToSandBox }) => {
    const [selectedUser, setSelectedUser] = useState([]);
    const [selectedUserModel, setSelectedUserModel] = useState<UserDataType | null>(null);
    const handleChangeUser = (value: any) => {
        setSelectedUser(value)
    }
    const { mutate: updateReelDetails, isPending: isPendingAddUser } = AddUserSandBox({
        onSuccess: () => {
            console.log("User added to sandbox successfully.")
        }
    })
    const handleAddUser = () => {
        const users = selectedUser.map((user: any) => user.value)
        updateReelDetails(users)
        setSelectedUser([])
    }
    const { mutate: deleteReelDetails, isPending: isPendingDeleteUser } = DeleteUserSandBox({
        onSuccess: () => {
            console.log("User deleted from sandbox successfully.")
            setSelectedUserModel(null)
        }
    })
    const handleDeleteUser = (user_id: string) => {
        deleteReelDetails(user_id)
        setSelectedUser([])        
    }
    const handleDeleteUserModel = (user: UserDataType) => {
        setSelectedUserModel(user)
    }
    const handleDeleteUserModelClose = () => {
        setSelectedUserModel(null)
    }

    const usersToSandBoxFull = usersToSandBox.map((su: any) => {
        const user = users.find((u: any) => u.id === su.user_id);
        if (!user) return null; // Skip if not found
        return {
            ...user,
            sandbox_id: su.id,       // Keep sandbox record id
            createdAt: su.createdAt    // Optional: when added to sandbox
        };
    }).filter(Boolean); // Remove nulls if any

    const usersFull = users.map((su: any) => {
        const user = usersToSandBox.find((u: any) => u.user_id === su.id);
        if (user) return null; // Skip if not found
        return su
    }).filter(Boolean); // Remove nulls if any

    return (
        <>
            <Dialog
                open={dialogOpen}
                fullWidth
                maxWidth="md"
                onClose={() => setDialogOpen(false)}>
                <Box sx={{ p: 2 }}>
                    <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <DialogTitle>Add User to Sandbox</DialogTitle>
                    </Box>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                        <Autocomplete
                            options={usersFull.map((a) => {
                                return {
                                    key: a.id,
                                    label: `${a.first_name} ${a.last_name}`,
                                    value: a.id
                                }
                            })}
                            disabled={isPending}
                            getOptionLabel={(option) => option.label || ""}
                            isOptionEqualToValue={(option, value) => option.value === value.value}
                            sx={{ width: 300 }}
                            multiple
                            value={selectedUser}
                            // filterSelectedOptions={true}
                            onChange={(_, value) => handleChangeUser(value)}
                            renderInput={(params) => <TextField key={params.id} {...params} label="Select User" />}
                        />
                        <Button disabled={isPendingAddUser || selectedUser.length === 0} variant="contained" onClick={handleAddUser}>Add</Button>
                    </Box>
                </Box>
                <DialogContent>
                    <Divider />
                    <Box sx={{ p: 2 }}>
                        <Table>
                            <TableHead>
                                <TableRow>
                                    <TableCell>Image</TableCell>
                                    <TableCell>Email</TableCell>
                                    <TableCell>Added At</TableCell>
                                    <TableCell>Actions</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {usersToSandBoxFull.map((user: any) => (
                                    <TableRow key={user.id}>
                                        <TableCell>
                                            <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                                                <Avatar
                                                    sx={{
                                                        width: 40,
                                                        height: 40,
                                                        backgroundColor: getAvatarColor(user?.first_name),
                                                        fontSize: "0.875rem",
                                                        fontWeight: 600,
                                                    }}
                                                    src={user?.profile_url || undefined}
                                                >
                                                    {getAvatarInitials(`${user?.first_name || ""} ${user?.last_name || ""}`)}
                                                </Avatar>
                                                <Box>
                                                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                                        { user?.firstName ? `${user?.first_name || ""} ${user?.last_name || ""}` : "N/A"}
                                                    </Typography>
                                                </Box>
                                            </Box>
                                        </TableCell>
                                        <TableCell>{user.email}</TableCell>
                                        <TableCell>{user.createdAt}</TableCell>
                                        <TableCell>
                                            <IconButton disabled={isPendingDeleteUser} onClick={() => handleDeleteUserModel(user)}>
                                                <Delete color="error" />
                                            </IconButton>
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {(isPendingUsersToSandBox) && <TableSkeleton rows={6} />}
                            </TableBody>
                        </Table>
                    </Box>
                    <Box sx={{ m: 4 }}>
                        <CustomPagination<UserDataType>
                            filteredData={usersToSandBox || []}
                            page={page}
                            limit={pageSize}
                            total={totalCount}
                            handlePageSizeChange={handlePageSizeChange}
                            handleChangePage={handleChangePage}
                            name="SandBox Users" />
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button variant="outlined" onClick={() => setDialogOpen(false)}>Cancel</Button>
                </DialogActions>
            </Dialog>
            <DeleteConfirmationModal
                open={selectedUserModel ? true : false}
                onClose={handleDeleteUserModelClose}
                onConfirm={() => handleDeleteUser(selectedUserModel?.id || "")}
                isPendingDeleteUser={isPendingDeleteUser}
            />
        </>
    )
}
export { AddUserSandboxModel }