import { Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Grid, IconButton, Typography } from '@mui/material'
import { Dispatch, SetStateAction, useEffect, useState } from 'react'
import { REEL_STATUS, REEL_VISIBILITY, ReelDataType, UploadState, } from '@/services/reel/type';
import { FormProvider, useForm } from 'react-hook-form';
import { useGenerateReelUploadUrl, useUpdateReelData } from '@/services/reel';
import { MAX_VIDEO_DURATION } from '@/util';
import { useVideoDetail } from '@/hooks/useVideoDetail';
import CreateReelFields from './create-reel-fields';

import Close from '@mui/icons-material/Close';

export type ReelFormData = {
    id: string;
    name: string;
    description: string;
    category: string;
    videoUrl: string;
    tags: string[];
    status: string;
    hash: string;
    visibility: string;
}

type Props = {
    isAddEditOpen: boolean;
    setIsAddEditOpen: Dispatch<SetStateAction<boolean>>
    selectedReel: ReelDataType | null
    setSelectedReel: Dispatch<SetStateAction<ReelDataType | null>>
    setUploads?: Dispatch<SetStateAction<UploadState[]>>
}

const AddEditModal = ({ isAddEditOpen, setIsAddEditOpen, selectedReel, setSelectedReel, setUploads }: Props) => {
    const [uploadFile, setUploadFile] = useState<{ file?: File, hash?: string }>();
    const { duration, isFetching, hasAudio } = useVideoDetail(uploadFile?.file)
    const formMethods = useForm<ReelFormData>({
        defaultValues: {
            id: "",
            name: "",
            description: "",
            category: "",
            videoUrl: "",
            tags: [],
            status: REEL_STATUS.active.value,
            hash: "",
            visibility: REEL_VISIBILITY.public.value,
        },
    });
    const {
        control,
        handleSubmit,
        reset,
        setError,
        setValue,
        formState: { errors },
    } = formMethods

    const { mutateAsync: generateVideoUploadUrl, data: s3VideoUploadUrl, isPending: generateSignUrlLoader } = useGenerateReelUploadUrl()
    const { mutate: updateReelDetails, isPending } = useUpdateReelData(() => {
        closeModal()

    })
    useEffect(() => {
        if (selectedReel) {
            const reelTags = (selectedReel?.tags || "").split(",").filter(tag => tag.trim() !== "");
            setValue("category", selectedReel?.category);
            setValue("description", selectedReel?.description);
            setValue("id", selectedReel?.id);
            setValue("name", selectedReel?.name);
            setValue("tags", reelTags);
            setValue("visibility", selectedReel?.visibility || REEL_VISIBILITY.public.value);
        }
    }, [selectedReel])
    useEffect(() => {
        // if (isAddEditOpen) {
        const reelTags = (selectedReel?.tags || "").split(",").filter(tag => tag.trim() !== "");
        reset({
            category: selectedReel?.category || "",
            description: selectedReel?.description || "",
            id: selectedReel?.id,
            name: selectedReel?.name || "",
            tags: reelTags || [],
            visibility: selectedReel?.visibility || REEL_VISIBILITY.public.value
        })
        setUploadFile(undefined);
        // }
    }, [isAddEditOpen])
    const closeModal = () => {
        setIsAddEditOpen(false)
        if (!selectedReel) {
            setSelectedReel(null)
        }
    }
    const handleSaveReel = (data: ReelFormData) => {
        if (!selectedReel?.id) {
            console.log(uploadFile?.file, s3VideoUploadUrl?.file_path.trim());
            if (!uploadFile?.file || !s3VideoUploadUrl?.file_path.trim()) {
                setError("videoUrl", {
                    message: "Please select video to upload.",
                })
                return
            }
            if (!!duration && duration > MAX_VIDEO_DURATION) {
                setError("videoUrl", {
                    message: "Video too long! Please upload a video under 10 minutes (600 seconds).",
                })
                return
            }
            // if (hasAudio === false) {
            //     setError("videoUrl", {
            //         message: "The selected video does not contain an audio track. Please upload a video with audio.",
            //     })
            //     return;
            // }
            setValue("videoUrl", s3VideoUploadUrl?.file_path);
            setUploads?.(prev => ([
                ...prev,
                {
                    id: `${(prev?.length || 0) + 1}`,
                    name: data?.name,
                    file: uploadFile.file as File,
                    progress: 0,
                    status: "uploading",
                    description: data?.description,
                    speed: 0,
                    timeRemaining: 0,
                    videoUploadUrl: s3VideoUploadUrl?.signedUrl,
                    videoUrl: s3VideoUploadUrl?.file_path,
                    category: data?.category,
                    duration: duration || 0,
                    error: "",
                    tags: ((data?.tags || []) as string[]).join(","),
                    has_audio: hasAudio || false,
                    hash: uploadFile.hash,
                    visibility: data?.visibility,
                }
            ]));
            closeModal()
        } else {
            updateReelDetails({
                id: selectedReel?.id,
                name: data?.name,
                description: data?.description,
                tags: ((data?.tags || []) as string[]).join(","),
                visibility: data?.visibility,
            })
        }


    }
    return (
        <Dialog
            open={isAddEditOpen}
            onClose={() => closeModal()}
            maxWidth="md"
            fullWidth
        // component={"form"}
        // onSubmit={handleSubmit(handleSaveReel)}
        >
            <DialogTitle component={"div"} sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", pb: 1 }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    {selectedReel ? "Edit Reel" : "Add New Reel"}
                    {selectedReel?.status && <Chip
                        label={selectedReel.status}
                        size="small"
                        sx={{
                            backgroundColor: selectedReel.status === REEL_STATUS?.active?.value ? "#48bb78" : selectedReel.status === REEL_STATUS?.processing?.value ? "#ed8936" : "#a0aec0",
                            color: "white",
                            fontSize: "0.75rem",
                            textTransform: "capitalize",
                            ml: 2
                        }}
                    />}
                </Typography>
                <IconButton onClick={() => setIsAddEditOpen(false)} size="small">
                    <Close />
                </IconButton>
            </DialogTitle>
            <FormProvider {...formMethods}>
                <form onSubmit={handleSubmit(handleSaveReel)}>
                    <DialogContent sx={{ pt: 2, }}>
                        <Grid container spacing={3}>
                            <CreateReelFields
                                control={control as any}
                                errors={errors}
                                selectedReel={selectedReel}
                                generateVideoUploadUrl={generateVideoUploadUrl}
                                setUploadFile={setUploadFile}
                                uploadFile={uploadFile}
                                generateSignUrlLoader={generateSignUrlLoader || isFetching}
                            />
                        </Grid>
                    </DialogContent>
                    <DialogActions sx={{ p: 3, pt: 1 }}>
                        <Button disabled={isPending} onClick={() => closeModal()} sx={{ textTransform: "none" }}>
                            Cancel
                        </Button>
                        <Button
                            // disabled={isPending || isFetching}
                            disabled={isPending}
                            type='submit'
                            variant="contained"
                            // disabled={isUploading}
                            sx={{
                                textTransform: "none",
                                fontWeight: 600,
                            }}
                        >
                            {isPending && <CircularProgress size={20} color='inherit' sx={{ mr: 1 }} />}
                            {selectedReel ? "Update Reel" : "Add Reel"}
                        </Button>
                    </DialogActions>
                </form>
            </FormProvider>
        </Dialog>
    )
}

export default AddEditModal
