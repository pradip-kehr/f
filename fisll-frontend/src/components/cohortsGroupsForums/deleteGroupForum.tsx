import { useDeleteGroupForum } from '@/services/cohortsGroup';
import { ForumType } from '@/services/cohortsGroup/cohortsGroupType';
import { Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material'
import { useNavigate } from 'react-router';

type Props = {
    open: boolean;
    onClose: () => void;
    initial?: ForumType
    groupId: string
}

const DeleteGroupForum = ({ open, initial, onClose, groupId }: Props) => {
    const navigate = useNavigate();
    const { mutate: deleteForumHandler, isPending } = useDeleteGroupForum({
        onSuccess: () => {
            onClose();
            navigate(`/cohorts-groups/${groupId}`);
        }
    });
    const closeModal = () => {
        onClose();
    }
    const confirmDelete = () => {
        if (initial?.id)
            deleteForumHandler({ forumId: initial?.id, groupId: groupId })
    }
    return (
        <>
            <Dialog open={open} onClose={() => closeModal()} >
                <DialogTitle component={"div"}>
                    <Typography variant="h6" fontWeight={600}>
                        Delete Forum
                    </Typography>
                </DialogTitle>
                <DialogContent>
                    <Typography>
                        Are you sure you want to delete "{initial?.title}" forum?
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <Button disabled={isPending} onClick={() => closeModal()} sx={{ textTransform: "none" }}>
                        Cancel
                    </Button>
                    <Button
                        disabled={isPending}
                        variant="contained"
                        color="error"
                        onClick={confirmDelete}
                        sx={{ textTransform: "none", fontWeight: 600 }}
                    >
                        {isPending && <CircularProgress size={20} color='inherit' sx={{ mr: 1 }} />}
                        Delete
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    )
}

export default DeleteGroupForum
