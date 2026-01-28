import { useEffect, useState } from 'react';
import { GoogleMap, Marker, useLoadScript } from '@react-google-maps/api';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    Avatar,
    Typography,
    Box,
    Chip,
    IconButton,
    List,
    ListItem,
    Badge,
    alpha,
    useTheme,
} from "@mui/material"

import { useGetPrayerForMap } from '@/services/prayers';
import { PrayerDataType } from '@/services/prayers/type';

import { formatDate, formatTime } from '@/util';

import Close from "@mui/icons-material/Close"
import Person from "@mui/icons-material/Person"
import AvTimer from "@mui/icons-material/AvTimer"
import AccessTime from "@mui/icons-material/AccessTime"
import SelfImprovement from "@mui/icons-material/SelfImprovement"

const containerStyle = {
    width: '100%',
    height: '400px',
};

const MapTab = () => {
    const theme = useTheme()
    const { isLoaded, loadError } = useLoadScript({
        googleMapsApiKey: import.meta.env.VITE_GOOGLE_API_KEY || ''
    });

    const [open, setOpen] = useState(false)
    const [user, setUser] = useState<PrayerDataType>()
    const [mapCenterLocation, setMapCenterLocation] = useState<{ lat: number, lng: number }>({ lat: 0, lng: 0 });
    
    const currentDate = new Date();
    const startDate = new Date(currentDate);
    startDate.setDate(currentDate.getDate() - 6)
    const { data: users } = useGetPrayerForMap({ page: 1, startDate: startDate.toISOString().split("T")[0], search: "", pageSize: 10, endDate: currentDate.toISOString().split("T")[0] });

    const handleMarkerClick = (marker: PrayerDataType) => {
        setUser(marker);
        handleClickOpen()
    }

    const handleClickOpen = () => {
        setOpen(true)
    }

    const handleClose = () => {
        setOpen(false)
        setUser(undefined)
    }

    useEffect(() => {
        if (users?.data?.length) {
            const lat = users?.data?.[0]?.latitude;
            const lng = users?.data?.[0]?.longitude;
            if (lat && lng)
                setMapCenterLocation({ lat: parseFloat(lat), lng: parseFloat(lng) });
        }
    }, [users]);

    if (loadError) return <div>Error loading maps</div>;
    if (!isLoaded) return <div>Loading Maps...</div>;

    return (
        <>
            <GoogleMap mapContainerStyle={containerStyle} center={mapCenterLocation} zoom={14}>
                {users?.data?.map((marker, index) => {
                    if (!marker?.latitude || !marker?.longitude) return null
                    console.log({ lat: parseFloat(marker?.latitude), lng: parseFloat(marker?.longitude) })
                    return (<Marker onClick={() => handleMarkerClick(marker)} position={{ lat: parseFloat(marker?.latitude), lng: parseFloat(marker?.longitude) }} key={index} />)
                })}
            </GoogleMap>
            <Dialog
                open={open}
                keepMounted
                onClose={handleClose}
                maxWidth="sm"
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: 3,
                        background: `linear-gradient(145deg, ${alpha(theme.palette.background.paper, 0.95)} 0%, ${alpha(theme.palette.background.default, 0.95)} 100%)`,
                        backdropFilter: "blur(10px)",
                        boxShadow: theme.shadows[24],
                    },
                }}
            >
                <DialogTitle
                    sx={{
                        background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.secondary.main} 100%)`,
                        color: "white",
                        position: "relative",
                        textAlign: "center",
                        py: 3,
                    }}
                >
                    <IconButton
                        onClick={handleClose}
                        sx={{
                            position: "absolute",
                            right: 8,
                            top: 8,
                            color: "white",
                        }}
                    >
                        <Close />
                    </IconButton>

                    <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
                        <Badge
                            overlap="circular"
                            anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                            badgeContent={
                                <Box
                                    sx={{
                                        width: 16,
                                        height: 16,
                                        borderRadius: "50%",
                                        bgcolor: "success.main",
                                        border: "2px solid white",
                                    }}
                                />
                            }
                        >
                            <Avatar
                                src={user?.user?.profile_url || "/default-user-profile.png"}
                                sx={{
                                    width: 80,
                                    height: 80,
                                    bgcolor: alpha(theme.palette.common.white, 0.2),
                                    fontSize: "2rem",
                                    border: "3px solid white",
                                }}
                            >
                                <Person sx={{ fontSize: "2.5rem" }} />
                            </Avatar>
                        </Badge>

                        <Box>
                            <Typography variant="h5" fontWeight="bold">
                                {user?.user?.first_name || ""} {user?.user?.last_name || ""}
                            </Typography>
                        </Box>
                    </Box>
                </DialogTitle>

                <DialogContent sx={{ p: 0 }}>
                    {/* Prayer Times Section */}
                    <Box sx={{ p: 3 }}>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
                            <SelfImprovement color="primary" />
                            <Typography variant="h6" fontWeight="bold">
                                Prayer Time
                            </Typography>
                            <Chip label={user?.createdAt?formatDate(user?.createdAt):"-"} size="small" icon={<AccessTime />} sx={{ ml: "auto" }} />
                        </Box>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
                            <SelfImprovement color="primary" />
                            <Typography variant="h6" fontWeight="bold">
                                Duration
                            </Typography>
                            <Chip label={formatTime(user?.time || 0)} size="small" icon={<AvTimer/>} sx={{ ml: "auto" }} />
                        </Box>
                        <List sx={{ py: 0 }}>
                            <ListItem
                                sx={{
                                    borderRadius: 2,
                                    mb: 1,
                                }}
                            >
                            </ListItem>
                        </List>
                    </Box>
                </DialogContent>
            </Dialog>
        </>
    );
}
export default MapTab;
