import { useCallback, useEffect, useMemo, useState } from "react";
import VideoPicker from "@/components/common/video/video-picker";
import { useGetCourseCategories } from "@/services/course";
import { REEL_VISIBILITY, type ReelDataType } from "@/services/reel/type";
import { FormControl, FormHelperText, Grid, InputLabel, MenuItem, Select, TextField, Typography } from "@mui/material";
import { type UseMutateAsyncFunction } from "@tanstack/react-query";
import { type Control, Controller, type FieldErrors, type FieldValues, useWatch, useFormContext } from "react-hook-form";
import AddEditCategoryDialog from "@/components/category/AddEdit";
import TagInput, { OptionType } from "@/components/common/TagInput";
import { getSearchHashTags, useGetSearchHashTags } from "@/services/hashtags";

interface Props<T extends FieldValues = FieldValues> {
    control: Control<T>;
    errors: FieldErrors<T>;
    selectedReel?: Partial<ReelDataType> | null;
    generateVideoUploadUrl: UseMutateAsyncFunction<
        | {
            file_path: string; // return type
            signedUrl: string;
        }
        | undefined,
        Error,
        {
            name?: string;  // input type
            content_type?: string;
            file_type?: string;
            hash?: string;
        },
        unknown
    >;
    setUploadFile: React.Dispatch<React.SetStateAction<{ file?: File, hash?: string } | undefined>>;
    uploadFile?: { file?: File, hash?: string };
    generateSignUrlLoader: boolean;
}

