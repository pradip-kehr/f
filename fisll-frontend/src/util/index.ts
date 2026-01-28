import { match } from "path-to-regexp"
import { generateClient } from "aws-amplify/api"
import moment from "moment-timezone"
import {
    Dashboard,
    FormatListNumbered,
    Person,
    SelfImprovement,
    Book,
    NotificationAdd,
    Category as CategoryIcon,
} from "@mui/icons-material"
import SparkMD5 from 'spark-md5';
import SchoolIcon from "@mui/icons-material/School"
import SecurityIcon from "@mui/icons-material/Security"
import TheatersIcon from "@mui/icons-material/Theaters"
import AssignmentIcon from "@mui/icons-material/Assignment"
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents"
import VideogameAssetIcon from "@mui/icons-material/VideogameAsset"
import SettingsSuggestIcon from "@mui/icons-material/SettingsSuggest"
import SupervisedUserCircleIcon from "@mui/icons-material/SupervisedUserCircle"
import GroupsIcon from '@mui/icons-material/Groups';
import { toast } from "react-toastify"

import { COURSE_CONTENT_TYPES } from "@/services/course/types"
import NfcIcon from '@mui/icons-material/Nfc';

export const matchReactRouterRoute = (pattern: string, pathname: string): boolean => {
    const matcher = match(pattern, { decode: decodeURIComponent, end: true })
    return !!matcher(pathname)
}
export const getAvatarColor = (name?: string) => {
    if (!name) return "#8B5CF6"
    const colors = [
        "#8B5CF6",
        "#EC4899",
        "#10B981",
        "#F59E0B",
        "#3B82F6",
        "#EF4444",
        "#06B6D4",
        "#84CC16",
        "#F97316",
        "#6366F1",
    ]
    const index = name.charCodeAt(0) % colors.length
    return colors[index]
}
export const apiClient = generateClient({
    authMode: "userPool",
})

export const REFETCH_INTERVAL_SHORT = 1000 * 60
export const REFETCH_INTERVAL_MEDIUM = 5000 * 60
export const REFETCH_INTERVAL_LONG = 1000 * 60 * 60

export const getStatusColor = (status?: string) => {
    switch (status?.toLowerCase()) {
        case "active":
        case "approved":
        case "completed":
        case "complete":
        case "public":
            return { backgroundColor: "#DCFCE7", color: "#16A34A" }
        case "inactive":
        case "deleted":
        case "deactivate":
        case "rejected":
        case "auto_rejected":
        case "private":
            return { backgroundColor: "#FEE2E2", color: "#DC2626" }
        case "pending":
        case "in_review":
        case "suspend":
        case "friend":
            return { backgroundColor: "#FEF3C7", color: "#D97706" }
        case "uploading":
            return { backgroundColor: "##2196f3", color: "#2196f3" }
        case "paused":
            return { backgroundColor: "#ff9800", color: "#ff9800" }
        case "error":
            return { backgroundColor: "#f44336", color: "#fff" }
        case "cancelled":
            return { backgroundColor: "#efb429", color: "#efb429" }
        case "processing":
            return { backgroundColor: "#F3F4F6", color: "#3498db" }
        case "auto_approved":
            return { backgroundColor: "#f59e0b", color: "#fff" }
        default:
            return { backgroundColor: "#F3F4F6", color: "#6B7280" }
    }
}

export const formatDate = (
    dateString?: string,
    showTime: boolean = true,
    timeZone: string = moment.tz.guess(),
): string => {
    if (!dateString) return "N/A"

    const date = moment.tz(dateString, timeZone)
    return date.format(showTime ? "MMM D, YYYY h:mm A" : "MMM D, YYYY")
}
// export const phoneRegex = /^(\+?\d{1,4}[\s-]?)?(\(?\d{2,5}\)?[\s-]?)?\d{3,4}[\s-]?\d{4}$/
export const phoneRegex = /^\+\d{1,3}\d{7,10}$/
export const DRAWER_WIDTH = 223
export const COLLAPSED_WIDTH = 64
export const HEADER_HEIGHT = 64
// Helper function to get avatar initials from fullname
export const getAvatarInitials = (fullname?: string): string => {
    if (!fullname?.trim()) return "FS"
    const names = fullname.split(" ")
    if (names.length >= 2) {
        return `${names[0][0] || ""}${names[1][0] || ""}`.toUpperCase()
    }
    return fullname.substring(0, 2).toUpperCase()
}

