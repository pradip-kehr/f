import { useState } from "react";
import Chart from "react-apexcharts";
import { Box, Typography, Grid, Card, CardContent, useTheme, List, ListItem, ListItemText, ListItemIcon, Chip, alpha, CardHeader, IconButton, ToggleButtonGroup, ToggleButton, Skeleton } from "@mui/material";
import hoc from "@/components/common/HOC";
import { useGetDailyActiveUsers, useGetNewReels, useGetReelsLikes, useGetReelsViews, useGetTopCourseSubscribers, useGetTopHashtag, useGetUsersCounts } from "@/services/dashboard";
import LineGraphSkeleton from "./Skeleton/LineGraphSkeleton";
import BarChartSkeleton from "./Skeleton/BarGraphSkeleton";

import People from "@mui/icons-material/People";
import Favorite from "@mui/icons-material/Favorite";
import MoreVert from "@mui/icons-material/MoreVert";
import TrendingUp from "@mui/icons-material/TrendingUp";
import Assignment from "@mui/icons-material/Assignment";
import LocalOffer from "@mui/icons-material/LocalOffer";
import Visibility from "@mui/icons-material/Visibility";
import AddToQueue from "@mui/icons-material/AddToQueue";

interface DashboardCardProps {
	title: string;
	value: string;
	trend?: number;
	icon: React.ReactNode;
	color: string;
}

