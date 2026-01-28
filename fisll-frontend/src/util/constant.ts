
export const MODULE_METRICS: { [key: string]: { key: string; label: string; metrics: { key: string; label: string; operation_type: string }[] } } = {
    reels: {
        key: "reels",
        label: "Reels",
        metrics: [
            { key: "watched", label: "Reels Watched", operation_type: "count" },
            { key: "liked", label: "Reels Liked", operation_type: "count" },
            { key: "shared", label: "Reels Shared", operation_type: "count" },
            { key: "comments", label: "Reel Comments", operation_type: "count" },
            { key: "total_uploads", label: "Total Uploads", operation_type: "count" },
        ],
    },
    courses: {
        key: "courses",
        label: "Games",
        metrics: [
            { key: "completed", label: "Games Completed", operation_type: "count" },
            { key: "subscribed", label: "Games Subscribed", operation_type: "count" },
            { key: "lessons_watched", label: "Lessons Watched", operation_type: "count" },
            { key: "specific_courses", label: "Complete Specific Game", operation_type: "course" },
        ],
    },
    challenge: {
        key: "challenge",
        label: "Challenge",
        metrics: [
            { key: "completed", label: "Challenges Completed", operation_type: "count" },
            { key: "join_challenges", label: "Challenges Joined", operation_type: "count" },
            { key: "hashtags_used", label: "Hashtags Used", operation_type: "count" },
            { key: "specific_challenges", label: "Join Specific Challenge", operation_type: "challenge" },
            { key: "specific_hashtags_used", label: "Create Challenge Using Specific Hashtags", operation_type: "hash_tag" },
        ],
    },
    level: {
        key: "level",
        label: "Level",
        metrics: [
            { key: "level_completed", label: "Level Completed", operation_type: "level" },
        ],
    },
    badge: {
        key: "badge",
        label: "Badge",
        metrics: [
            { key: "total_badge_achieved", label: "Total Badges Achieved", operation_type: "count" },
            { key: "specific_badge", label: "Badge Achieved", operation_type: "badge" },
        ],
    },
    sub_title: {
        key: "sub_title",
        label: "Sub-Title",
        metrics: [
            { key: "total_sub_title_achieved", label: "Total Sub-Title Achieved", operation_type: "count" },
            { key: "specific_subtitle", label: "Sub-Title Achieved", operation_type: "sub_title" },
        ],
    },
    xp: {
        key: "xp",
        label: "XP",
        metrics: [
            { key: "total_xp", label: "Total XP Earned", operation_type: "count" }
        ],
    },
    xp_nfc_tap: {
        key: "xp_nfc_tap",
        label: "XP NFC Tap",
        metrics: [
            { key: "nfc_tap", label: "NFC Tap Earned", operation_type: "tap" }
        ],
    },
};

export const OPERATORS = [
    { key: "gt", label: "Above" },
    { key: "eq", label: "Equals" },
    { key: "gte", label: "At least" },
];

export const LOGIN_STEPS = {
    SIGN_IN: "SIGN_IN",
    CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED: "CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED",
    MFA: "MFA",
    FORGET_PASSWORD: "FORGET_PASSWORD",
    CONFIRM_RESET_PASSWORD_WITH_CODE: "CONFIRM_RESET_PASSWORD_WITH_CODE",
    CONFIRM_SIGN_IN_WITH_CUSTOM_CHALLENGE: "CONFIRM_SIGN_IN_WITH_CUSTOM_CHALLENGE"
}