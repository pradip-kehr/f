import type React from "react";
import { useNavigate } from "react-router";
import { useEffect, useRef, useState } from "react";
import { Box, Typography, Card, CardContent, Grid, Button, Chip, Avatar, IconButton, Menu, MenuItem, TextField, InputAdornment, useTheme, alpha, capitalize, Skeleton, Tooltip } from "@mui/material";
import { AddCourseDialog } from "./AddCourseDialog";
import { COURSE_STATUS, CourseDataType } from "@/services/course/types";
import { useGetCourseCategories, useGetCourseList } from "@/services/course";
import CourseLoader from "./CourseLoader";
import CustomPagination from "../common/CustomPagination";
import { getStatusColor, STATUS } from "@/util";
import StarterCourseManagement from "./course-management";
import DotUpDownLoader from "../common/dot-loader";
import DeleteCourseModel from "./details/DeleteCourseModal";

import Add from "@mui/icons-material/Add";
import Lock from "@mui/icons-material/Lock";
import Edit from "@mui/icons-material/Edit";
import Book from "@mui/icons-material/Book";
import Delete from "@mui/icons-material/Delete";
import Search from "@mui/icons-material/Search";
import School from "@mui/icons-material/School";
import People from "@mui/icons-material/People";
import MoreVert from "@mui/icons-material/MoreVert";
import Visibility from "@mui/icons-material/Visibility";
import TrendingUp from "@mui/icons-material/TrendingUp";
import WorkspacePremium from "@mui/icons-material/WorkspacePremium";

