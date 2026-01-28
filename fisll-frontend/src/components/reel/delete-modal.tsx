import { useDeleteReel } from '@/services/reel'
import { ReelDataType } from '@/services/reel/type';
import { Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Fade, Typography } from '@mui/material'
import { Dispatch, SetStateAction } from 'react'
import { useNavigate, useParams } from 'react-router';

type Props = {
    isDeleteConfirmOpen: boolean;
    setIsDeleteConfirmOpen: Dispatch<SetStateAction<boolean>>;
    selectedReel: ReelDataType | null
    setSelectedReel: Dispatch<SetStateAction<ReelDataType | null>>
}

const DeleteModal = ({ isDeleteConfirmOpen, selectedReel, setIsDeleteConfirmOpen, setSelectedReel }: Props) => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { mutate: deleteReel, isPending, } = useDeleteReel(() => {
        closeModal()
        if(id) {
            navigate(`/reels`);
        }
    })
    const closeModal = () => {
        setIsDeleteConfirmOpen(false);
        setSelectedReel(null);
    }
    const confirmDelete = () => {
        if (selectedReel?.id)
            deleteReel(selectedReel?.id);
    }
    return (
        <>
            <Dialog open={isDeleteConfirmOpen} onClose={() => closeModal()} TransitionComponent={Fade}>
                <DialogTitle component={"div"}>
                    <Typography variant="h6" fontWeight={600}>
                        Delete Reel
                    </Typography>
                </DialogTitle>
                <DialogContent>
                    <Typography>
                        Are you sure you want to delete "{selectedReel?.name}"? This action cannot be undone.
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

export default DeleteModal