const CreateReelFields = ({ control, errors, selectedReel, generateVideoUploadUrl, setUploadFile, uploadFile, generateSignUrlLoader }: Props) => {
    const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
    const { setValue } = useFormContext();
    const { data: categories, isLoading: categoryLoader } = useGetCourseCategories();
    const { data: searchHashTags } = useGetSearchHashTags("");

    const hashtagSuggestions = useMemo(() => {
        return (searchHashTags || []).map((hashtag) => {
            const tagWithoutHashtag = hashtag.tag_name.replace("#", "");

            return {
                value: tagWithoutHashtag,
                label: hashtag.tag_name,
            };
        });
    }, [searchHashTags]);

    const categoryValue = useWatch({ control, name: "category" });

    useEffect(() => {
        if (categoryValue === "add_custom_category") {
            setIsAddCategoryOpen(true);
            setValue("category", ""); // Reset the value so the dropdown doesn't show the "add" option as selected
        }
    }, [categoryValue, setValue]);

    const fetchTagsFromAPI = useCallback(
        async (input: string): Promise<OptionType[]> => {
            return getSearchHashTags(input).then((tags) => {
                // removes the hashtag symbol if user typed it
                if (input.startsWith("#")) {
                    input = input.slice(1);
                }

                return tags.map((tag) => {
                    const tagWithoutHashtag = tag.tag_name;
                    return { value: tagWithoutHashtag.replace("#", ""), label: tag.tag_name }
                });
            });
        },
        []
    );

    const createTagOnServer = (label: string): OptionType => {
        // In a real app, you might want to save the new tag to the server
        // and get a real ID. For now, we'll just create it locally.
        return { value: label, label };
    };

    return (
        <>
            <Grid size={{ xs: 12 }} sx={{ mt: 2 }}>
                <Controller
                    name="name"
                    control={control}
                    rules={{
                        required: "Title is required",
                        maxLength: {
                            value: 255,
                            message: "Title should not be greater then 255 character.",
                        },
                    }}
                    render={({ field }) => <TextField {...field} fullWidth type="text" label="Title" placeholder="Title" error={!!errors?.name} helperText={errors?.name?.message as string} sx={{ mb: 2 }} />}
                />
            </Grid>
            <Grid size={{ xs: 12 }}>
                <Controller
                    name="description"
                    control={control}
                    render={({ field }) => (
                        <TextField
                            {...field}
                            fullWidth
                            type="text"
                            multiline
                            rows={3}
                            label="Description"
                            placeholder="Description"
                            error={!!errors.description}
                            helperText={errors.description?.message as string}
                            // disabled={isLoading}
                            sx={{ mb: 2 }}
                        />
                    )}
                />
            </Grid>
            <Grid size={{ xs: 12 }}>
                <Controller
                    name="category"
                    control={control}
                    render={({ field }) => (
                        <FormControl fullWidth sx={{}}>
                            <InputLabel>Category</InputLabel>
                            <Select {...field} label="Category" error={!!errors?.category}>
                                {categoryLoader ? (
                                    <MenuItem
                                        sx={{
                                            textAlign: "center",
                                        }}>
                                        Loading...
                                    </MenuItem>
                                ) : (
                                    [
                                        <MenuItem key="add-custom" value="add_custom_category" sx={{ fontStyle: "italic", color: "primary.main" }}>
                                            + Add Custom Category
                                        </MenuItem>,
                                    ].concat(
                                        categories?.data?.map((category, index) => (
                                            <MenuItem key={index} value={category?.title}>
                                                {category?.title || ""}
                                            </MenuItem>
                                        )) || []
                                    )
                                )}
                            </Select>
                            <Typography variant="body2" color="error" sx={{ ml: 2 }}>
                                {errors?.category?.message as string}
                            </Typography>
                        </FormControl>
                    )}
                />
            </Grid>
            <Grid size={{ xs: 12 }}>
                <Controller
                    name="tags"
                    control={control}
                    render={({ field }) => {
                        const fieldValue: OptionType[] = (field.value || []).map((tag: string) => ({ value: tag, label: tag }));
                        return (
                            <TagInput
                                label="Tags"
                                fetchOptions={fetchTagsFromAPI}
                                value={fieldValue}
                                onChange={(next) => field.onChange(next.map(opt => opt.value))}
                                onCreate={createTagOnServer}
                                placeholder="Search or create tags..."
                                defaultOptions={hashtagSuggestions}
                            />
                        );
                    }}
                />
                <FormHelperText sx={{ color: "#6B7280", ml: 2 }}>Enter Tags. Press Enter to add them as tags</FormHelperText>
            </Grid>
            <Grid size={{ xs: 12 }}>
                <Controller
                    name="visibility"
                    control={control}
                    rules={{
                        required: "Visibility is required",
                    }}
                    render={({ field }) => (
                        <FormControl fullWidth>
                            <InputLabel>Visibility</InputLabel>
                            <Select {...field} label="Visibility" error={!!errors?.visibility} fullWidth name="visibility">
                                <MenuItem value="" disabled>Select visibility</MenuItem>
                                <MenuItem value={REEL_VISIBILITY.public.value}>{REEL_VISIBILITY.public.label}</MenuItem>
                                <MenuItem value={REEL_VISIBILITY.private.value}>{REEL_VISIBILITY.private.label}</MenuItem>
                                <MenuItem value={REEL_VISIBILITY.friend.value}>{REEL_VISIBILITY.friend.label}</MenuItem>
                            </Select>
                            <Typography variant="body2" color="error" sx={{ ml: 2 }}>
                                {errors?.visibility?.message as string}
                            </Typography>
                        </FormControl>
                    )}
                />
            </Grid>
            {!selectedReel?.id && (
                <>
                    <VideoPicker generateVideoUploadUrl={generateVideoUploadUrl} setUploadFile={setUploadFile} uploadFile={uploadFile} generateSignUrlLoader={generateSignUrlLoader} />
                    <Typography variant="body2" color="error" sx={{ ml: 2 }}>
                        {errors?.videoUrl?.message as string}
                    </Typography>
                </>
            )}
            <AddEditCategoryDialog open={isAddCategoryOpen} onClose={() => setIsAddCategoryOpen(false)} category={null} onSuccess={(data) => setValue("category", data?.data?.title)} disableStatus={true} />
        </>
    );
};

export default CreateReelFields;
