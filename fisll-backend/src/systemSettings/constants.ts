//Done
// import {
//     SystemSettingsLevel,
//     SystemSettingsBadges,
//     SystemSettingsSubTitle,
//     Titles,
// } from "../../models";
// import { SystemSettingsXp } from "../../models";
import { SystemSettingsLevel } from "../../db/models/SystemSettingsLevel";
import { SystemSettingsBadges } from "../../db/models/SystemSettingsBadges";
import { SystemSettingsSubTitle } from "../../db/models/SystemSettingsSubTitle";
import { Titles } from "../../db/models/Titles";
import { SystemSettingsXp } from "../../db/models/SystemSettingsXp";

export const LOGIC_TYPE = {
    ALL: "ALL",
    ANY: "ANY",
};
export const Frequency = {
    ONCE: "once",
    EVERY_TIME: "every_time",
};
export const SYSTEM_SETTINGS_TYPES = {
    LEVELS: "levels",
    BADGES: "badges",
    SUBTITLES: "subtitles",
    XP: "xp",
    TITLES: "titles",
};

export var MODEL_MAP: Record<string, any> = {
    [SYSTEM_SETTINGS_TYPES.XP]: SystemSettingsXp,
    [SYSTEM_SETTINGS_TYPES.LEVELS]: SystemSettingsLevel,
    [SYSTEM_SETTINGS_TYPES.BADGES]: SystemSettingsBadges,
    [SYSTEM_SETTINGS_TYPES.SUBTITLES]: SystemSettingsSubTitle,
    [SYSTEM_SETTINGS_TYPES.TITLES]: Titles,
};

export const TYPE_MAP: Record<string, string> = {
    [SYSTEM_SETTINGS_TYPES.LEVELS]: "levels",
    [SYSTEM_SETTINGS_TYPES.BADGES]: "badges",
    [SYSTEM_SETTINGS_TYPES.SUBTITLES]: "subtitles",
    [SYSTEM_SETTINGS_TYPES.XP]: "xp",
    [SYSTEM_SETTINGS_TYPES.TITLES]: "titles",
};

export const MODULE_METRICS: Record<string, Module> = {
    reels: {
        key: "reels",
        label: "Reels",
        metrics: {
            watched: { key: "watched", label: "Reels Watched", operation_type: "count" },
            liked: { key: "liked", label: "Reels Liked", operation_type: "count" },
            shared: { key: "shared", label: "Reels Shared", operation_type: "count" },
            comments: { key: "comments", label: "Reel Comments", operation_type: "count" },
            total_uploads: { key: "total_uploads", label: "Total Uploads", operation_type: "count" },
        },
    },
    courses: {
        key: "courses",
        label: "Games",
        metrics: {
            completed: { key: "completed", label: "Games Completed", operation_type: "count" },
            subscribed: { key: "subscribed", label: "Games Subscribed", operation_type: "count" },
            lessons_watched: { key: "lessons_watched", label: "Lessons Watched", operation_type: "count" },
            specific_courses: { key: "specific_courses", label: "User need to complete game", operation_type: "course" },
        },
    },
    challenge: {
        key: "challenge",
        label: "Challenge",
        metrics: {
            completed: { key: "completed", label: "Challenges Completed", operation_type: "count" },
            join_challenges: { key: "join_challenges", label: "Challenges Joined", operation_type: "count" },
            hashtags_used: { key: "hashtags_used", label: "Hashtags Used", operation_type: "count" },
            specific_challenges: { key: "specific_challenges", label: "Specific Challenge", operation_type: "challenge" },
            specific_hashtags_used: { key: "specific_hashtags_used", label: "Specific Hashtags Used", operation_type: "hash_tag" },
        },
    },
    level: {
        key: "level",
        label: "Level",
        metrics: {
            level_completed: { key: "level_completed", label: "Level Completed", operation_type: "level" },
        },
    },
    badge: {
        key: "badge",
        label: "Badge",
        metrics: {
            total_badge_achieved: { key: "total_badge_achieved", label: "Total Badges Achieved", operation_type: "count" },
            specific_badge: { key: "specific_badge", label: "Badge Achieved", operation_type: "badge" },
        },
    },
    sub_title: {
        key: "sub_title",
        label: "Sub-Title",
        metrics: {
            total_sub_title_achieved: { key: "total_sub_title_achieved", label: "Total Sub-Title Achieved", operation_type: "count" },
            specific_subtitle: { key: "specific_subtitle", label: "Sub-Title Achieved", operation_type: "sub_title" },
        },
    },
    xp: {
        key: "xp",
        label: "XP",
        metrics: {
            total_xp: { key: "total_xp", label: "Total XP Earned", operation_type: "count" },
        },
    },
};
interface Condition {
    module: string;
    metric: string;
    value: string | number;
    course?: { title?: string } | null;
    challenge?: { title?: string } | null;
    badge?: { title?: string } | null;
    sub_title?: { title?: string } | null;
    level?: { name?: string } | null;
}

