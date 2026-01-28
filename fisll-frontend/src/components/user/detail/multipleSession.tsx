import * as React from "react"
import { Tooltip, Stack, Accordion, AccordionDetails, AccordionSummary, Avatar, Box, CardContent, Divider, Skeleton, Typography, } from "@mui/material"

import AppleIcon from "@mui/icons-material/Apple"
import AndroidIcon from "@mui/icons-material/Android"
import ExpandMoreIcon from "@mui/icons-material/ExpandMore"
import StopCircleIcon from "@mui/icons-material/StopCircle"
import SmartphoneIcon from "@mui/icons-material/Smartphone"
import AppShortcutIcon from "@mui/icons-material/AppShortcut";
import PlayCircleIcon from "@mui/icons-material/PlayCircleOutline"

import {
    Timeline as MuiTimeline,
    TimelineItem,
    TimelineSeparator,
    TimelineConnector,
    TimelineContent,
    TimelineDot,
    TimelineOppositeContent,
} from "@mui/lab"
import { useUserEventActivityLog } from "@/services/user";
import { UserDataType } from "@/services/user/types";


type EventItem = {
    event_type: string
    event_time: string
    device_family?: string | null
    device_id?: string | null
    city?: string | null
    country?: string | null
}

function toDate(s: string) {
    if (!s) return new Date(Number.NaN)
    const looksLikeSQL = s.includes(" ") && !s.endsWith("Z")
    const normalized = looksLikeSQL ? s.replace(" ", "T") + "Z" : s
    const d = new Date(normalized)
    return isNaN(d.getTime()) ? new Date(s) : d
}

function formatTime(d: Date) {
    return d.toLocaleTimeString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        second: undefined,
    })
}

function formatDateHeading(d: Date) {
    return d.toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
    })
}

function secondsBetween(a: Date, b: Date) {
    return Math.max(0, Math.floor((b.getTime() - a.getTime()) / 1000))
}

function formatDuration(totalSeconds: number) {
    const m = Math.floor(totalSeconds / 60)
    const s = totalSeconds % 60
    if (m > 0) return `${m}m ${s}s`
    return `${s}s`
}

function pickPlatform(deviceFamily?: string | null) {
    if (!deviceFamily) return { label: "Mobile", icon: <SmartphoneIcon fontSize="small" /> }
    const df = deviceFamily.toLowerCase()
    if (df.includes("apple")) return { label: "iOS", icon: <AppleIcon fontSize="small" /> }
    if (df.includes("redmi") || df.includes("android"))
        return { label: "Android", icon: <AndroidIcon fontSize="small" /> }
    return { label: "Mobile", icon: <SmartphoneIcon fontSize="small" /> }
}

function isStartSession(e: EventItem) {
    return e.event_type?.trim() === "[Amplitude] Start Session"
}
function isEndSession(e: EventItem) {
    return e.event_type?.trim() === "[Amplitude] End Session"
}
function isAppOpened(e: EventItem) {
    return e.event_type?.includes("Application Opened")
}
function isAppBackgrounded(e: EventItem) {
    return e.event_type?.includes("Application Backgrounded")
}

function splitIntoSessions(events: EventItem[]) {
    const sorted = [...events].sort((a, b) => toDate(a.event_time).getTime() - toDate(b.event_time).getTime())
    const sessions: { events: EventItem[]; start: Date; end: Date }[] = []
    let current: EventItem[] = []

    for (let i = 0; i < sorted.length; i++) {
        const e = sorted[i]
        current.push(e)
        if (isEndSession(e) || isAppBackgrounded(e) || i === sorted.length - 1) {
            if (current.length > 0) {
                sessions.push({
                    events: current,
                    start: toDate(current[0].event_time),
                    end: toDate(current[current.length - 1].event_time),
                })
                current = []
            }
        }
    }
    return sessions
}

function eventIcon(e: EventItem) {
    if (isAppOpened(e) || isStartSession(e)) return <PlayCircleIcon fontSize="small" />
    if (isAppBackgrounded(e) || isEndSession(e)) return <StopCircleIcon fontSize="small" />
    if (e.event_type?.startsWith("view_") || e.event_type?.startsWith("view-/")) return null
    if (e.event_type?.startsWith("stay_")) return null
    return <AppShortcutIcon fontSize="small" />
}

