import { JSX, useEffect } from "react";
import { Close, Save } from "@mui/icons-material";
import { Controller, useForm } from "react-hook-form";
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField, Box, CircularProgress, MenuItem, FormControl, InputLabel, Select, alpha, useTheme } from "@mui/material";
import { Category } from "@/services/categories/types";
import { useCreateCategory, useUpdateCategory } from "@/services/categories";

type CategoryFormData = {
	title: string;
	description: string;
	status: string;
};

interface AddEditCategoryDialogProps {
	open: boolean;
	onClose: () => void;
	category: Category | null;
	onSuccess?: (data: any) => void;
	disableStatus?: boolean;
}

const AddEditCategoryDialog = ({ open, onClose, category, onSuccess, disableStatus = false }: AddEditCategoryDialogProps): JSX.Element => {
	const theme = useTheme();
	const {
		register,
		handleSubmit,
		reset,
		control,
		formState: { errors },
	} = useForm<CategoryFormData>({
		defaultValues: {
			title: "",
			description: "",
			status: "active",
		},
	});

	const { mutate: createCategory, isPending: isCreating } = useCreateCategory((data) => {
		onClose();
		onSuccess?.(data);
	});
	const { mutate: updateCategory, isPending: isUpdating } = useUpdateCategory(onClose);

	const isPending = isCreating || isUpdating;

	useEffect(() => {
		if (open) {
			if (category) {
				reset({ title: category.title, description: category.description, status: category.status });
			} else {
				reset({ title: "", description: "", status: "active" });
			}
		}
	}, [open, category, reset]);

	const onSubmit = (data: CategoryFormData) => {
		if (category) {
			updateCategory({ id: category.id, ...data });
		} else {
			createCategory(data);
		}
	};

	return (
		<Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
			<DialogTitle
				sx={{
					display: "flex",
					alignItems: "center",
					justifyContent: "space-between",
					borderBottom: `1px solid ${alpha(theme.palette.divider, 0.8)}`,
				}}
			>
				{category ? "Edit Category" : "Add New Category"}
				<Button onClick={onClose} startIcon={<Close />} sx={{ textTransform: "none" }}>
					Close
				</Button>
			</DialogTitle>
			<form onSubmit={handleSubmit(onSubmit)}>
				<DialogContent>
					<Box sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 1 }}>
						<TextField
							label="Category Title"
							{...register("title", { required: "Title is required" })}
							error={!!errors.title}
							helperText={errors.title?.message}
							fullWidth
						/>
						<TextField
							label="Description"
							{...register("description", { required: "Description is required" })}
							error={!!errors.description}
							helperText={errors.description?.message}
							fullWidth
							multiline
							rows={4}
						/>
						<Controller
							name="status"
							control={control}
							render={({ field }) => (
								<FormControl fullWidth error={!!errors.status}>
									<InputLabel>Status</InputLabel>
									<Select {...field} label="Status" disabled={disableStatus}>
										<MenuItem value="active">Active</MenuItem>
										<MenuItem value="draft">Draft</MenuItem>
										<MenuItem value="archived">Archived</MenuItem>
									</Select>
									{errors.status && <p style={{ color: theme.palette.error.main, margin: "3px 14px 0" }}>{errors.status.message}</p>}
								</FormControl>
							)}
						/>
					</Box>
				</DialogContent>
				<DialogActions sx={{ p: 2, borderTop: `1px solid ${alpha(theme.palette.divider, 0.8)}` }}>
					<Button onClick={onClose} color="inherit" variant="text" sx={{ textTransform: "none", fontWeight: 800 }}>
						Cancel
					</Button>
					<Button type="submit" variant="contained" disabled={isPending} startIcon={isPending ? <CircularProgress color="inherit" size={20} /> : <Save />}>
						{category ? "Save Changes" : "Add Category"}
					</Button>
				</DialogActions>
			</form>
		</Dialog>
	);
};

export default AddEditCategoryDialog;