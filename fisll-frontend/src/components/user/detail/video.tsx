import * as React from "react"
import { Avatar, Box, Card, CardContent, Divider, Skeleton, Typography, Stack, Chip, Tooltip } from "@mui/material"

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

import AppleIcon from "@mui/icons-material/Apple";
import AndroidIcon from "@mui/icons-material/Android";
import SmartphoneIcon from "@mui/icons-material/Smartphone";
import StopCircleIcon from "@mui/icons-material/StopCircle";
import AppShortcutIcon from "@mui/icons-material/AppShortcut";
import PlayCircleIcon from "@mui/icons-material/PlayCircleOutline";

type EventItem = {
    event_type: string
    event_time: string // "YYYY-MM-DD HH:mm:ss.SSSSSS" or ISO
    device_family?: string | null
    device_type?: string | null
    device_id?: string | null
    ip_address?: string | null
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

function getLatestSession(events: EventItem[]) {
    // Sort ascending by time
    const sorted = [...events].sort((a, b) => toDate(a.event_time).getTime() - toDate(b.event_time).getTime())

    // Find the last start session marker
    let startIdx = -1
    for (let i = sorted.length - 1; i >= 0; i--) {
        if (isStartSession(sorted[i]) || isAppOpened(sorted[i])) {
            startIdx = i
            break
        }
    }

    if (startIdx === -1) {
        // fallback: return last ~10 events
        const tail = sorted.slice(-10)
        return {
            events: tail,
            start: toDate(tail[0]?.event_time || new Date().toISOString()),
            end: toDate(tail[tail.length - 1]?.event_time || new Date().toISOString()),
        }
    }

    // Find session end after start
    let endIdx = sorted.length - 1
    for (let j = startIdx + 1; j < sorted.length; j++) {
        if (isEndSession(sorted[j]) || isAppBackgrounded(sorted[j])) {
            endIdx = j
            break
        }
    }

    const slice = sorted.slice(startIdx, endIdx + 1)
    return {
        events: slice,
        start: toDate(slice[0].event_time),
        end: toDate(slice[slice.length - 1].event_time),
    }
}

function eventIcon(e: EventItem) {
    if (isAppOpened(e) || isStartSession(e)) return <PlayCircleIcon fontSize="small" />
    if (isAppBackgrounded(e) || isEndSession(e)) return <StopCircleIcon fontSize="small" />
    if (e.event_type?.startsWith("view_") || e.event_type?.startsWith("view-/")) return null // blue dot only
    if (e.event_type?.startsWith("stay_")) return null // blue dot only
    return <AppShortcutIcon fontSize="small" />
}

const TimelineSession = ({ user, filterMode = "all" }: {
    user?: UserDataType
    filterMode?: "all" | "latest-session"
}) => {
    const { data: userEventActivityLog, isPending } = useUserEventActivityLog({ id: user?.id || "" });
    const allEvents = userEventActivityLog ?? []
    const dataForUI = React.useMemo(() => {
        if (filterMode === "latest-session") {
            const s = getLatestSession(allEvents)
            return {
                events: s.events,
                start: s.start,
                end: s.end,
            }
        }
        // "all" mode: use the full array, get start/end across all
        const sortedAsc = [...allEvents].sort((a, b) => toDate(a.event_time).getTime() - toDate(b.event_time).getTime())
        const start = sortedAsc[0] ? toDate(sortedAsc[0].event_time) : new Date()
        const end = sortedAsc[sortedAsc.length - 1] ? toDate(sortedAsc[sortedAsc.length - 1].event_time) : start
        return { events: sortedAsc, start, end }
    }, [allEvents, filterMode])

    const dateHeading = dataForUI.events.length > 0 ? formatDateHeading(toDate(dataForUI.events[0].event_time)) : ""

    const platform = pickPlatform(dataForUI.events[0]?.device_family)
    const deviceId = dataForUI.events[0]?.device_id || "Unknown"
    const duration = formatDuration(secondsBetween(dataForUI.start, dataForUI.end))

    return (
        <Stack gap={2}>
            {/* Date Header */}
            <Typography variant="subtitle2" color="text.secondary" sx={{ px: 1 }}>
                {dateHeading}
            </Typography>

            {/* Session Summary */}
            <Card variant="outlined" sx={{ overflow: "hidden" }}>
                <CardContent>
                    <Stack direction="row" alignItems="center" gap={2}>
                        <Avatar sx={{ bgcolor: "primary.main", color: "primary.contrastText" }}>{platform.icon}</Avatar>
                        <Stack flex={1} gap={0.5}>
                            <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap">
                                <Typography variant="subtitle1" fontWeight={600}>
                                    Mobile session
                                </Typography>
                                <Chip size="small" color="default" variant="outlined" label={duration} />
                            </Stack>
                            <Typography variant="body2" color="text.secondary">
                                Family, OS: {platform.label} • Device ID: {deviceId.slice(0, 8)}…{deviceId.slice(-4)}
                            </Typography>
                            {dataForUI.events[0]?.city && (
                                <Typography variant="body2" color="text.secondary">
                                    {dataForUI.events[0].city}, {dataForUI.events[0].country}
                                </Typography>
                            )}
                        </Stack>
                    </Stack>
                </CardContent>
                <Divider />
                {/* Timeline */}
                <Box sx={{ px: { xs: 0, sm: 1 }, py: 1, maxHeight: "400px", overflowY: "scroll" }}>
                    <MuiTimeline sx={{ my: 0, py: 0 }}>
                        {dataForUI.events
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
                                                <TimelineConnector
                                                    sx={{
                                                        bgcolor: "primary.main",
                                                        opacity: 0.7,
                                                        width: 2,
                                                    }}
                                                />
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
            </Card>
        </Stack>
    )
}
export default TimelineSession