export const getAllPermission = (status: boolean) => {
    return {
        can_create: status,
        can_delete: status,
        can_update: status,
        can_view: status,
    }
}

export const systemRole = ["admin", "tenantAdmin"]

export const passwordStrength = (password: string) => {
    let strength = 0
    if (password.length >= 8) strength++
    if (/[A-Z]/.test(password)) strength++
    if (/[a-z]/.test(password)) strength++
    if (/[0-9]/.test(password)) strength++
    if (/[^A-Za-z0-9]/.test(password)) strength++
    return strength
}

export const getPasswordStrengthColor = (strength: number) => {
    switch (strength) {
        case 0:
        case 1:
            return "#ef4444"
        case 2:
            return "#f59e0b"
        case 3:
            return "#eab308"
        case 4:
            return "#22c55e"
        case 5:
            return "#10b981"
        default:
            return "#6b7280"
    }
}

export const getPasswordStrengthText = (strength: number) => {
    switch (strength) {
        case 0:
        case 1:
            return "Very Weak"
        case 2:
            return "Weak"
        case 3:
            return "Fair"
        case 4:
            return "Good"
        case 5:
            return "Strong"
        default:
            return ""
    }
}
export const getRoleColor = (role: string) => {
    switch (role?.toLowerCase()) {
        case "admin":
            return "#ef4444"
        case "tenantadmin":
            return "#3b82f6"
        case "user":
            return "#10b981"
        default:
            return "#6b7280"
    }
}

export const pageSizeOptions = [10, 25, 50, 100]
export const DEFAULT_LIMIT = 10

// export const formatNumber = (num: number) => {
//     if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
//     if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
//     return num.toString()
// }
export const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)

    const secs = parseInt(`${seconds % 60}`)
    return `${mins}:${secs.toString().padStart(2, "0")}`
}

export const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return `${Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`
}

export const MAX_VIDEO_DURATION = 600
export function formatTime(seconds: number) {
    const days = Math.floor(seconds / (3600 * 24))
    seconds %= 3600 * 24
    const hours = Math.floor(seconds / 3600)
    seconds %= 3600
    const minutes = Math.floor(seconds / 60)
    seconds %= 60

    const timeUnits = [
        { label: "d", value: days },
        { label: "hr", value: hours },
        { label: "min", value: minutes },
        { label: "sec", value: seconds },
    ]

    // Filter out the units with a value of 0 and format the output
    return timeUnits
        .filter((unit) => unit.value > 0)
        .map((unit) => `${unit.value} ${unit.label}`)
        .join(" ")
}

export const SIDEBAR_DETAILS = {
    dashboard: {
        icon: Dashboard,
    },
    tenant: {
        icon: FormatListNumbered,
    },
    staff: {
        icon: SupervisedUserCircleIcon,
    },
    user: {
        icon: Person,
    },
    role: {
        icon: SecurityIcon,
    },
    prayer: {
        icon: SelfImprovement,
    },
    reels: {
        icon: TheatersIcon,
    },
    game: {
        icon: SchoolIcon,
    },
    all_games: {
        icon: Book,
    },
    task_submissions: {
        icon: AssignmentIcon,
    },
    challenges: {
        icon: EmojiEventsIcon,
    },
    system_setting: {
        icon: SettingsSuggestIcon,
    },
    gamification: {
        icon: VideogameAssetIcon,
    },
    notification_rule: {
        icon: NotificationAdd,
    },
    category: {
        icon: CategoryIcon,
    },
    nfc_tags: {
        icon: NfcIcon,
    },
    cohorts_groups: {
        icon: GroupsIcon,
    }
}

