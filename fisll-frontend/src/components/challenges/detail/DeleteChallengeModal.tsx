import { Dispatch, SetStateAction } from "react"
import { useNavigate, useParams } from "react-router"

import { Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from "@mui/material"

import { useDeleteChallenge } from "@/services/challenges"
import { ChallengeType } from "@/services/challenges/type"


type Props = {
    isDeleteConfirmOpen: boolean
    setIsDeleteConfirmOpen: Dispatch<SetStateAction<boolean>>
    selectedChallenge?: ChallengeType
}

const DeleteChallengeModel = ({ isDeleteConfirmOpen, selectedChallenge, setIsDeleteConfirmOpen }: Props) => {
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()

    const { mutate: deleteChallenge, isPending } = useDeleteChallenge(() => handleSuccessDelete())

    const handleSuccessDelete = () => {
        closeModal()
        if (id) {
            navigate(`/challenges`)
        }
    }

    const closeModal = () => {
        setIsDeleteConfirmOpen(false)
    }

    const confirmDelete = () => {
        if (selectedChallenge?.id) deleteChallenge(selectedChallenge?.id)
    }

    return (
        <>
            <Dialog open={isDeleteConfirmOpen} onClose={() => closeModal()}>
                <DialogTitle component={"div"}>
                    <Typography variant="h6" fontWeight={600}>
                        Delete Challenge
                    </Typography>
                </DialogTitle>
                <DialogContent>
                    <Typography>
                        Are you sure you want to delete "{selectedChallenge?.title}" challenge? This action cannot be
                        undone.
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <Button
                        disabled={isPending}
                        onClick={() => setIsDeleteConfirmOpen(false)}
                        sx={{ textTransform: "none" }}
                    >
                        Cancel
                    </Button>
                    <Button
                        disabled={isPending}
                        variant="contained"
                        color="error"
                        onClick={confirmDelete}
                        sx={{ textTransform: "none", fontWeight: 600 }}
                    >
                        {isPending && <CircularProgress size={20} color="inherit" sx={{ mr: 1 }} />}
                        Delete
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    )
}

export default DeleteChallengeModel
