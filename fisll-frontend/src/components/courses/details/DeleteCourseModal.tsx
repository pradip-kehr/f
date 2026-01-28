import { useDeleteCourse } from '@/services/course';
import { CourseDataType } from '@/services/course/types';
import { Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material'

type Props = {
    isDeleteConfirmOpen: boolean;
    handleDeleteModalClose: () => void;
    selectedCourse?: CourseDataType
}

const DeleteCourseModel = ({ isDeleteConfirmOpen, selectedCourse, handleDeleteModalClose }: Props) => {
    const { mutate: deleteCourseHandler, isPending } = useDeleteCourse(() => {
        handleDeleteModalClose();
    });
    const closeModal = () => {
        handleDeleteModalClose();
    }
    const confirmDelete = () => {
        if (selectedCourse?.id)
            deleteCourseHandler(selectedCourse?.id);
    }
    return (
        <>
            <Dialog open={isDeleteConfirmOpen} onClose={() => closeModal()} >
                <DialogTitle component={"div"}>
                    <Typography variant="h6" fontWeight={600}>
                        Delete Game
                    </Typography>
                </DialogTitle>
                <DialogContent>
                    <Typography>
                        Are you sure you want to delete "{selectedCourse?.title}" game? This action cannot be undone.

                    </Typography>
                </DialogContent>
                <DialogActions>
                    <Button disabled={isPending} onClick={() => handleDeleteModalClose()} sx={{ textTransform: "none" }}>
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

export default DeleteCourseModel
