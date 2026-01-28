import { useEffect, useState } from "react";
import { Box, Card, Typography, Button, IconButton, Chip, TextField, Grid, alpha, useTheme, Paper, Stack, Dialog, DialogTitle, DialogContent, DialogActions, InputAdornment, CircularProgress } from "@mui/material";
import { SystemSettingDataType } from "@/services/system-settings/type";
import LevelDialog from "./add-edit";
import { useDeleteSystemSetting, useGetSystemSettings } from "@/services/system-settings";
import useDebounce from "@/hooks/useDebounce";
import CustomPagination from "../common/CustomPagination";
import { LevelCardSkeleton } from "./LevelListLoader";
import { useParams } from "react-router";

import Edit from "@mui/icons-material/Edit";
import Delete from "@mui/icons-material/Delete";
import Search from "@mui/icons-material/Search";
import FilterList from "@mui/icons-material/FilterList";
import ContentCopy from "@mui/icons-material/ContentCopy";
import TipsAndUpdates from "@mui/icons-material/TipsAndUpdates";
import AddCircleOutline from "@mui/icons-material/AddCircleOutline";

export default function LevelManagement() {
	const theme = useTheme();
	const [levels, setLevels] = useState<SystemSettingDataType[]>([]);
	const [dialogOpen, setDialogOpen] = useState(false);
	const [dialogMode, setDialogMode] = useState<"create" | "edit" | "delete">("create");
	const { type } = useParams();
	const [selectedLevel, setSelectedLevel] = useState<SystemSettingDataType>();
	const [searchTerm, setSearchTerm] = useState("");
	const debouncedSearchTerm = useDebounce(searchTerm, 500);
	const [page, setPage] = useState(1);
	const [pageSize, setPageSize] = useState(20);
	const { data: levelsData, isPending } = useGetSystemSettings({ page, pageSize, search: debouncedSearchTerm, type: "levels" });
	const { mutate: deleteLevelMutation, isPending: isPendingDelete } = useDeleteSystemSetting(() => {
		setDialogOpen(false);
		setSelectedLevel(undefined);
	});

	useEffect(() => {
		setLevels(() => levelsData?.data || []);
	}, [levelsData]);

	const handlePageSizeChange = (newSize: number) => {
		setPageSize(newSize);
		setPage(1);
	};
	const handleChangePage = (_event: unknown, newPage: number) => {
		setPage(newPage);
	};
	const duplicateLevel = (data: SystemSettingDataType) => {
		setSelectedLevel({
			...data,
			id: "",
		});
		setDialogMode("create");
		setDialogOpen(true);
	};
	const deleteLevel = (id: string) => {
		if (!id || !type) return;
		deleteLevelMutation({ id, type });
	};

	const openEditDialog = (lvl: SystemSettingDataType) => {
		const copy: SystemSettingDataType = {
			...lvl,
			conditions: lvl.conditions?.map((c) => ({ ...c })),
		};
		setDialogMode("edit");
		setSelectedLevel(copy);
		setDialogOpen(true);
	};

	const openCreateDialog = () => {
		setDialogMode("create");
		setDialogOpen(true);
	};

	return (
		<Box sx={{ display: "flex", flexDirection: "column", gap: 2.5, minHeight: "100vh", backgroundColor: "background.default" }}>
			<Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2 }}>
				<TextField
					placeholder="Search levels..."
					value={searchTerm}
					fullWidth
					onChange={(e) => setSearchTerm(e.target.value)}
					sx={{ flexGrow: 1 }}
					slotProps={{
						input: {
							startAdornment: (
								<InputAdornment position="start">
									<Search color="action" />
								</InputAdornment>
							),
						},
					}}
				/>
				<Button
					onClick={openCreateDialog}
					startIcon={<AddCircleOutline />}
					variant="contained"
					sx={{
						borderRadius: 2,
						textTransform: "none",
						fontWeight: 800,
						boxShadow: "0 10px 24px rgba(37,99,235,0.35)",
					}}>
					Add
				</Button>
				{/* <Button */}
				{/*     onClick={saveNow} */}
				{/*     startIcon={<Save />} */}
				{/*     variant="outlined" */}
				{/*     disabled={!dirty} */}
				{/*     sx={{ */}
				{/*         borderRadius: 2, */}
				{/*         textTransform: "none", */}
				{/*         fontWeight: 800, */}
				{/*         borderWidth: 2, */}
				{/*     }} */}
				{/* > */}
				{/*     Save */}
				{/* </Button> */}
			</Box>
			{/* Updated to use tile grid listing */}
			<Box sx={{ mt: 1 }}>
				<Grid container spacing={2.5}>
					{!isPending &&
						levels.map((lvl) => (
							<Grid key={lvl.id} size={{ xs: 12 }}>
								<Card
									onClick={() => openEditDialog(lvl)}
									sx={{
										display: "flex",
										justifyContent: "space-between",
										position: "relative",
										p: 2,
										pl: 3,
										borderRadius: 1,
										cursor: "pointer",
										overflow: "hidden",
										transition: "all 0.2s ease",
										"&:hover": { transform: "translateY(-3px)", boxShadow: "0 16px 40px rgba(0,0,0,0.12)" },
										border: `1px solid ${alpha(lvl.color, 0.45)}`,
										background: theme.palette.mode === "dark" ? `linear-gradient(180deg, ${alpha(lvl.color, 0.14)} 0%, transparent 60%), ${alpha(theme.palette.background.paper, 0.4)}` : `linear-gradient(180deg, ${alpha(lvl.color, 0.06)} 0%, transparent 60%), #fff`,
									}}>
									{/* Accent bar */}
									<Box
										sx={{
											position: "absolute",
											left: 0,
											top: 0,
											bottom: 0,
											width: 6,
											background: `linear-gradient(135deg, ${alpha(lvl.color, 0.65)} 0%, ${alpha(lvl.color, 1)} 100%)`,
										}}
									/>

									<Stack spacing={1.25} direction="row" sx={{ flexGrow: 1, justifyContent: "space-between", mr: 2 }}>
										<Stack direction="row" alignItems="center" spacing={1.25}>
											<Typography variant="subtitle1" sx={{ fontWeight: 900, lineHeight: 1.2 }}>
												{lvl.name}
											</Typography>
											{!lvl.is_active && <Chip size="small" label="Inactive" variant="outlined" sx={{ ml: "auto", fontWeight: 800 }} />}
										</Stack>
										{/* <Typography variant="body2" color="text.secondary" 
                                        sx={{
                                            mb: 2,
                                            display: "-webkit-box",
                                            WebkitLineClamp: 2,
                                            WebkitBoxOrient: "vertical",
                                            overflow: "hidden",
                                        }}
>
                                        {lvl?.description || ''}
                                    </Typography> */}
										<Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", alignItems: "center" }}>
											<Chip label={`${lvl.conditions?.length || 0} rules`} size="small" />
											<Chip icon={<FilterList />} label={lvl.logic_type === "ALL" ? "All rules" : "Any rule"} size="small" color="secondary" variant="outlined" sx={{ fontWeight: 700 }} />
										</Stack>
									</Stack>

									{/* Actions */}
									<Stack direction="row" spacing={0.5}>
										{/* {!searchTerm && */}
										{/*     <> */}
										{/*         <IconButton */}
										{/*             size="small" */}
										{/*             onClick={(e) => { */}
										{/*                 e.stopPropagation() */}
										{/*                 moveLevel(lvl.id, "up") */}
										{/*             }} */}
										{/*             disabled={idx === 0} */}
										{/*             title="Move up" */}
										{/*             sx={{ "&:hover": { transform: "translateY(-2px)" } }} */}
										{/*         > */}
										{/*             <ArrowUpward fontSize="small" /> */}
										{/*         </IconButton> */}
										{/*         <IconButton */}
										{/*             title="Move down" */}
										{/*             size="small" */}
										{/*             onClick={(e) => { */}
										{/*                 e.stopPropagation() */}
										{/*                 moveLevel(lvl.id, "down") */}
										{/*             }} */}
										{/*             disabled={idx === levels.length - 1} */}
										{/*             sx={{ "&:hover": { transform: "translateY(2px)" } }} */}
										{/*         > */}
										{/*             <ArrowDownward fontSize="small" /> */}
										{/*         </IconButton> */}
										{/*     </> */}
										{/* } */}
										<IconButton title="Duplicate" size="small" sx={{ "&:hover": { scale: "1.05" } }}>
											<Edit fontSize="small" />
										</IconButton>
										<IconButton
											title="Duplicate"
											size="small"
											onClick={(e) => {
												e.stopPropagation();
												duplicateLevel(lvl);
											}}
											sx={{ "&:hover": { scale: "1.05" } }}>
											<ContentCopy fontSize="small" />
										</IconButton>
										<IconButton
											title="Delete"
											size="small"
											color="error"
											onClick={(e) => {
												e.stopPropagation();
												setDialogMode("delete");
												setSelectedLevel(lvl);
												setDialogOpen(true);
											}}
											sx={{ "&:hover": { rotate: "-6deg" } }}>
											<Delete fontSize="small" color="error" />
										</IconButton>
									</Stack>
								</Card>
							</Grid>
						))}
					{!isPending && levels?.length === 0 && (
						<Grid size={{ xs: 12 }}>
							<Paper
								sx={{
									p: 4,
									textAlign: "center",
									borderRadius: 3,
								}}>
								<TipsAndUpdates sx={{ fontSize: 48, color: theme.palette.text.secondary }} />
								<Typography sx={{ mt: 1 }} color="text.secondary">
									No levels to display. Try adjusting your search or add a new one.
								</Typography>
							</Paper>
						</Grid>
					)}
					{isPending &&
						[...new Array(3)].map((_, i) => (
							<Grid size={{ xs: 12 }} key={i}>
								<LevelCardSkeleton />
							</Grid>
						))}
				</Grid>
				<CustomPagination<SystemSettingDataType> filteredData={levels || []} page={page} limit={pageSize} total={levelsData?.total || 0} handlePageSizeChange={handlePageSizeChange} handleChangePage={handleChangePage} name="levels" pageSizeOptions={[20, 40, 80, 120]} />
			</Box>

			{/* Dialog for deleting a level (modified to also handle creation/editing via draft) */}
			{dialogMode === "delete" && (
				<Dialog open={dialogOpen} onClose={() => setDialogOpen(false)}>
					<DialogTitle>Confirm Delete</DialogTitle>
					<DialogContent>
						<Typography>Are you sure you want to delete the level "{selectedLevel?.name}"?</Typography>
						<Typography color="text.secondary" sx={{ mt: 1 }}>
							This action cannot be undone.
						</Typography>
					</DialogContent>
					<DialogActions>
						<Button disabled={isPendingDelete} onClick={() => setDialogOpen(false)}>
							Cancel
						</Button>
						<Button
							disabled={isPendingDelete}
							onClick={() => {
								if (selectedLevel?.id) {
									deleteLevel(selectedLevel.id);
								}
							}}
							color="error"
							variant="contained">
							{isPendingDelete && <CircularProgress size={20} color="inherit" />}
							Delete
						</Button>
					</DialogActions>
				</Dialog>
			)}
			{dialogOpen && (
				<LevelDialog
					open={dialogOpen && dialogMode !== "delete"}
					mode={dialogMode === "edit" ? "edit" : "create"}
					levels={levels}
					selectedLevel={selectedLevel}
					onClose={() => {
						setSelectedLevel(undefined);
						setDialogOpen(false);
					}}
				/>
			)}
		</Box>
	);
}
