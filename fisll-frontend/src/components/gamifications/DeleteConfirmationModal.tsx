import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography } from "@mui/material";
interface AddUserSandboxModelProps {
    open: boolean;
    onClose: () => void;
    onConfirm: () => void;
    isPendingDeleteUser: boolean;
}
const DeleteConfirmationModal: React.FC<AddUserSandboxModelProps> = (
    {
        open,
        onClose,
        onConfirm,
        isPendingDeleteUser
    }) => {
    return (<Dialog
        open={open}
        fullWidth
        maxWidth="sm"
        onClose={onClose}>
        <DialogTitle>Delete User</DialogTitle>
        <DialogContent>
            <Typography variant="body2" sx={{ fontWeight: 500 }}>
                Are you sure you want to delete this user from  sandbox?
            </Typography>
        </DialogContent>
        <DialogActions>
            <Button variant="outlined" onClick={onClose} disabled={isPendingDeleteUser}>Cancel</Button>
            <Button variant="contained" onClick={onConfirm} disabled={isPendingDeleteUser}>Delete</Button>
        </DialogActions>
    </Dialog>)

}
export default DeleteConfirmationModal