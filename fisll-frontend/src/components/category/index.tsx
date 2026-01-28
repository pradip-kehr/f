import { JSX, useEffect, useRef, useState } from "react";
import { Add, Edit, Delete, Search, Clear } from "@mui/icons-material";
import { Box, Typography, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, IconButton, Tooltip, TextField, InputAdornment, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, CircularProgress, Chip } from "@mui/material";

import { DeleteCategory, useGetCategories } from "@/services/categories";
import { Category, CONSTANT_CATEGORIES } from "@/services/categories/types";

import { getStatusColor } from "@/util";
import AddEditCategoryDialog from "./AddEdit";
import TableSkeleton from "../common/table-skeleton";
import CustomTableCell from "../common/CustomTableCell";
import CustomPagination from "../common/CustomPagination";

type CategoryType = Category;

const constantCategoryIds = Object.values(CONSTANT_CATEGORIES);

const CategoryList = (): JSX.Element => {
	const [page, setPage] = useState(1);
	const [search, setSearchTerm] = useState("");
	const [pageSize, setPageSize] = useState(10);
	const [totalCount, setTotalCount] = useState(0);
	const [isDeleting, setIsDeleting] = useState(false);
	const [debouncedSearch, setDebouncedSearch] = useState("");
	const [sortOrder, setOrder] = useState<"asc" | "desc">("asc");
	const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
	const [categories, setCategories] = useState<CategoryType[]>([]);
	const [sortBy, setSortBy] = useState<keyof CategoryType>("title");
	const [addEditDialogOpen, setAddEditDialogOpen] = useState(false);
	const [currentCategory, setCurrentCategory] = useState<CategoryType | null>(null);
	const [categoryToDelete, setCategoryToDelete] = useState<CategoryType | null>(null);

	const { data: categoriesData, isLoading: loading } = useGetCategories(page, pageSize, debouncedSearch);

	const debounceRef = useRef<NodeJS.Timeout | null>(null);

	useEffect(() => {
		if (categoriesData?.data) {
			setCategories(categoriesData.data || []);
			setTotalCount(categoriesData.total || 0);
		}
	}, [categoriesData]);

	useEffect(() => {
		if (debounceRef.current) clearTimeout(debounceRef.current);

		debounceRef.current = setTimeout(() => setDebouncedSearch(search), 400);

		return () => {
			if (debounceRef.current) clearTimeout(debounceRef.current);
		};
	}, [search]);

	const handleAddCategory = () => {
		setCurrentCategory(null);
		setAddEditDialogOpen(true);
	};

	const handleEditCategory = (category: CategoryType) => {
		console.log(`Edit category with id: ${category.id}`);
		setCurrentCategory(category);
		setAddEditDialogOpen(true);
	};

	const handleDeleteCategory = (category: CategoryType) => {
		setCategoryToDelete(category);
		setDeleteDialogOpen(true);
	};

	const handleConfirmDelete = async () => {
		if (categoryToDelete) {
			setIsDeleting(true);
			try {
				await DeleteCategory(categoryToDelete.id, () => {
					setDeleteDialogOpen(false);
					setCategoryToDelete(null);
				});
			} finally {
				setIsDeleting(false);
			}
		}
	};

	const handleRequestSort = (property: keyof CategoryType) => {
		const isAsc = sortBy === property && sortOrder === "asc";
		setOrder(isAsc ? "desc" : "asc");
		setSortBy(property);
	};

	const handleChangePage = (_event: unknown, newPage: number) => {
		setPage(newPage);
	};

	const handlePageSizeChange = (newSize: number) => {
		setPageSize(newSize);
		setPage(1);
	};

	const createSortHandler = (property: keyof CategoryType) => () => handleRequestSort(property);

	const paginatedCategories = categories; // Data is now paginated by the API

	return (
		<Box sx={{ p: 3 }}>
			<Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
				<Typography variant="h4" fontWeight={700}>
					Category Management
				</Typography>
				<Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
					<TextField
						placeholder="Search Categories..."
						value={search}
						onChange={(e) => setSearchTerm(e.target.value)}
						size="small"
						sx={{ width: 300 }}
						InputProps={{
							startAdornment: (
								<InputAdornment position="start">
									<Search sx={{ color: "text.disabled" }} />
								</InputAdornment>
							),
							endAdornment: search && (
								<InputAdornment position="end">
									<IconButton size="small" onClick={() => setSearchTerm("")}>
										<Clear sx={{ fontSize: "1rem" }} />
									</IconButton>
								</InputAdornment>
							),
						}}
					/>
					<Button variant="contained" startIcon={<Add />} onClick={handleAddCategory} sx={{ textTransform: "none", fontWeight: 600, borderRadius: 2 }}>
						Add Category
					</Button>
				</Box>
			</Box>

			<Paper sx={{ width: "100%", overflow: "hidden", borderRadius: 2, boxShadow: "0 8px 32px rgba(0,0,0,0.05)" }}>
				<TableContainer>
					<Table stickyHeader>
						<TableHead>
							<TableRow>
								<TableCell sx={{ fontWeight: 600, color: "#374151", pl: 4 }}>Title</TableCell>
								<TableCell sx={{ fontWeight: 600, color: "#374151" }}>Description</TableCell>
								<TableCell sx={{ fontWeight: 600, color: "#374151" }}>
									<CustomTableCell<CategoryType> property={"status"} order={sortOrder} orderBy={sortBy} createSortHandler={createSortHandler}>
										Status
									</CustomTableCell>
								</TableCell>
								<TableCell sx={{ fontWeight: 600, color: "#374151", textAlign: "center" }}>Actions</TableCell>
							</TableRow>
						</TableHead>
						<TableBody>
							{loading ? (
								<TableSkeleton columns={4} />
							) : paginatedCategories.length === 0 ? (
								<TableRow>
									<TableCell colSpan={4} align="center" sx={{ py: 5 }}>
										<Typography variant="body2" color="text.secondary">
											No categories found.
										</Typography>
									</TableCell>
								</TableRow>
							) : (
								paginatedCategories.map((category) => (
									<TableRow key={category.id} hover sx={{ "&:last-child td, &:last-child th": { border: 0 } }}>
										<TableCell component="th" scope="row" sx={{ pl: 4, fontWeight: 600 }}>
											{category.title}
										</TableCell>
										<TableCell sx={{ color: "text.secondary", maxWidth: 400 }}>{category.description}</TableCell>
										<TableCell>
											<Chip
												label={category.status}
												size="small"
												sx={{
													...getStatusColor(category.status),
													fontWeight: 600,
													textTransform: "capitalize",
												}}
											/>
										</TableCell>
										<TableCell sx={{ textAlign: "center" }}>
											{!constantCategoryIds.includes(category.title.toLowerCase() as CONSTANT_CATEGORIES) && (
												<>
													<Tooltip title="Edit Category">
														<IconButton onClick={() => handleEditCategory(category)} size="small">
															<Edit sx={{ color: "#1976d2" }} />
														</IconButton>
													</Tooltip>
													<Tooltip title="Delete Category">
														<IconButton onClick={() => handleDeleteCategory(category)} size="small">
															<Delete sx={{ color: "#DC2626" }} />
														</IconButton>
													</Tooltip>
												</>
											)}
										</TableCell>
									</TableRow>
								))
							)}
						</TableBody>
					</Table>
				</TableContainer>
				<Box sx={{ m: 4 }}>
					<CustomPagination<CategoryType> filteredData={paginatedCategories} page={page} limit={pageSize} total={totalCount} handlePageSizeChange={handlePageSizeChange} handleChangePage={handleChangePage} name="Categories" />
				</Box>
			</Paper>

			{/* Delete Confirmation Dialog */}
			<Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)} aria-labelledby="delete-confirmation-dialog-title">
				<DialogTitle id="delete-confirmation-dialog-title">Delete Category</DialogTitle>
				<DialogContent>
					<DialogContentText>
						Are you sure you want to delete the category "<strong>{categoryToDelete?.title}</strong>"? This action cannot be undone.
					</DialogContentText>
				</DialogContent>
				<DialogActions>
					<Button onClick={() => setDeleteDialogOpen(false)} color="inherit">
						Cancel
					</Button>
					<Button onClick={handleConfirmDelete} color="error" variant="contained" disabled={isDeleting}>
						{isDeleting ? <CircularProgress size={24} color="inherit" /> : "Delete"}
					</Button>
				</DialogActions>
			</Dialog>

			<AddEditCategoryDialog open={addEditDialogOpen} onClose={() => setAddEditDialogOpen(false)} category={currentCategory} />
		</Box>
	);
};

export default CategoryList;