const DashboardContent = ({ someFunc, children }: { someFunc: () => void; children: React.ReactNode }) => {
	const theme = useTheme();
	someFunc();
	const [interval, setInterval] = useState<"day" | "week" | "month">("week");

	const { data: userCounts, isLoading } = useGetUsersCounts(interval);

	const { data: dailyActive, isPending: dailyActivePending } = useGetDailyActiveUsers(interval);
	const { data: reelsViews, isPending: reelsViewsPending } = useGetReelsViews(interval);
	const { data: reelsLikes, isPending: reelsLikesPending } = useGetReelsLikes(interval);
	const { data: newReels, isPending: newReelsPending } = useGetNewReels(interval);
	const { data: courses, isPending: coursesPending } = useGetTopCourseSubscribers(interval);
	const { data: hashtags, isPending: hashtagsPending } = useGetTopHashtag(interval);

	// 🔑 Helper: convert API response to Apex series format
	const toSeries = (name: string, points?: any[]) => {
		if (!points) return [{ name, data: [] }];
		return [{ name, data: points.map((p) => [Number(p.x), p.y]) }];
	};

	// Base line chart
	const chartOptions = {
		chart: {
			type: "line" as const,
			toolbar: { show: false },
			fontFamily: theme.typography.fontFamily,
			zoom: { enabled: false },
			foreColor: theme.palette.text.secondary,
		},
		grid: {
			borderColor: theme.palette.divider,
			strokeDashArray: 3,
			xaxis: {
				lines: {
					show: false,
				},
			},
		},
		stroke: {
			curve: "smooth" as const,
			width: 3,
		},
		xaxis: {
			type: "datetime" as const,
			axisBorder: { show: false },
			axisTicks: { show: false },
			labels: {
				format: "dd MMM",
			},
		},
		yaxis: {
			labels: {
				formatter: (val: number) => val.toFixed(0),
			},
		},
		tooltip: {
			theme: theme.palette.mode,
			x: { format: "dd MMM yyyy" },
			style: {
				fontSize: "12px",
				fontFamily: theme.typography.fontFamily,
			},
		},
	};

	// 🔹 Daily Active Users (line chart)
	const dauOptions: any = {
		...chartOptions,
		colors: [theme.palette.primary.main],
		fill: {
			type: "gradient",
			gradient: {
				shade: theme.palette.mode,
				type: "vertical",
				opacityFrom: 0.5,
				opacityTo: 0,
				stops: [0, 100],
			},
		},
		markers: {
			size: 4,
			strokeWidth: 0,
			hover: { size: 5 },
		},
	};
	const dauSeries = toSeries(dailyActive?.getDailyActiveUsers?.name || "Daily Active Users", dailyActive?.getDailyActiveUsers?.data || []);

	if (dauSeries[0] && dauSeries[0].data.length > 1) {
		dauOptions.markers.discrete = [
			{
				seriesIndex: 0,
				dataPointIndex: 0,
				fillColor: theme.palette.background.paper,
				strokeColor: theme.palette.primary.main,
				size: 6,
			},
			{
				seriesIndex: 0,
				dataPointIndex: dauSeries[0].data.length - 1,
				fillColor: theme.palette.background.paper,
				strokeColor: theme.palette.primary.main,
				size: 6,
			},
		];
	}

	// 🔹 Bar chart base
	const barChartOptions = {
		...chartOptions,
		chart: { ...chartOptions.chart, type: "bar" as const },
		plotOptions: {
			bar: {
				borderRadius: 6,
				columnWidth: "50%",
				distributed: true,
				strokeWidth: 0,
			},
		},
		legend: {
			show: false,
		},
		stroke: {
			width: 0,
		},
		dataLabels: {
			enabled: false,
		},
		fill: {
			type: "gradient",
			gradient: {
				shade: theme.palette.mode,
				type: "vertical",
				opacityFrom: 1,
				opacityTo: 1,
				stops: [0, 80],
			},
		},
	};

	// 🔹 Reels Views
	const reelsViewOptions: any = {
		...barChartOptions,
		colors: [theme.palette.info.main],
	};
	const reelsViewSeries = toSeries("Reels Views", reelsViews?.getReelsViews.data);

	// 🔹 Reels Likes
	const reelsLikeOptions: any = {
		...barChartOptions,
		colors: [theme.palette.success.main],
	};
	const reelsLikeSeries = toSeries("Reels Likes", reelsLikes?.getReelsLike.data);

	// 🔹 New Reels
	const newReelsOptions = {
		...barChartOptions,
		colors: [theme.palette.warning.main],
	};
	const newReelsSeries = toSeries("New Reels", newReels?.getNewReels.data);

	// Dashboard Cards Data
	const dashboardCards: DashboardCardProps[] = [
		{
			title: "Active Total Users",
			value: userCounts?.getUsersCounts?.active_users_count || "0",
			icon: <People />,
			color: theme.palette.primary.main,
		},
		{
			title: "New Users SignUp",
			value: userCounts?.getUsersCounts?.new_signup_users_count || "0",
			icon: <TrendingUp />,
			color: theme.palette.success.main,
		},
		{
			title: "Avg Daily Active Users",
			value: userCounts?.getUsersCounts?.daily_active_users_count || "0",
			icon: <People />,
			color: theme.palette.info.main,
		},
		{
			title: "Starter Level Users",
			value: userCounts?.getUsersCounts?.starter_user_count || "0",
			icon: <Assignment />,
			color: theme.palette.warning.main,
		},
		{
			title: "Member Level Users",
			value: userCounts?.getUsersCounts?.member_user_count || "0",
			icon: <Assignment />,
			color: theme.palette.secondary.main,
		},
	];

	const topCourses =
		courses?.getTopCourseSubscribers.map((c) => ({
			name: c.title,
			value: c.subscribe_count,
		})) || [];

	const topHashtags =
		hashtags?.getTopHashtag.map((h) => ({
			name: h.tag_name,
			value: h.tag_count,
		})) || [];

	const StatCardSkeleton = ({ color }: { color: string }) => {
		return (
			<Card
				sx={{
					height: "100%",
					background: `linear-gradient(135deg, ${alpha(color, 0.1)} 0%, ${alpha(color, 0.05)} 100%)`,
					border: `1px solid ${alpha(color, 0.2)}`,
				}}>
				<CardContent sx={{ p: 3 }}>
					{/* Top Icon Placeholder */}
					<Box
						sx={{
							display: "flex",
							alignItems: "center",
							justifyContent: "space-between",
							mb: 2,
						}}>
						<Box
							sx={{
								p: 1.5,
								borderRadius: 2,
								backgroundColor: alpha(color, 0.1),
								display: "flex",
								alignItems: "center",
								width: 40,
								height: 40,
							}}>
							<Skeleton variant="circular" width={24} height={24} />
						</Box>
					</Box>

					{/* Title Placeholder */}
					<Typography
						variant="h6"
						sx={{
							fontWeight: 600,
							mb: 1,
							fontSize: "0.9rem",
						}}>
						<Skeleton width="60%" height={18} />
					</Typography>

					{/* Value Placeholder */}
					<Typography variant="h4" sx={{ fontWeight: 700 }}>
						<Skeleton width="40%" height={32} />
					</Typography>
				</CardContent>
			</Card>
		);
	};

	const DashboardCard = ({ title, value, icon, color }: DashboardCardProps) => (
		<Card
			sx={{
				height: "100%",
				background: `linear-gradient(135deg, ${alpha(color, 0.1)} 0%, ${alpha(color, 0.05)} 100%)`,
				transition: "all 0.3s ease-in-out",
				border: `1px solid ${alpha(color, 0.2)}`,
				"&:hover": {
					transform: "translateY(-4px)",
					boxShadow: `0 12px 40px ${alpha(color, 0.15)}`,
				},
			}}>
			<CardContent sx={{ p: 3 }}>
				<Box
					sx={{
						display: "flex",
						alignItems: "center",
						justifyContent: "space-between",
						mb: 2,
					}}>
					<Box
						sx={{
							p: 1.5,
							borderRadius: 2,
							backgroundColor: alpha(color, 0.1),
							color: color,
							display: "flex",
							alignItems: "center",
						}}>
						{icon}
					</Box>
				</Box>
				<Typography
					variant="h6"
					sx={{
						fontWeight: 600,
						mb: 1,
						color: theme.palette.text.secondary,
						fontSize: "0.9rem",
					}}>
					{title}
				</Typography>
				<Typography variant="h4" sx={{ fontWeight: 700, color: theme.palette.text.primary }}>
					{value}
				</Typography>
			</CardContent>
		</Card>
	);

	const handleIntervalChange = (_: React.MouseEvent<HTMLElement>, newInterval: "day" | "week" | "month" | null) => {
		console.log(event);
		if (newInterval !== null) {
			setInterval(newInterval);
		}
	};

	return (
		<Box sx={{ p: 3 }}>
			{children}
			{/* Interval Selector */}
			<ToggleButtonGroup
				value={interval}
				exclusive
				onChange={handleIntervalChange}
				sx={{
					mb: 2,
					position: "relative",
					backgroundColor: "white",
					boxShadow: "0 8px 32px rgba(102, 126, 234, 0.1)",
					p: 0.5,
					borderRadius: "24px",
					"&::before": {
						content: '""',
						position: "absolute",
						top: "4px",
						left: interval === "week" ? "4px" : "calc(50% + 2px)",
						height: "calc(100% - 8px)",
						width: "calc(50% - 8px)",
						background: `linear-gradient(45deg, ${theme.palette.primary.light} 30%, ${theme.palette.primary.main} 90%)`,
						boxShadow: `0 4px 12px 0 ${alpha(theme.palette.primary.main, 0.3)}`,
						borderRadius: "20px",
						transition: "left 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
						zIndex: 1,
					},
				}}>
				<ToggleButton
					value="week"
					sx={{
						zIndex: 2,
						border: "none",
						borderRadius: "20px !important",
						py: 1,
						px: 4,
						fontWeight: 600,
						fontSize: "0.8rem",
						transition: "color 0.3s ease-in-out",
						background: "transparent !important",
            "&.Mui-selected": {
              color: "white",
            }
					}}>
					Weekly
				</ToggleButton>
				<ToggleButton
					value="month"
					sx={{
						zIndex: 2,
						border: "none",
						borderRadius: "20px !important",
						py: 1,
						px: 4,
						fontWeight: 600,
						fontSize: "0.8rem",
						transition: "color 0.3s ease-in-out",
						background: "transparent !important",
            "&.Mui-selected": {
              color: "white",
            }
					}}>
					Monthly
				</ToggleButton>
			</ToggleButtonGroup>
			<Box sx={{ mb: 4 }}>
				<Typography
					variant="h4"
					sx={{
						fontWeight: 700,
						color: theme.palette.text.primary,
						display: "inline-block",
					}}>
					Dashboard
				</Typography>
			</Box>

			{/* KPI Cards */}
			<Grid container spacing={3} sx={{ mb: 4 }}>
				{!isLoading &&
					dashboardCards.map((card, idx) => (
						<Grid size={{ xs: 12, sm: 3, md: 2.4 }} key={idx}>
							<DashboardCard {...card} />
						</Grid>
					))}
				{isLoading &&
					dashboardCards.map((_, idx) => (
						<Grid size={{ xs: 12, sm: 3, md: 2.4 }} key={idx}>
							<StatCardSkeleton color={theme.palette.primary.main} />
						</Grid>
					))}
			</Grid>

			{/* Charts Section */}
			<Grid container spacing={3}>
				{/* DAU Weekly */}
				{dailyActivePending && <LineGraphSkeleton theme={theme} />}
				{!dailyActivePending && (
					<Grid size={{ xs: 12, md: 6 }}>
						<Card
							sx={{
								height: "100%",
								transition: "all 0.3s ease-in-out",
								"&:hover": {
									boxShadow: `0 8px 32px ${alpha(theme.palette.primary.main, 0.1)}`,
								},
							}}>
							<CardHeader
								title={
									<Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
										<TrendingUp color="primary" />
										<Typography variant="h6" sx={{ fontWeight: 600 }}>
											{dailyActive?.getDailyActiveUsers?.name || "Daily Active Users"}
										</Typography>
									</Box>
								}
								action={
									<IconButton size="small">
										<MoreVert />
									</IconButton>
								}
							/>
							<CardContent>
								<Chart options={dauOptions} series={dauSeries} type="line" height={320} />
							</CardContent>
						</Card>
					</Grid>
				)}
				{reelsViewsPending && <BarChartSkeleton theme={theme} />}
				{!reelsViewsPending && (
					<Grid size={{ xs: 12, md: 6 }}>
						<Card
							sx={{
								height: "100%",
								transition: "all 0.3s ease-in-out",
								"&:hover": {
									boxShadow: `0 8px 32px ${alpha(theme.palette.info.main, 0.1)}`,
								},
							}}>
							<CardHeader
								title={
									<Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
										<Visibility color="info" />
										<Typography variant="h6" sx={{ fontWeight: 600 }}>
											{reelsViews?.getReelsViews?.name || "Reels Views Per Day"}
										</Typography>
									</Box>
								}
								action={
									<IconButton size="small">
										<MoreVert />
									</IconButton>
								}
							/>
							<CardContent>
								<Chart options={reelsViewOptions} series={reelsViewSeries} type="bar" height={320} />
							</CardContent>
						</Card>
					</Grid>
				)}

				{/* Top Games Subscribed */}
				{coursesPending && <LineGraphSkeleton theme={theme} />}
				{!coursesPending && (
					<Grid size={{ xs: 12, md: 6 }}>
						<Card>
							<CardHeader
								title={
									<Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
										<Assignment color="secondary" />
										<Typography variant="h6" sx={{ fontWeight: 600 }}>
											Top Games
										</Typography>
									</Box>
								}
							/>
							<CardContent>
								<List dense sx={{ overflowY: "auto", height: 300 }}>
									{topCourses.map((course, i) => (
										<ListItem key={i} divider sx={{ py: 2 }}>
											<ListItemIcon>
												<Chip label={i + 1} size="small" color={i === 0 ? "primary" : i === 1 ? "secondary" : "default"} variant={i < 2 ? "filled" : "outlined"} />
											</ListItemIcon>
											<ListItemText
												primary={
													<Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
														{course.name}
													</Typography>
												}
												secondary={`Enrolled Users: ${course.value}`}
											/>
										</ListItem>
									))}
								</List>
							</CardContent>
						</Card>
					</Grid>
				)}

				{/* Top Hashtags */}
				{hashtagsPending && <LineGraphSkeleton theme={theme} />}
				{!hashtagsPending && (
					<Grid size={{ xs: 12, md: 6 }}>
						<Card>
							<CardHeader
								title={
									<Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
										<LocalOffer color="warning" />
										<Typography variant="h6" sx={{ fontWeight: 600 }}>
											Top Hashtags
										</Typography>
									</Box>
								}
							/>
							<CardContent>
								<List dense sx={{ overflowY: "auto", height: 300 }}>
									{topHashtags.map((tag, i) => (
										<ListItem key={i} divider sx={{ py: 2 }}>
											<ListItemIcon>
												<Chip label={i + 1} size="small" color={i === 0 ? "warning" : i === 1 ? "info" : "default"} variant={i < 2 ? "filled" : "outlined"} />
											</ListItemIcon>
											<ListItemText
												primary={
													<Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
														{tag.name}
													</Typography>
												}
												secondary={`Reels Attached: ${tag.value}`}
											/>
										</ListItem>
									))}
								</List>
							</CardContent>
						</Card>
					</Grid>
				)}

				{/* Reels Likes per Day */}
				{reelsLikesPending && <BarChartSkeleton theme={theme} />}
				{!reelsLikesPending && (
					<Grid size={{ xs: 12, md: 6 }}>
						<Card>
							<CardHeader
								title={
									<Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
										<Favorite color="error" />
										<Typography variant="h6" sx={{ fontWeight: 600 }}>
											{reelsLikes?.getReelsLike?.name || "Reels Likes"}
										</Typography>
									</Box>
								}
							/>
							<CardContent>
								<Chart options={reelsLikeOptions} series={reelsLikeSeries} type="bar" height={280} />
							</CardContent>
						</Card>
					</Grid>
				)}

				{/* New Reels Created per Day */}
				{newReelsPending && <BarChartSkeleton theme={theme} />}
				{!newReelsPending && (
					<Grid size={{ xs: 12, md: 6 }}>
						<Card>
							<CardHeader
								title={
									<Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
										<AddToQueue color="success" />
										<Typography variant="h6" sx={{ fontWeight: 600 }}>
											{newReels?.getNewReels?.name || "New Reels Created"}
										</Typography>
									</Box>
								}
							/>
							<CardContent>
								<Chart options={newReelsOptions} series={newReelsSeries} type="bar" height={280} />
							</CardContent>
						</Card>
					</Grid>
				)}
			</Grid>
		</Box>
	);
};

export default hoc(DashboardContent);
