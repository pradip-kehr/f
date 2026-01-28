import { useNavigate, useParams } from "react-router"
import {
    Box,
    Container,
    Grid,
    Paper,
    Typography,
    CircularProgress,
    Alert,
    Avatar,
    Chip,
    IconButton,
    Stack
} from "@mui/material"
// import Chart from "react-apexcharts"
// import { useTheme } from "@mui/material/styles"
// import moment from "moment"

// Assuming a new hook to fetch a single tag's details
import { useGetNfcTag } from "@/services/nfcTag"
import { TARGET_TYPE } from "../types"

import VideogameAssetIcon from "@mui/icons-material/VideogameAsset"
import MovieIcon from "@mui/icons-material/Movie"
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents"
import PersonIcon from "@mui/icons-material/Person"
import { ArrowBack } from "@mui/icons-material"
import BadgeIcon from '@mui/icons-material/Badge';
import SubtitlesIcon from '@mui/icons-material/Subtitles';
import TollIcon from '@mui/icons-material/Toll';

const TargetInfo = ({ tag }: { tag: any }) => {
    let icon, title, name, image
    tag = tag.data
    switch (tag.target_type) {
        case TARGET_TYPE.GAME:
            icon = <VideogameAssetIcon />
            title = "Game"
            name = tag.course?.title
            image = tag.course?.thumbnail
            break
        case TARGET_TYPE.REEL:
            icon = <MovieIcon />
            title = "Reel"
            name = tag.reel?.name
            image = tag.reel?.thumbnail
            break
        case TARGET_TYPE.CHALLENGE:
            icon = <EmojiEventsIcon />
            title = "Challenge"
            name = tag.challenge?.title
            image = null // Assuming no image for challenge
            break
        case TARGET_TYPE.PROFILE:
            icon = <PersonIcon />
            title = "Profile"
            name = `${tag.profile?.first_name} ${tag.profile?.last_name}`
            image = tag.profile?.profile_url
            break
        case TARGET_TYPE.BADGE:
            icon = <BadgeIcon />
            title = "Badge"
            name = tag.badge?.title
            image = tag.badge?.image
            break
        case TARGET_TYPE.XP:
            icon = <TollIcon />
            title = "XP"
            name = tag.xp?.name
            image = null
            break
        case TARGET_TYPE.SUBTITLE:
            icon = <SubtitlesIcon />
            title = "Subtitle"
            name = tag.subtitle?.title
            image = null
            break
        default:
            return null
    }

    return (
        <Paper variant="outlined" sx={{ p: 3, display: "flex", alignItems: "center", gap: 3 }}>
            <Avatar src={image} sx={{ width: 80, height: 80 }} />
            <Box>
                <Chip icon={icon} label={title} size="small" color="primary" variant="outlined" sx={{ mb: 1 }} />
                <Typography variant="h5" fontWeight="bold">
                    {name}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                    Linked Target
                </Typography>
            </Box>
        </Paper>
    )
}

const NfcTagDetailComponent = () => {
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()
    const {
        data: tag,
        isLoading,
        isError,
    } = useGetNfcTag(id!)

    if (isLoading) {
        return (
            <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", height: "80vh" }}>
                <CircularProgress />
            </Box>
        )
    }

    if (isError || !tag) {
        return <Alert severity="error">Failed to load Smart Link details. Please try again.</Alert>
    }

    // const chartOptions: ApexCharts.ApexOptions = {
    //     chart: {
    //         type: "bar",
    //         toolbar: { show: false },
    //         fontFamily: theme.typography.fontFamily,
    //     },
    //     plotOptions: { bar: { borderRadius: 8, horizontal: false, columnWidth: "50%" } },
    //     dataLabels: { enabled: false },
    //     stroke: { show: true, width: 2, colors: ["transparent"] },
    //     xaxis: {
    //         categories: tag.daily_taps.map((tap: any) => moment(tap.date).format("MMM D")),
    //         labels: { style: { colors: theme.palette.text.secondary } },
    //     },
    //     yaxis: { title: { text: "Taps" }, labels: { style: { colors: theme.palette.text.secondary } } },
    //     fill: { opacity: 1 },
    //     tooltip: { y: { formatter: (val) => `${val} taps` } },
    //     colors: [theme.palette.primary.main],
    //     grid: { borderColor: theme.palette.divider, strokeDashArray: 3 },
    // }

    // const chartSeries = [{ name: "Daily Taps", data: tag.daily_taps.map((tap: any) => tap.count) }]

    console.log(tag, "TAGGGG");

    return (
        <Container maxWidth="lg" sx={{ py: 4 }}>
            <Stack direction="row" alignItems="center" spacing={2} mt={1} mb={1}>
                <IconButton onClick={() => navigate(`/nfc_tags/`)}>
                    <ArrowBack />
                </IconButton>
                <Typography variant="h4" gutterBottom fontWeight="bold">
                    Smart Link Analytics
                </Typography>
            </Stack>
            <Grid container spacing={4}>
                <Grid size={{ xs: 12 }}>
                    <TargetInfo tag={tag} />
                </Grid>
                <Grid size={{ xs: 12 }}>
                    <Paper variant="outlined" sx={{ p: 3 }}>
                        <Typography variant="h6" gutterBottom>
                            Daily Tap Performance
                        </Typography>
                        {/* <Chart options={chartOptions} series={chartSeries} type="bar" height={350} /> */}
                    </Paper>
                </Grid>
            </Grid>
        </Container>
    )
}

export default NfcTagDetailComponent