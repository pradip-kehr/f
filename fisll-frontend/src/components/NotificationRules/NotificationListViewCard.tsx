import React, { useState } from "react";
import { ToggleButtonGroup, ToggleButton, Grid, List, Typography, Box, Paper, Stack, Chip, IconButton, Button, Link, useTheme, alpha } from "@mui/material";
import { NotificationsActive, GroupOff, BedtimeOff, School, EmojiEvents, MovieCreation, WbSunny, Delete, Edit, ViewModule, ViewList } from "@mui/icons-material";
import { notificationTypes, notificationFrequency, notificationConditionsOperator } from "./NotificationsExports";

interface NotificationRule {
	active: boolean;
	frequency: string;
	title: string;
	message: string;
	name: string;
	sk: string;
	pk: string;
	type: string;
	conditions: { operator: string; value: string };
}

interface NotificationRulesProps {
	rules: NotificationRule[];
	onDelete: (rule: NotificationRule) => void;
	onEdit: (rule: NotificationRule) => void;
	handleAddClick?: () => void;
}

const typeToIcon = {
	inactive_user: <NotificationsActive color="primary" />,
	friends: <GroupOff color="secondary" />,
	general: <WbSunny color="warning" />,
	course: <School color="success" />,
	starter_course: <EmojiEvents color="error" />,
	not_course_started: <BedtimeOff color="info" />,
	reel: <MovieCreation color="secondary" />,
};

const MESSAGE_TRUNCATE_LENGTH = 100;
const RuleBox = ({ rule, onDelete, onEdit }: { rule: NotificationRule; onDelete?: (rule: NotificationRule) => void; onEdit?: (rule: NotificationRule) => void }) => {
	const [expanded, setExpanded] = useState(false);
	const isTruncated = rule.message.length > MESSAGE_TRUNCATE_LENGTH;
	const displayedMessage = expanded ? rule.message : rule.message.slice(0, MESSAGE_TRUNCATE_LENGTH) + (isTruncated ? "..." : "");

	return (
		<Paper
			elevation={3}
			sx={{
				p: 2,
				position: "relative",
				height: "100%",
				transition: "box-shadow .2s, transform .2s",
				display: "flex",
				alignItems: "center",
				"&:hover": {
					boxShadow: 6,
					transform: "translateY(-2px)",
					bgcolor: "grey.100",
					".action-icons": { opacity: 1 },
				},
			}}>
			<Box display="flex" alignItems="center" gap={2}>
				{typeToIcon[rule.type as keyof typeof typeToIcon] || <NotificationsActive color="disabled" />}
				<Box flex="1" minHeight={100} sx={{ display: "flex", justifyContent: "center", flexDirection: "column" }}>
					<Typography variant="h6" fontWeight={700}>
						{notificationTypes.find((type) => type.value === rule.type)?.label}
					</Typography>
					<Typography variant="body2" color="text.secondary">
						{displayedMessage}
					</Typography>
					{isTruncated && (
						<Stack direction="row" spacing={1} alignItems="center">
							<Link component="button" variant="body2" underline="hover" onClick={() => setExpanded(!expanded)}>
								{expanded ? "Read Less" : "Read More"}
							</Link>
						</Stack>
					)}
					<Stack direction="row" spacing={1} mt={1}>
						<Chip label={`Frequency: ${notificationFrequency.find((type) => type.value === rule.frequency)?.label}`} size="small" />
						{rule.conditions && rule.conditions.operator && <Chip label={`Condition: ${notificationConditionsOperator.find((type) => type.value === rule.conditions.operator)?.label} ${rule.conditions.value}`} size="small" />}
						{!rule.active && <Chip label="Inactive" color="error" size="small" />}
						{rule.active && <Chip label="Active" color="success" size="small" />}
					</Stack>
				</Box>
				<Box
					className="action-icons"
					sx={{
						display: "flex",
						gap: 1,
						alignItems: "center",
						position: "absolute",
						right: 16,
						top: 12,
						opacity: 1,
						transition: "opacity .2s",
					}}>
					<IconButton onClick={() => onDelete?.(rule)} aria-label="delete" size="small" sx={{ color: "error.main" }}>
						<Delete />
					</IconButton>
					<IconButton onClick={() => onEdit?.(rule)} aria-label="exit" size="small" sx={{ color: "info.main" }}>
						<Edit />
					</IconButton>
				</Box>
			</Box>
		</Paper>
	);
};

const NotificationRules: React.FC<NotificationRulesProps> = ({ rules, onEdit, onDelete, handleAddClick }) => {
	const [view, setView] = useState<"grid" | "list">("grid");
	const theme = useTheme();
	return (
		<>
			<Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 5 }}>
				<ToggleButtonGroup
					value={view}
					exclusive
					onChange={(_, nextView) => {
						if (nextView !== null) setView(nextView);
					}}>
					<ToggleButton
						value="grid"
						aria-label="grid"
						sx={{
							textTransform: "none",
							fontWeight: 600,
							borderRadius: 2,
							px: 2,
							py: 1,
							display: "flex",
							gap: 1,
							"&.Mui-selected": {
								color: "primary.main",
								backgroundColor: alpha(theme.palette.primary.main, 0.1),
							},
						}}>
						<ViewModule />
						<Typography variant="body2" fontWeight="inherit">
							Grid View
						</Typography>
					</ToggleButton>
					<ToggleButton
						value="list"
						aria-label="list"
						sx={{
							textTransform: "none",
							fontWeight: 600,
							borderRadius: 2,
							px: 2,
							py: 1,
							display: "flex",
							gap: 1,
							"&.Mui-selected": {
								color: "primary.main",
								backgroundColor: alpha(theme.palette.primary.main, 0.1),
							},
						}}>
						<ViewList />
						<Typography variant="body2" fontWeight="inherit">
							List View
						</Typography>
					</ToggleButton>
				</ToggleButtonGroup>

				<Button variant="contained" color="primary" onClick={handleAddClick}>
					Add Rule
				</Button>
			</Box>

			{view === "grid" ? (
				<Grid container spacing={3}>
					{rules.map((rule) => (
						<Grid size={{ xs: 12, sm: 6, md: 4 }} key={rule.pk}>
							<RuleBox rule={rule} onEdit={() => onEdit(rule)} onDelete={() => onDelete(rule)} />
						</Grid>
					))}
				</Grid>
			) : (
				<List sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
					{rules.map((rule) => (
						<Stack key={rule.pk}>
							<RuleBox rule={rule} onEdit={() => onEdit(rule)} onDelete={() => onDelete(rule)} />
						</Stack>
					))}
				</List>
			)}
		</>
	);
};

export default NotificationRules;
