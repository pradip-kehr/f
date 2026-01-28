import { useDeleteChallenge } from '@/services/challenges';
import { CourseDataType } from '@/services/course/types';
import { Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material'
import { Dispatch, SetStateAction } from 'react'
import { useNavigate, useParams } from 'react-router';

type Props = {
    isDeleteConfirmOpen: boolean;
    setIsDeleteConfirmOpen: Dispatch<SetStateAction<boolean>>;
    selectedCourse?: CourseDataType
}

const DeleteCourseModel = ({ isDeleteConfirmOpen, selectedCourse, setIsDeleteConfirmOpen }: Props) => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { mutate: deleteChallenge, isPending, } = useDeleteChallenge(() => {
        closeModal()
        if (id) {
            navigate(`/challenges`);
        }
    })
    const closeModal = () => {
        setIsDeleteConfirmOpen(false);
    }
    const confirmDelete = () => {
        if (selectedCourse?.id)
            deleteChallenge(selectedCourse?.id);
    }
    return (
        <>
            <Dialog open={isDeleteConfirmOpen} onClose={() => closeModal()} >
                <DialogTitle component={"div"}>
                    <Typography variant="h6" fontWeight={600}>
                        Delete Challenge
                    </Typography>
                </DialogTitle>
                <DialogContent>
                    <Typography>
                        Are you sure you want to delete "{selectedCourse?.title}" game? This action cannot be undone.
                         
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <Button disabled={isPending} onClick={() => setIsDeleteConfirmOpen(false)} sx={{ textTransform: "none" }}>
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