const TimelineSession = ({
    user,
    filterMode = "all",
}: {
    user?: UserDataType
    filterMode?: "all" | "latest-session"
}) => {
    const { data: userEventActivityLog, isPending } = useUserEventActivityLog({ id: user?.id || "" })
    const allEvents = userEventActivityLog ?? []

    const sessions = React.useMemo(() => {
        const s = splitIntoSessions(allEvents)
        if (filterMode === "latest-session") {
          return [s.slice(-1)[0]].filter(Boolean)
        }        
        return s.sort((a, b) => b.start.getTime() - a.start.getTime())
      }, [allEvents, filterMode])

    // group sessions by date heading
    const groupedByDate = React.useMemo(() => {
        const map = new Map<string, typeof sessions>()
        sessions.forEach((s) => {
          const key = formatDateHeading(s.start)
          if (!map.has(key)) map.set(key, [])
          map.get(key)!.push(s)
        })
        // 🔽 sort grouped dates descending (latest date first)
        return Array.from(map.entries()).sort(
          (a, b) => new Date(b[0]).getTime() - new Date(a[0]).getTime()
        )
      }, [sessions])

    return (
        <Stack gap={3}>
            {isPending &&
                <>
                    <Typography variant="subtitle1" fontWeight={600}>
                        <Skeleton variant="text" width={120} />
                    </Typography>
                    <Accordion defaultExpanded>
                        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                            <Stack direction="row" alignItems="center" gap={2}>                                
                                <Avatar sx={{ bgcolor: "transparent" }}>
                                    <Skeleton variant="circular" width={40} height={40} />
                                </Avatar>                            
                                <Stack>
                                    <Typography variant="subtitle1" fontWeight={600}>
                                        <Skeleton variant="text" width={120} />
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        <Skeleton variant="text" width={200} />
                                    </Typography>
                                </Stack>
                            </Stack>
                        </AccordionSummary>                        
                    </Accordion>
                </>
            }
            {!isPending && groupedByDate.map(([date, daySessions]) => (
                <Stack key={date} gap={2}>
                    <Typography variant="subtitle2" color="text.secondary" sx={{ px: 1 }}>
                        {date}
                    </Typography>

                    {daySessions.map((s, idx) => {
                        const platform = pickPlatform(s.events[0]?.device_family)
                        const deviceId = s.events[0]?.device_id || "Unknown"
                        const duration = formatDuration(secondsBetween(s.start, s.end))

                        return (
                            <Accordion key={idx} defaultExpanded>
                                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                                    <Stack direction="row" alignItems="center" gap={2}>
                                        <Avatar sx={{ bgcolor: "primary.main", color: "primary.contrastText" }}>{platform.icon}</Avatar>
                                        <Stack>
                                            <Typography variant="subtitle1" fontWeight={600}>
                                                Mobile session
                                            </Typography>
                                            <Typography variant="body2" color="text.secondary">
                                                {duration} • Device: {deviceId.slice(0, 8)}…{deviceId.slice(-4)}
                                            </Typography>
                                        </Stack>
                                    </Stack>
                                </AccordionSummary>
                                <AccordionDetails>
                                    <Divider />
                                    <CardContent sx={{ p: 1 }}>
                                        <Box sx={{ maxHeight: "400px", overflowY: "auto" }}>
                                            <MuiTimeline sx={{ my: 0, py: 0 }}>
                                                {s.events
                                                    .slice()
                                                    .sort((a, b) => toDate(b.event_time).getTime() - toDate(a.event_time).getTime())
                                                    .map((e, idx, arr) => {
                                                        const isLast = idx === arr.length - 1
                                                        const t = toDate(e.event_time)
                                                        const icon = eventIcon(e)
                                                        const isAmplitude = e.event_type.startsWith("[Amplitude]")
                                                        return (
                                                            <TimelineItem key={`${e.event_time}-${idx}`}>
                                                                <TimelineOppositeContent sx={{ flex: 0.25, pr: 2 }}>
                                                                    <Typography variant="caption" color="text.secondary">
                                                                        {formatTime(t)}
                                                                    </Typography>
                                                                </TimelineOppositeContent>
                                                                <TimelineSeparator>
                                                                    <TimelineDot
                                                                        variant={icon ? "outlined" : "filled"}
                                                                        color="primary"
                                                                        sx={{
                                                                            width: 10,
                                                                            height: 10,
                                                                            borderWidth: 2,
                                                                            display: "flex",
                                                                            alignItems: "center",
                                                                            justifyContent: "center",
                                                                        }}
                                                                    >
                                                                        {icon ? (
                                                                            <Tooltip title={e.event_type}>
                                                                                <Box component="span" sx={{ display: "flex", color: "primary.main" }}>
                                                                                    {icon}
                                                                                </Box>
                                                                            </Tooltip>
                                                                        ) : null}
                                                                    </TimelineDot>
                                                                    {!isLast && (
                                                                        <TimelineConnector sx={{ bgcolor: "primary.main", opacity: 0.7, width: 2 }} />
                                                                    )}
                                                                </TimelineSeparator>
                                                                <TimelineContent sx={{ py: 0.75 }}>
                                                                    <Typography variant="body2" sx={{ fontWeight: isAmplitude ? 600 : 400 }}>
                                                                        {e.event_type}
                                                                    </Typography>
                                                                </TimelineContent>
                                                            </TimelineItem>
                                                        )
                                                    })}
                                            </MuiTimeline>
                                            {isPending && <Skeleton variant="rectangular" width={210} height={118} />}
                                        </Box>
                                    </CardContent>
                                </AccordionDetails>
                            </Accordion>
                        )
                    })}
                </Stack>
            ))}
            {!isPending && groupedByDate.length == 0 &&
                <Box sx={{ p: 3 }}>
                    <Stack gap={2}>
                        <Typography variant="subtitle2" color="text.secondary" sx={{ px: 1 }}>
                            No Session Found
                        </Typography>
                    </Stack>
                </Box>
            }
        </Stack>
    )
}

export default TimelineSession