const DEFAULT_PAGE_SIZE = 12;
export const CourseManagement = () => {
	const theme = useTheme();
	const [courses, setCourses] = useState<CourseDataType[]>([]);
	const [searchTerm, setSearchTerm] = useState("");
	const [selectedCategory, setSelectedCategory] = useState("all");
	const [selectedStatus, setSelectedStatus] = useState("all");
	const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
	const [selectedCourse, setSelectedCourse] = useState<CourseDataType>();
	const [addDialogOpen, setAddDialogOpen] = useState(false);
	const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
	const [page, setPage] = useState(1);
	const [pageSize, setRowsPerPage] = useState(DEFAULT_PAGE_SIZE);
	const [totalCount, setTotalCount] = useState(0);
	const [debouncedSearch, setDebouncedSearch] = useState("");
	const debounceRef = useRef<NodeJS.Timeout | null>(null);
	const navigate = useNavigate();
	const [requirementDialogOpen, setRequirementDialogOpen] = useState(false);

	const { data: categories, isPending: categoryPending } = useGetCourseCategories();
	useEffect(() => {
		if (debounceRef.current) clearTimeout(debounceRef.current);
		debounceRef.current = setTimeout(() => {
			setDebouncedSearch(searchTerm);
			setPage(1);
		}, 400);
		return () => {
			if (debounceRef.current) clearTimeout(debounceRef.current);
		};
	}, [searchTerm]);
	const handleChangePage = (_event: unknown, newPage: number) => {
		setPage(newPage);
	};
	const handlePageSizeChange = (newSize: number) => {
		setRowsPerPage(newSize);
		setPage(1);
	};
	const { data, isPending } = useGetCourseList({ page, limit: pageSize, search: debouncedSearch, category: selectedCategory, status: selectedStatus });
	useEffect(() => {
		setCourses(data?.data || []);
		setTotalCount(data?.total || 0);
	}, [JSON.stringify(data?.data)]);
	const handleDeleteModalClose = () => {
		setIsDeleteConfirmOpen(false);
		setSelectedCourse(undefined);
		handleMenuClose();
	};
	const handleMenuClick = (event: React.MouseEvent<HTMLElement>, course: CourseDataType) => {
		setAnchorEl(event.currentTarget);
		setSelectedCourse(course);
	};

	const handleMenuClose = () => {
		setAnchorEl(null);
		setSelectedCourse(undefined);
	};

	// const filteredCourses = courses.filter((course) => {
	//     const matchesSearch =
	//         course.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
	//         course.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
	//         course.instructor.toLowerCase().includes(searchTerm.toLowerCase())
	//     const matchesCategory = selectedCategory === "all" || course.category === selectedCategory
	//     const matchesStatus = selectedStatus === "all" || course.status === selectedStatus.toLowerCase()
	//
	//     return matchesSearch && matchesCategory && matchesStatus
	// })

	return (
		<Box sx={{ p: 3, minHeight: "100vh", backgroundColor: "background.default" }}>
			{/* Header */}
			<Box sx={{ mb: 4 }}>
				<Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 3 }}>
					<Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
						<Box
							sx={{
								borderRadius: 2,
								background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
								color: "white",
								display: "flex",
								alignItems: "center",
								justifyContent: "center",
								width: 40,
								aspectRatio: 1,
							}}>
							<Book />
						</Box>
						<Box>
							<Typography variant="h4" fontWeight={700} color="text.primary">
								Game Management
							</Typography>
							<Typography variant="body2" color="text.secondary">
								Create and manage your educational content
							</Typography>
						</Box>
					</Box>
					<Box sx={{ display: "flex", gap: 2 }}>
						<Button
							variant="outlined"
							startIcon={<Lock />}
							onClick={() => setRequirementDialogOpen(true)}
							sx={{
								borderRadius: 3,
								px: 3,
								py: 1.5,
								textTransform: "none",
								fontWeight: 600,
								borderColor: "#667eea",
								color: "#667eea",
								"&:hover": {
									borderColor: "#764ba2",
									backgroundColor: "rgba(102, 126, 234, 0.05)",
									transform: "translateY(-2px)",
								},
								transition: "all 0.3s ease",
							}}>
							Member Games
						</Button>
						<Button
							variant="contained"
							startIcon={<Add />}
							onClick={() => setAddDialogOpen(true)}
							sx={{
								borderRadius: 3,
								px: 3,
								py: 1.5,
								textTransform: "none",
								fontWeight: 600,
								boxShadow: "0 8px 32px rgba(102, 126, 234, 0.3)",
								"&:hover": {
									transform: "translateY(-2px)",
									boxShadow: "0 12px 40px rgba(102, 126, 234, 0.4)",
								},
								transition: "all 0.3s ease",
							}}>
							Add New Game
						</Button>
					</Box>
				</Box>

				{/* Stats Cards */}
				<Grid container spacing={3} sx={{ mb: 4 }}>
					{[
						{ label: "Total Games", value: data?.total || 0, icon: <School />, color: "#667eea" },
						{ label: "Active", value: data?.course_stats?.active_count || 0, icon: <Visibility />, color: "#10b981" },
						{ label: "In Draft", value: data?.course_stats?.draft_count || 0, icon: <Edit />, color: "#f59e0b" },
						{
							label: "Total Subscribers",
							value: data?.course_stats?.total_subscribers || 0,
							icon: <People />,
							color: "#ef4444",
						},
					].map((stat, index) => (
						<Grid size={{ xs: 12, sm: 6, md: 3 }} key={index}>
							<Card
								sx={{
									background: `linear-gradient(135deg, ${alpha(stat.color, 0.1)} 0%, ${alpha(stat.color, 0.05)} 100%)`,
									border: `1px solid ${alpha(stat.color, 0.2)}`,
									borderRadius: 3,
									transition: "all 0.3s ease",
									"&:hover": {
										transform: "translateY(-4px)",
										boxShadow: `0 12px 40px ${alpha(stat.color, 0.2)}`,
									},
								}}>
								<CardContent sx={{ p: 3 }}>
									<Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
										<Box>
											{isPending ? (
												<DotUpDownLoader size={3} color={stat.color} />
											) : (
												<Typography variant="h3" fontWeight={700} color={stat.color}>
													{stat.value}
												</Typography>
											)}
											<Typography variant="body2" color="text.secondary" fontWeight={500}>
												{stat.label}
											</Typography>
										</Box>
										<Box
											sx={{
												p: 0,
												borderRadius: 2,
												backgroundColor: alpha(stat.color, 0.1),
												color: stat.color,
												display: "flex",
												alignItems: "center",
												justifyContent: "center",
												width: 40,
												aspectRatio: 1,
											}}>
											{stat.icon}
										</Box>
									</Box>
								</CardContent>
							</Card>
						</Grid>
					))}
				</Grid>

				{/* Filters */}
				<Box sx={{ display: "flex", gap: 2, flexWrap: "wrap", alignItems: "center" }}>
					<TextField
						placeholder="Search games..."
						value={searchTerm}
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

					<Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
						<Chip
							key={"all"}
							label={"All"}
							onClick={() => setSelectedCategory("all")}
							variant={selectedCategory === "all" ? "filled" : "outlined"}
							sx={{
								borderRadius: 2,
								...(selectedCategory === "all" && {
									background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
									color: "white",
								}),
							}}
						/>
						{categoryPending
							? [...Array(4)].map((_, i) => <Skeleton key={i} variant="rounded" width={30} height={20} />)
							: categories?.data?.map((category) => (
									<Chip
										key={category?.id}
										label={category?.title}
										onClick={() => setSelectedCategory(category?.title)}
										variant={selectedCategory === category?.title ? "filled" : "outlined"}
										sx={{
											borderRadius: 2,
											...(selectedCategory === category?.title && {
												background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
												color: "white",
											}),
										}}
									/>
							  ))}
					</Box>

					<Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
						<Chip
							key={"all"}
							label={"All"}
							onClick={() => setSelectedStatus("all")}
							variant={selectedStatus === "all" ? "filled" : "outlined"}
							sx={{
								borderRadius: 2,
								...(selectedStatus === "all" && {
									background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
									color: "white",
								}),
							}}
						/>
						{Object.keys(COURSE_STATUS).map((status) => (
							<Chip
								key={status}
								label={capitalize(status)}
								onClick={() => setSelectedStatus(status)}
								variant={selectedStatus === status ? "filled" : "outlined"}
								sx={{
									borderRadius: 2,
									...(selectedStatus === status && {
										backgroundColor: "primary.main",
										color: "white",
									}),
								}}
							/>
						))}
					</Box>
				</Box>
			</Box>

			{/* Game Grid */}
			<Grid container spacing={3}>
				{isPending ? (
					<CourseLoader count={5} />
				) : (
					courses?.map((course) => (
						<Grid size={{ xs: 12, sm: 6, lg: 4 }} key={course.id}>
							<Card
								sx={{
									height: "100%",
									borderRadius: 3,
									overflow: "hidden",
									transition: "all 0.3s ease",
									cursor: "pointer",
									"&:hover": {
										transform: "translateY(-8px)",
										boxShadow: "0 20px 60px rgba(0, 0, 0, 0.15)",
									},
								}}
								onClick={() => {
									navigate(`/games/${course.id}`);
								}}>
								{/* Thumbnail */}
								<Box sx={{ position: "relative", height: 200, overflow: "hidden" }}>
									<img
										src={course.thumbnail || "/logo.png"}
										alt={course.title}
										style={{
											width: "100%",
											height: "100%",
											objectFit: course?.thumbnail ? "cover" : "contain",
											transition: "transform 0.3s ease",
											opacity: course?.thumbnail ? 1 : 0.5
										}}
									/>
									{course?.internal_process_status && course?.internal_process_status !== STATUS.complete.value && (
										<Chip
											label={`Video:${course?.internal_process_status}`}
											size="small"
											sx={{
												color: getStatusColor(course?.internal_process_status).color,
												backgroundColor: getStatusColor(course?.internal_process_status).backgroundColor,
												fontWeight: 600,
												position: "absolute",
												top: 12,
												left: 12,
												textTransform: "capitalize",
											}}
										/>
									)}
									<Box
										sx={{
											position: "absolute",
											top: 12,
											right: 12,
											display: "flex",
											gap: 1,
										}}>
										<Chip
											label={course?.is_active}
											size="small"
											sx={{
												backgroundColor: getStatusColor(course.is_active).backgroundColor,
												color: getStatusColor(course.is_active).color,
												backdropFilter: "blur(10px)",
												fontWeight: 600,
												textTransform: "capitalize",
											}}
										/>
										<IconButton
											size="small"
											onClick={(e) => {
												e.stopPropagation();
												handleMenuClick(e, course);
											}}
											sx={{
												backgroundColor: "rgba(255, 255, 255, 0.9)",
												backdropFilter: "blur(10px)",
												"&:hover": {
													backgroundColor: "rgba(255, 255, 255, 1)",
												},
											}}>
											<MoreVert />
										</IconButton>
									</Box>
								</Box>

								<CardContent sx={{ p: 3 }}>
									{/* Category & Rating */}
									<Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
										<Chip
											label={course?.category?.title}
											size="small"
											sx={{
												backgroundColor: alpha(theme.palette.primary.main, 0.1),
												color: "primary.main",
												fontWeight: 600,
											}}
										/>
									</Box>

									{/* Title & Description */}
									<Typography
										variant="h6"
										sx={{
											fontWeight: 700,
											mb: 1,
											display: "-webkit-box",
											WebkitLineClamp: 2,
											WebkitBoxOrient: "vertical",
											overflow: "hidden",
										}}>
										{course?.title}
									</Typography>
									<Typography
										variant="body2"
										color="text.secondary"
										sx={{
											mb: 2,
											display: "-webkit-box",
											WebkitLineClamp: 2,
											WebkitBoxOrient: "vertical",
											overflow: "hidden",
										}}>
										{course?.description}
									</Typography>

									{/* Instructor */}
									<Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
										<Avatar src={course.creator.profile_url} sx={{ width: 32, height: 32, mr: 1.5 }} />
										<Typography variant="body2" sx={{ fontWeight: 600 }}>
											{course.creator.display_name}
										</Typography>
									</Box>

									{/* Stats */}
									<Box sx={{ display: "flex", gap: 2, mb: 2 }}>
										<Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
											<School sx={{ fontSize: 16, color: "text.secondary" }} />
											<Typography variant="caption" color="text.secondary">
												{course.module_count} modules
											</Typography>
										</Box>
										{/* <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}> */}
										{/*     <PlayCircle sx={{ fontSize: 16, color: "text.secondary" }} /> */}
										{/*     <Typography variant="caption" color="text.secondary"> */}
										{/*         {course.totalContent} content */}
										{/*     </Typography> */}
										{/* </Box> */}
										{/* <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}> */}
										{/*     <AccessTime sx={{ fontSize: 16, color: "text.secondary" }} /> */}
										{/*     <Typography variant="caption" color="text.secondary"> */}
										{/*         {course.duration} */}
										{/*     </Typography> */}
										{/* </Box> */}
									</Box>

									{/* XP & Students */}
									<Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
										{course.gamification_level?.id && (
											<Tooltip title="Level Required">
												<Box
													sx={{
														display: "flex",
														alignItems: "center",
														gap: 0.5,
														p: "4px 8px",
														borderRadius: "16px",
														bgcolor: alpha(theme.palette.info.main, 0.1),
														border: `1px solid ${alpha(theme.palette.info.main, 0.2)}`,
													}}>
													<TrendingUp sx={{ fontSize: 16, color: "info.main" }} />
													<Typography variant="caption" sx={{ fontWeight: 600, color: "info.dark" }}>
														{course.gamification_level.name}
													</Typography>
												</Box>
											</Tooltip>
										)}
										{course?.gamification_badge?.id && (
											<Tooltip title="Badge Required">
												<Box
													sx={{
														display: "flex",
														alignItems: "center",
														gap: 1,
														p: "4px 8px",
														borderRadius: "16px",
														bgcolor: alpha(theme.palette.warning.main, 0.1),
														border: `1px solid ${alpha(theme.palette.warning.main, 0.2)}`,
													}}>
													<Avatar
														src={course.gamification_badge.image}
														alt={course.gamification_badge.title}
														sx={{ width: 18, height: 18, bgcolor: "transparent" }}
													/>
													<Typography variant="caption" sx={{ fontWeight: 600, color: "warning.dark" }}>
														{course.gamification_badge.title}
													</Typography>
												</Box>
											</Tooltip>
										)}
										{course.gamification_title?.id && (
											<Tooltip title="Title Required">
												<Box
													sx={{
														display: "flex",
														alignItems: "center",
														gap: 0.5,
														p: "4px 8px",
														borderRadius: "16px",
														bgcolor: alpha(theme.palette.secondary.main, 0.1),
														border: `1px solid ${alpha(theme.palette.secondary.main, 0.2)}`,
													}}>
													<WorkspacePremium sx={{ fontSize: 16, color: "secondary.main" }} />
													<Typography variant="caption" sx={{ fontWeight: 600, color: "secondary.dark" }}>
														{course.gamification_title.name}
													</Typography>
												</Box>
											</Tooltip>
										)}
									</Box>
									{course.subscriber_count > 0 && (
										<Typography variant="caption" color="text.secondary" sx={{ mt: 1.5, display: "inline-block" }}>
											{course.subscriber_count.toLocaleString()} students
										</Typography>
									)}
								</CardContent>
							</Card>
						</Grid>
					))
				)}
			</Grid>

			{/* Empty State */}
			{!courses.length && !isPending && (
				<Box
					sx={{
						display: "flex",
						flexDirection: "column",
						alignItems: "center",
						justifyContent: "center",
						py: 8,
					}}>
					<School sx={{ fontSize: 80, color: "text.disabled", mb: 2 }} />
					<Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
						No games found
					</Typography>
					<Typography variant="body2" color="text.disabled">
						Try adjusting your search or filters
					</Typography>
				</Box>
			)}
			<CustomPagination<CourseDataType> filteredData={courses || []} page={page} limit={pageSize} total={totalCount || 0} handlePageSizeChange={handlePageSizeChange} handleChangePage={handleChangePage} name="Games" pageSizeOptions={[12, 24, 48, 92]} />
			{/* Context Menu */}
			<Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleMenuClose} transformOrigin={{ horizontal: "right", vertical: "top" }} anchorOrigin={{ horizontal: "right", vertical: "bottom" }}>
				<MenuItem
					onClick={() => {
						navigate(`/games/${selectedCourse?.id}`);
					}}>
					<Edit sx={{ mr: 1 }} />
					Edit Game
				</MenuItem>
				<MenuItem onClick={() => setIsDeleteConfirmOpen(true)} sx={{ color: "error.main" }}>
					<Delete sx={{ mr: 1 }} />
					Delete Game
				</MenuItem>
			</Menu>
			{/* Add Game Dialog */}
			<AddCourseDialog open={addDialogOpen} onClose={() => setAddDialogOpen(false)} />
			{requirementDialogOpen && <StarterCourseManagement requirementDialogOpen={requirementDialogOpen} setRequirementDialogOpen={setRequirementDialogOpen} />}
			<DeleteCourseModel isDeleteConfirmOpen={isDeleteConfirmOpen} handleDeleteModalClose={handleDeleteModalClose} selectedCourse={selectedCourse} />
		</Box>
	);
};
