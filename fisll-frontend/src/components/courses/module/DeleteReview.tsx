import { useDeleteCourseModuleReview } from '@/services/course';
import { Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material'

type Props = {
    isDeleteConfirmOpen: boolean;
    handleDeleteModalClose: () => void;
    id?: string
}

const DeleteReview = ({ isDeleteConfirmOpen, id, handleDeleteModalClose }: Props) => {
    const { mutate: deleteCourseHandler, isPending } = useDeleteCourseModuleReview(() => {
        handleDeleteModalClose();
    });
    const closeModal = () => {
        handleDeleteModalClose();
    }
    const confirmDelete = () => {
        if (id)
            deleteCourseHandler(id);
    }
    return (
        <>
            <Dialog open={isDeleteConfirmOpen} onClose={() => closeModal()} >
                <DialogTitle component={"div"}>
                    <Typography variant="h6" fontWeight={600}>
                        Delete Review
                    </Typography>
                </DialogTitle>
                <DialogContent>
                    <Typography>
                        Are you sure you want to delete this review? This action cannot be undone.
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <Button disabled={isPending} onClick={() => handleDeleteModalClose()} sx={{ textTransform: "none" }}>
                        Cancel
                    </Button>
                    <Button
                        disabled={isPending}
                        variant="contained"
                        onClick={confirmDelete}
                        sx={{
                            textTransform: "none",
                            fontWeight: 600,
                        }}
                    >
                        {isPending && <CircularProgress size={20} color='inherit' sx={{ mr: 1 }} />}
                        Delete
                    </Button>
                </DialogActions>
            </Dialog >
        </>
    )
}

export default DeleteReview