interface Metric {
    key: string;
    label: string;
    operation_type: "count" | "course" | "challenge" | "badge" | "sub_title" | "level" | "hash_tag";
}
interface Module {
    key: string;
    label: string;
    metrics: Record<string, Metric>;
}
function toPresentTense(verb: string): string {
    const irregularVerbs: Record<string, string> = {
        watched: "watch",
        liked: "like",
        shared: "share",
        completed: "complete",
        subscribed: "subscribe",
        joined: "join",
        used: "use",
    };

    if (irregularVerbs[verb]) return irregularVerbs[verb];

    // generic fallback: remove trailing 'ed' only if word > 3 chars and ends with 'ed'
    if (verb.length > 3 && verb.endsWith("ed")) {
        return verb.slice(0, -2);
    }

    return verb;
}
export const generateMessage = (condition: Condition): string => {
    console.info("generateMessage", condition);
    const moduleDef = MODULE_METRICS[condition.module as keyof typeof MODULE_METRICS];
    if (!moduleDef) return "Unknown module";

    const metricDef = moduleDef.metrics[condition.metric as keyof typeof moduleDef.metrics];
    if (!metricDef) return "Unknown metric";

    // Handle specific entity types
    const specificMap: Record<string, string | undefined> = {
        course: condition?.course?.title,
        challenge: condition?.challenge?.title,
        badge: condition?.badge?.title,
        sub_title: condition?.sub_title?.title,
        level: condition?.level?.name,
    };

    if (["course", "challenge", "badge", "sub_title", "level"].includes(metricDef.operation_type)) {
        const name = specificMap[metricDef.operation_type];

        return name
            ? `User needs to complete ${metricDef.operation_type === "course" ? "game" : metricDef.operation_type} "${name}"`
            : `User needs to complete a specific ${metricDef.operation_type === "course" ? "game" : metricDef.operation_type}`;
    }

    // For count-based metrics, generate message dynamically
    if (metricDef.operation_type === "count") {
        const labelWords = metricDef.label.split(" ");
        if (labelWords.length >= 2) {
            const noun = labelWords[0].toLowerCase();
            const verb = labelWords[1].toLowerCase();
            const actionVerb = toPresentTense(verb);
            return `User needs to ${actionVerb} ${condition.value} ${noun}`;
        }
    }
    console.info("metricDef", metricDef);
    // fallback for unknown operation_type
    return `${metricDef.label}: ${condition.value}`;
};
export const OPERATORS = [
    { key: "lt", label: "<" },
    { key: "gt", label: ">" },
    { key: "eq", label: "=" },
    { key: "le", label: ">=" },
    { key: "ge", label: "<=" },
]

export const OPERATORS_MAP = {
    lt: "lt",
    gt: "gt",
    eq: "eq",
    lte: "lte",
    gte: "gte",
}


export const getProgressByOperator = ({ operator, earnedCount: earnedCount, target }: { operator: string, earnedCount: number, target: number }) => {
    let progress = 0;
    switch (operator) {
        case OPERATORS_MAP.eq:
            progress = earnedCount >= target ? 100 : (earnedCount / target) * 100;
            break;
        case OPERATORS_MAP.gt:
            progress = earnedCount > target ? 100 : (earnedCount / target) * 100;
            break;
        case OPERATORS_MAP.gte:
            progress = earnedCount >= target ? 100 : (earnedCount / target) * 100;
            break;
        default:
            progress = 0;
    }
    console.info("getProgressByOperator progress", progress, Math.min(Math.max(progress, 0), 100));
    return Math.min(Math.max(progress, 0), 100);
}