export const DEFAULT_USER_ROUTES = ["/", "/profile"]
export const getMimeType = (ext: string): string => {
    switch (ext.toLowerCase()) {
        case "jpg":
        case "jpeg":
            return "jpeg"
        case "png":
            return "png"
        case "webp":
            return "webp"
        case "gif":
            return "gif"
        default:
            return "application/octet-stream" // fallback
    }
}
export const downloadFile = async (url: string, filename: string) => {
    try {
        const response = await fetch(url)
        const blob = await response.blob()

        const blobUrl = window.URL.createObjectURL(blob)
        const link = document.createElement("a")
        link.href = blobUrl
        link.download = filename // Force download instead of opening
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)

        window.URL.revokeObjectURL(blobUrl) // Cleanup
    } catch (error) {
        console.error("Download failed:", error)
    }
}
export const STATUS = {
    active: { value: "active", label: "Active" },
    inactive: { value: "inactive", label: "Inactive" },
    deleted: { value: "deleted", label: "Deleted" },
    archived: { value: "archived", label: "Archived" },
    processing: { value: "processing", label: "Processing" },
    uploading: { value: "uploading", label: "Uploading" },
    in_review: { value: "in_review", label: "In Review" },
    draft: { value: "draft", label: "Draft" },
    pending: { value: "pending", label: "Pending" },
    approved: { value: "approved", label: "Approved" },
    rejected: { value: "rejected", label: "Rejected" },
    error: { value: "error", label: "Error" },
    completed: { value: "completed", label: "Completed" },
    complete: { value: "complete", label: "Complete" },
    auto_approved: { value: "auto_approved", label: "Auto Approved" },
    auto_rejected: { value: "auto_rejected", label: "Auto Rejected" },
    private: { value: "private", label: "Private" },
    public: { value: "public", label: "Public" },
    friend: { value: "friend", label: "Friend" },
}

export function validateFileType(fileType: string, allowedType: string): boolean {
    if (allowedType.endsWith("/*")) {
        const baseType = allowedType.split("/")[0] // "image"
        return fileType.startsWith(`${baseType}/`)
    }

    return fileType === allowedType
}

export const LEVELS = {
    starter: "starter",
    member: "member",
    premier: "premier",
}

export function formatDateForAmplitude(date: Date) {
    const yyyy = date.getFullYear()
    const mm = String(date.getMonth() + 1).padStart(2, "0") // Months start from 0
    const dd = String(date.getDate()).padStart(2, "0")
    const hh = String(date.getHours()).padStart(2, "0")
    return `${yyyy}${mm}${dd}T${hh}`
}

export function formatNumber(num: number): string {
    if (num < 1000) return num.toString()
    const units = ["", "k", "M", "B", "T"]
    const order = Math.floor(Math.log10(num) / 3)
    const unit = units[order] ?? ""
    const scaled = num / Math.pow(1000, order)
    return scaled % 1 === 0 ? `${scaled}${unit}` : `${scaled.toFixed(1)}${unit}`
}

export function format(seconds: number) {
    const date = new Date(seconds * 1000)
    const hh = date.getUTCHours()
    const mm = date.getUTCMinutes()
    const ss = pad(date.getUTCSeconds())
    if (hh) {
        return `${hh}:${pad(mm)}:${ss}`
    }
    return `${mm}:${ss}`
}

export function pad(string: string | number) {
    return `0${string}`.slice(-2)
}

export const handleAmplifyError = (error: { name: string; message?: string }) => {
    switch (error?.name) {
        case "CodeMismatchException":
            toast.error("Incorrect code. Please check the OTP and try again.")
            break
        case "ExpiredCodeException":
            toast.error("The code has expired. Please request a new one.")
            break
        case "NotAuthorizedException":
            toast.error("Unauthorized attempt. Please sign in again.")
            break
        case "UserNotFoundException":
            toast.error("User not found. Please check your credentials.")
            break
        case "TooManyFailedAttemptsException":
            toast.error("Too many failed attempts. Please try again later.")
            break
        case "InvalidParameterException":
            toast.error("Invalid parameters. Make sure all fields are correct.")
            break
        case "NetworkError":
            toast.error("Network error. Please check your internet connection.")
            break
        default:
            toast.error(error?.message || "Failed to sign in. Please try again.")
    }
}

export const getAcceptedFileTypes = (type: keyof typeof COURSE_CONTENT_TYPES) => {
    switch (type) {
        case COURSE_CONTENT_TYPES.video.value:
            return "video/mp4"
        case COURSE_CONTENT_TYPES.audio.value:
            return "audio/*"
        case COURSE_CONTENT_TYPES.image.value:
            return "image/*"
        case COURSE_CONTENT_TYPES.pdf.value:
            return "application/pdf"
        default:
            return "*/*"
    }
}

export const createImageBlob = (file: File) => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => {
            resolve(reader.result)
        }
        reader.onerror = reject
        reader.readAsDataURL(file)
    })
}

export const hashFileMD5 = async (file: File): Promise<string> => {
    const buffer = await file.arrayBuffer()
    const hexMd5 = SparkMD5.ArrayBuffer.hash(buffer)
    const rawBytes = new Uint8Array(hexMd5.match(/.{2}/g)!.map(byte => parseInt(byte, 16)))

    return btoa(String.fromCharCode(...rawBytes))
};
