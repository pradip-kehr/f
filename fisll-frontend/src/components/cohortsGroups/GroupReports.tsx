import { useState, useEffect, UIEvent } from "react"
import {
    Dialog,
    DialogTitle,
    DialogContent,
    IconButton,
    Typography,
    Box, 
    Avatar,
    useTheme,
    List,
    ListItem,
    ListItemText,
    ListItemAvatar,
    Skeleton} from "@mui/material"
import CloseIcon from "@mui/icons-material/Close"
import RefreshIcon from '@mui/icons-material/Refresh';
import ReportOffOutlinedIcon from '@mui/icons-material/ReportOffOutlined';
import AssessmentIcon from "@mui/icons-material/Assessment"
import { useGetGroupReports } from "@/services/cohortsGroup"

interface GroupReportsProps {
    open: boolean
    onClose: () => void
    group: any | null
}
interface Report {
    id: string;
    reason: string;
    createdAt: string;
    user: {
        id: string;
        username: string;
        profile_url: string;
        display_name: string;
    };
}

const ReportListItemSkeleton = () => (
    <ListItem alignItems="flex-start" sx={{ py: 2 }}>
        <ListItemAvatar>
            <Skeleton variant="circular" width={40} height={40} />
        </ListItemAvatar>
        <ListItemText
            primary={<Skeleton variant="text" width="30%" sx={{ fontSize: '1.25rem' }} />}
            secondary={
                <>
                    <Skeleton variant="text" width="50%" sx={{ mt: 0.5 }} />
                    <Skeleton variant="text" width="80%" sx={{ mt: 1 }} />
                </>
            }
        />
    </ListItem>
);

export default function GroupReports({ open, onClose, group }: GroupReportsProps) {
    const [page, setPage] = useState(1)
    const [pageSize] = useState(6) // Increased for better user experience
    const [allReports, setAllReports] = useState<Report[]>([])
    const [hasMore, setHasMore] = useState(true)
    const theme = useTheme();

    const { data: reportsData, isFetching, refetch } = useGetGroupReports(group?.id || "", page, pageSize)

    // Effect to reset state when the dialog is opened for a new group
    useEffect(() => {
        if (open) {
            setAllReports([]);
            setPage(1);
            setHasMore(true);
        }
    }, [open, group?.id]);

    // Effect to accumulate reports from fetches
    useEffect(() => {
        // This effect should only run when fetching for pagination, not on initial load/refresh
        if (reportsData?.data && page > 1) {
            setAllReports(prev => [...prev, ...reportsData.data]);
            if (reportsData.data.length < pageSize) {
                setHasMore(false);
            }
        }
        else if (reportsData?.data && page === 1) {
            setAllReports(reportsData.data);
        }
    }, [reportsData]);

    const handleScroll = (event: UIEvent<HTMLDivElement>) => {
        const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;
        if (scrollHeight - scrollTop <= clientHeight + 1 && hasMore && !isFetching) {
            setPage(prevPage => prevPage + 1);
        }
    };

    const handleRefresh = () => {
        // Reset state and trigger a refetch of the first page.
        setHasMore(true);
        if (page === 1) {
            refetch().then((result) => {
                setAllReports(result.data?.data || []);
            });
        } else {
            setPage(1); // Changing page will trigger the hook to refetch
        }
    };

    if (!group) {
        return null
    }

    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
            <DialogTitle>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <AssessmentIcon />
                        <Typography variant="h6">
                            Reports for: {group.name}
                        </Typography>
                    </Box>
                    <Box>
                        <IconButton onClick={handleRefresh} size="small">
                            <RefreshIcon />
                        </IconButton>
                        <IconButton onClick={onClose} size="small">
                            <CloseIcon />
                        </IconButton>
                    </Box>
                </Box>
            </DialogTitle>
            <DialogContent dividers onScroll={handleScroll} sx={{ height: '550px' }}>
                {(allReports.length > 0 || isFetching) ? (
                    <List sx={{ p: 0, position: 'relative' }}>
                        {allReports.map((report: Report, index: number) => (
                            <ListItem 
                                key={report.id} 
                                alignItems="flex-start"
                                divider={index < allReports.length - 1}
                                sx={{
                                    position: 'relative',
                                    overflow: 'hidden',
                                    py: 2,
                                    transition: 'background-color 0.3s ease',
                                    '&::before': {
                                        content: '""',
                                        position: 'absolute',
                                        left: 0,
                                        top: 0,
                                        width: '4px',
                                        height: '100%',
                                        backgroundColor: theme.palette.primary.main, // Using primary color for a softer look
                                        opacity: 0,
                                        transition: 'opacity 0.3s ease-in-out',
                                    },
                                    '&:hover': {
                                        backgroundColor: theme.palette.action.hover,
                                        '&::before': {
                                            opacity: 1,
                                        }
                                    },
                                }}
                            >
                                <ListItemAvatar>
                                    <Avatar alt={report.user.username} src={report.user.profile_url} sx={{ width: 40, height: 40 }} />
                                </ListItemAvatar>
                                <ListItemText
                                    primary={<Typography variant="h6" fontWeight="bold">{report.user.display_name || report.user.username}</Typography>}
                                    secondary={
                                        <>
                                            <Typography component="span" variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                                                Flagged on: {new Date(report.createdAt).toLocaleString()}
                                            </Typography>
                                            <Typography component="span" variant="body1" color="text.primary" sx={{ display: 'block', mt: 1 }}>
                                                <strong>Reason:</strong> {report.reason}
                                            </Typography>
                                        </>
                                    }
                                />
                            </ListItem>
                        ))}
                        {isFetching && (
                            Array.from(new Array(page === 1 ? 5 : 2)).map((_, index) => <ReportListItemSkeleton key={`skeleton-${index}`} />)
                        )}
                    </List>
                ) : (
                    <Box sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        height: '100%',
                        color: 'text.disabled',
                        textAlign: 'center',
                        p: 3
                    }}>
                        <ReportOffOutlinedIcon sx={{ fontSize: '5rem', mb: 2 }} />
                        <Typography variant="h6" component="p" sx={{ color: 'text.primary' }}>
                            All Clear!
                        </Typography>
                        <Typography>No reports have been filed for "{group.name}".</Typography>
                    </Box>
                )}
            </DialogContent>
        </Dialog>
    )
}