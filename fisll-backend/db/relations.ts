import { ReelsHashtags } from "./models/ReelsHashtags"
import { HashTags } from "./models/HashTags";
import { Challenges } from "./models/Challenges";
import { NfcTags } from "./models/NfcTags";
import { ReelReport } from "./models/ReelReport";
import { Reels } from "./models/Reels";
import { BlockFriends } from "./models/BlockFriends";
import { UserGamificationHistory } from "./models/UserGamificationHistory";
import { Titles } from "./models/Titles";
import { Tenant } from "./models/Tenant";
import { Roles } from "./models/Role";
import { Permission } from "./models/Permission";
import { PermissionModules } from "./models/PermissionModules";
import { Pray } from './models/Pray';
import { Users } from './models/Users';
import { FriendRequest } from "./models/FriendRequest";
import { Comments } from "./models/Comments";
import { CourseSubscribers } from "./models/CourseSubscribers";
import { SystemSettingsLevel } from "./models/SystemSettingsLevel";
import { SystemSettingsSubTitle } from "./models/SystemSettingsSubTitle";
import { ChatUsers } from "./models/ChatUsers";
import { Courses } from "./models/Courses";
import { Category } from "./models/Category";
import { SystemSettingsBadges } from "./models/SystemSettingsBadges";
import { CourseModules } from "./models/CourseModules";
import { ModuleSections } from "./models/ModuleSections";
import { ForumReply } from "./models/ForumReplies";
import { Forum } from "./models/Forum";
import { Groups } from "./models/Groups";
import { ForumLike } from "./models/ForumLikes";
import { ForumFavourite } from "./models/ForumFavourites";
import { ForumReplyLike } from "./models/ForumReplyLikes";
import { QuestionAnswer } from "./models/QuestionAnswer";
import { Questions } from "./models/Questionnaire";
import { SectionProgress } from "./models/SectionProgress";
import { UserEarnXP } from "./models/UserEarnXP";
import { SystemSettingsXp } from "./models/SystemSettingsXp";
import { CourseTasks } from "./models/CourseTasks";
import { CourseProgress } from "./models/CompletedCourses";
import { GroupLeaveRequests } from "./models/GroupLeaveRequests";
import { CourseInstructor } from "./models/CourseInstructor";
import { GroupMembers } from "./models/GroupMembers";
import { Journals } from "./models/Journals";
import { Reports } from "./models/Reports";
import { CourseModuleReview } from "./models/CourseModuleReview";
import { ModuleConditions } from "./models/ModuleConditions";
import { GamiFicationProgress } from "./models/GamiFicationProgress";
import { ReferralEvidence } from "./models/ReferralEvidence";
import { ReelsWatch } from "./models/ReelsWatch";
import { NfcTagsHistory } from "./models/NfcTagsHistory";
import { CommentLike } from "./models/CommnetLike";


export const initRelations = () => {
    try {
        Users.hasMany(Pray, {
            foreignKey: 'user_id',
            as: 'prayers',
        });

        PermissionModules.hasMany(Permission, { foreignKey: 'module_id', constraints: false })
        Permission.belongsTo(PermissionModules, { foreignKey: 'module_id', constraints: false });

        Roles.hasMany(Permission, { foreignKey: 'role_id', constraints: false });
        Permission.belongsTo(Roles, { foreignKey: 'role_id', constraints: false });

        Tenant.belongsTo(Roles, { foreignKey: 'group', constraints: false });
        Roles.hasMany(Tenant, { foreignKey: 'group', constraints: false });

        Users.belongsTo(Roles, { foreignKey: 'group', as: 'role', constraints: false });
        Users.belongsTo(Titles, { foreignKey: 'current_title', as: 'current_title_info', constraints: false });
        Users.hasMany(UserGamificationHistory, { foreignKey: 'user_id', as: 'user_gamification_history', constraints: false });
        Users.hasMany(BlockFriends, { foreignKey: 'user_id', as: 'blockedUsers' });
        Roles.hasMany(Users, { foreignKey: 'group', as: 'users', constraints: false });

        Reels.belongsTo(Users, { foreignKey: 'created_by', as: 'creator', constraints: false })
        Reels.belongsTo(Users, { foreignKey: 'updated_by', as: 'updated_user', constraints: false })
        Reels.hasMany(ReelReport, { foreignKey: 'reel_id', as: 'reports', constraints: false })
        Reels.belongsToMany(HashTags, {
            through: ReelsHashtags,
            foreignKey: "reel_id",
            otherKey: "tag_id",
            as: "hashtags",
        });
        Reels.belongsTo(Challenges, { foreignKey: 'challenge_id', as: 'challenge', constraints: false });


        HashTags.belongsToMany(Reels, {
            through: ReelsHashtags,
            foreignKey: "tag_id",
            otherKey: "reel_id",
            as: "reels",
        });

        HashTags.hasMany(ReelsHashtags, {
            foreignKey: "tag_id",
            as: "reels_hashtags",
            constraints: false,
        });

        Pray.belongsTo(Users, { foreignKey: 'user_id', as: 'user', constraints: false })

        FriendRequest.belongsTo(Users, { foreignKey: 'sender_id', as: 'sender', constraints: false });
        FriendRequest.belongsTo(Users, { foreignKey: 'receiver_id', as: 'receiver', constraints: false });

        Comments.belongsTo(Users, { foreignKey: 'created_by', as: "creator", constraints: false });
        Comments.belongsTo(Comments, { foreignKey: 'parent_id', as: 'parent', constraints: false, });
        Comments.hasMany(Comments, { foreignKey: 'parent_id', as: 'replies', constraints: false, });
        Comments.belongsTo(Reels, { foreignKey: 'reel_id', as: "reel", constraints: false });
        Comments.hasMany(CommentLike, { foreignKey: 'comment_id', as: "commentLikes", constraints: false });
        CommentLike.belongsTo(Comments, { foreignKey: 'comment_id', as: "likedComment", constraints: false });
        CommentLike.belongsTo(Users, { foreignKey: 'user_id', as: "user", constraints: false });
        Reels.hasMany(Comments, { foreignKey: "reel_id", as: "user_comments", constraints: false });

        BlockFriends.belongsTo(Users, { foreignKey: 'user_id', as: "blocker", constraints: false })
        BlockFriends.belongsTo(Users, { foreignKey: 'blocked_user_id', as: "blocked", constraints: false })

        Users.hasMany(FriendRequest, { foreignKey: 'receiver_id', as: 'sentFriendRequest', constraints: false });
        Users.hasMany(FriendRequest, { foreignKey: 'sender_id', as: 'sentRequests' });
        Users.hasMany(Reels, { foreignKey: 'created_by', as: 'reels', constraints: false });
        Users.hasMany(Reels, { foreignKey: 'created_by', as: 'challenge_reels', constraints: false });
        Users.hasMany(CourseSubscribers, { foreignKey: 'user_id', as: 'subscribers', constraints: false });
        Users.belongsTo(SystemSettingsLevel, { foreignKey: 'current_level', as: "gamification_level", constraints: false });
        Users.belongsTo(SystemSettingsSubTitle, { foreignKey: 'current_sub_title', as: "gamification_sub_title", constraints: false });
        // Likes.belongsTo(Users, { foreignKey: 'created_by', as: "creator", constraints: false });

        ChatUsers.belongsTo(Users, { foreignKey: 'actor_id', as: 'actor', constraints: false });
        ChatUsers.belongsTo(Users, { foreignKey: 'target_user_id', as: 'target_user', constraints: false });

        Courses.belongsTo(Category, { foreignKey: 'category_id', as: 'category', constraints: false });
        Category.hasMany(Courses, { foreignKey: 'category_id', as: 'courses', constraints: false });
        Courses.belongsTo(Users, { foreignKey: 'created_by', as: 'creator', constraints: false });
        Courses.belongsTo(SystemSettingsLevel, { foreignKey: 'level_id', as: 'gamification_level', constraints: false });
        Courses.belongsTo(SystemSettingsBadges, { foreignKey: 'badge_id', as: 'gamification_badge', constraints: false });
        Courses.belongsTo(Titles, { foreignKey: 'title_id', as: 'gamification_title', constraints: false });
        Courses.hasMany(CourseSubscribers, { foreignKey: 'course_id', as: 'subscribers', constraints: false });
        Courses.hasMany(Courses, { foreignKey: 'parent_id', as: 'parent', constraints: false });

        CourseSubscribers.belongsTo(Courses, { foreignKey: 'course_id', as: 'course', constraints: false });
        CourseSubscribers.belongsTo(Users, { foreignKey: 'user_id', as: 'user', constraints: false });

        CourseModules.belongsTo(Courses, { foreignKey: 'course_id', as: 'course', constraints: false });
        CourseModules.belongsTo(Users, { foreignKey: 'created_by', as: 'creator', constraints: false });
        CourseModules.hasMany(ModuleSections, { foreignKey: 'module_id', as: 'sections', constraints: false });

        ModuleSections.belongsTo(Courses, { foreignKey: 'module_id', as: 'module', constraints: false });
        ModuleSections.belongsTo(Users, { foreignKey: 'created_by', as: 'creator', constraints: false });


        Forum.hasMany(ForumReply, { foreignKey: 'forum_id', as: 'replies', constraints: false });
        ForumReply.belongsTo(Forum, { foreignKey: 'forum_id', as: 'forum', constraints: false });
        Forum.belongsTo(Users, { foreignKey: 'user_id', as: 'user', constraints: false });
        Forum.belongsTo(Courses, { foreignKey: 'course_id', as: 'course', constraints: false });
        Forum.belongsTo(Groups, { foreignKey: 'group_id', as: 'group', constraints: false });
        Users.hasMany(Forum, { foreignKey: 'user_id', as: 'forums', constraints: false });

        ForumReply.belongsTo(Users, { foreignKey: 'user_id', as: 'user', constraints: false });
        Users.hasMany(ForumReply, { foreignKey: 'user_id', as: 'replies', constraints: false });

        Forum.hasMany(ForumLike, { foreignKey: 'forum_id', as: 'likes', constraints: false });
        ForumLike.belongsTo(Forum, { foreignKey: 'forum_id', as: 'forum', constraints: false });
        ForumLike.belongsTo(Users, { foreignKey: 'user_id', as: 'user', constraints: false });
        Users.hasMany(ForumLike, { foreignKey: 'user_id', as: 'likes', constraints: false });

        Forum.hasMany(ForumFavourite, { foreignKey: 'forum_id', as: 'favourites', constraints: false });
        ForumFavourite.belongsTo(Forum, { foreignKey: 'forum_id', as: 'forum', constraints: false })
        ForumFavourite.belongsTo(Users, { foreignKey: 'user_id', as: 'user', constraints: false })
        Users.hasMany(ForumFavourite, { foreignKey: 'user_id', as: 'favourites', constraints: false })

        ForumReply.hasMany(ForumReplyLike, { foreignKey: 'reply_id', as: 'reply_likes', constraints: false });
        ForumReplyLike.belongsTo(ForumReply, { foreignKey: 'reply_id', as: 'reply_like', constraints: false });
        ForumReplyLike.belongsTo(Users, { foreignKey: 'user_id', as: 'user', constraints: false });
        Users.hasMany(ForumReplyLike, { foreignKey: 'user_id', as: 'reply_likes', constraints: false });

        Questions.hasOne(QuestionAnswer, { foreignKey: 'question_id', as: 'answers', constraints: false });
        QuestionAnswer.belongsTo(Questions, { foreignKey: 'question_id', as: 'question', constraints: false });
        ModuleSections.hasMany(Questions, { foreignKey: 'section_id', as: 'questions', constraints: false });

        SectionProgress.belongsTo(ModuleSections, { foreignKey: 'section_id', as: 'section', constraints: false });
        SectionProgress.belongsTo(Users, { foreignKey: 'user_id', as: 'user', constraints: false });

        // Add these relationships for ModuleSections and SectionProgress
        ModuleSections.hasMany(SectionProgress, {
            foreignKey: 'section_id',
            as: 'sectionProgresses',
            constraints: false
        });

        // Add relationship between Users and SectionProgress if not already present
        Users.hasMany(SectionProgress, {
            foreignKey: 'user_id',
            as: 'sectionProgresses',
            constraints: false
        });

        // If you need to query from CourseModules to ModuleSections
        CourseModules.hasMany(ModuleSections, {
            foreignKey: 'module_id',
            as: 'moduleSections',
            constraints: false
        });

        ModuleSections.belongsTo(CourseModules, {
            foreignKey: 'module_id',
            as: 'course_module',
            constraints: false
        });

        Courses.hasMany(CourseModules, { foreignKey: 'course_id', as: 'course_modules', constraints: false });
        Challenges.belongsTo(Courses, { foreignKey: 'course_id', as: 'course', constraints: false });
        Challenges.hasMany(Reels, { foreignKey: 'challenge_id', as: 'reels', constraints: false });
        Challenges.belongsTo(Users, { foreignKey: 'created_by', as: 'creator', constraints: false });
        // Reels.belongsTo(Challenges, { foreignKey: 'challenge_id', as: 'challenge', constraints: false });

        UserEarnXP.belongsTo(Users, { foreignKey: 'user_id', as: 'user', constraints: false });
        Users.hasMany(UserEarnXP, { foreignKey: 'user_id', as: 'user_earn_xp', constraints: false });
        CourseModules.hasOne(UserEarnXP, { foreignKey: 'module_id', as: 'module_earn_xp', constraints: false });
        UserEarnXP.belongsTo(CourseModules, { foreignKey: 'module_id', as: 'module', constraints: false });
        UserEarnXP.belongsTo(Challenges, { foreignKey: 'challenge_id', as: 'challenge', constraints: false });
        UserEarnXP.belongsTo(SystemSettingsXp, { foreignKey: 'gamification_xp_id', as: 'gamification_xp', constraints: false });


        CourseTasks.belongsTo(Courses, { foreignKey: 'course_id', as: 'course', constraints: false });
        CourseTasks.belongsTo(CourseModules, { foreignKey: 'module_id', as: 'module', constraints: false });
        CourseTasks.belongsTo(ModuleSections, { foreignKey: 'section_id', as: 'section', constraints: false });
        CourseTasks.belongsTo(Users, { foreignKey: 'user_id', as: 'user', constraints: false });
        Users.hasMany(CourseTasks, { foreignKey: 'user_id', as: 'course_tasks', constraints: false });
        ModuleSections.hasMany(CourseTasks, { foreignKey: 'section_id', as: 'section_tasks', constraints: false });

        ReferralEvidence.belongsTo(Courses, { foreignKey: 'course_id', as: 'course', constraints: false });
        ReferralEvidence.belongsTo(CourseModules, { foreignKey: 'module_id', as: 'module', constraints: false });
        ReferralEvidence.belongsTo(ModuleSections, { foreignKey: 'section_id', as: 'section', constraints: false });
        ReferralEvidence.belongsTo(Users, { foreignKey: 'user_id', as: 'user', constraints: false });
        Users.hasMany(ReferralEvidence, { foreignKey: 'user_id', as: 'refere', constraints: false });

        Users.hasMany(ReelsWatch, { foreignKey: 'user_id', as: 'reels_watch', constraints: false });
        ReelsWatch.belongsTo(Users, { foreignKey: 'user_id', as: 'user', constraints: false });
        ReelsWatch.belongsTo(Reels, { foreignKey: 'reel_id', as: 'reel', constraints: false });

        ReelReport.belongsTo(Reels, { foreignKey: 'reel_id', as: 'reel', constraints: false });
        ReelReport.belongsTo(Users, { foreignKey: 'user_id', as: 'user', constraints: false });

        ReelsHashtags.belongsTo(HashTags, { foreignKey: 'tag_id', as: 'tag', constraints: false });

        ModuleConditions.belongsTo(SystemSettingsLevel, { foreignKey: "type_id", as: 'systemSettingsLevel', constraints: false });
        SystemSettingsLevel.hasMany(ModuleConditions, { foreignKey: "type_id", as: 'conditions', constraints: false });

        ModuleConditions.belongsTo(SystemSettingsBadges, { foreignKey: "type_id", as: 'systemSettingsBadges', constraints: false });
        SystemSettingsBadges.hasMany(ModuleConditions, { foreignKey: "type_id", as: 'conditions', constraints: false });


        ModuleConditions.belongsTo(SystemSettingsSubTitle, { foreignKey: "type_id", as: 'systemSettingsSubTitle', constraints: false });
        SystemSettingsSubTitle.hasMany(ModuleConditions, { foreignKey: "type_id", as: 'conditions', constraints: false });
        SystemSettingsSubTitle.hasMany(UserGamificationHistory, { foreignKey: "type_id", as: 'userSubtitles', constraints: false });

        ModuleConditions.belongsTo(SystemSettingsXp, { foreignKey: "type_id", as: 'systemSettingsXp', constraints: false });
        SystemSettingsXp.hasMany(ModuleConditions, { foreignKey: "type_id", as: 'conditions', constraints: false });

        SystemSettingsXp.hasMany(UserGamificationHistory, {
            foreignKey: "type_id",
            sourceKey: "id",
            as: "userXps",
            scope: {
                type: 'xp',
            },
        });
        SystemSettingsBadges.hasMany(UserGamificationHistory, {
            foreignKey: "type_id",
            sourceKey: "id",
            as: "userBadges",
            scope: {
                type: 'badges',
            },
        });
        UserGamificationHistory.belongsTo(SystemSettingsBadges, {
            foreignKey: "type_id",
            targetKey: "id",
            as: "badge",
        });
        UserGamificationHistory.belongsTo(SystemSettingsXp, {
            foreignKey: "type_id",
            targetKey: "id",
            as: "xp",
        });

        UserGamificationHistory.belongsTo(SystemSettingsSubTitle, {
            foreignKey: "type_id",
            targetKey: "id",
            as: "subTitle",
        });

        ModuleConditions.hasMany(GamiFicationProgress, {
            foreignKey: "condition_id",
            sourceKey: "id",
            as: "userProgress",
        });

        GamiFicationProgress.belongsTo(ModuleConditions, {
            foreignKey: "condition_id",
            targetKey: "id",
            as: "condition",
        });
        Titles.belongsTo(Users, { foreignKey: "created_by", as: "creator", constraints: false, });
        Titles.hasMany(ModuleConditions, { foreignKey: "type_id", as: 'conditions', constraints: false });

        UserGamificationHistory.belongsTo(Titles, { foreignKey: "type_id", targetKey: "id", as: "title", });
        ModuleConditions.belongsTo(Titles, { foreignKey: "type_id", as: 'systemSettingsTitle', constraints: false });
        Titles.hasMany(UserGamificationHistory, { foreignKey: "type_id", sourceKey: "id", as: "userTitles", scope: { type: 'titles', }, });

        CourseModuleReview.belongsTo(CourseModules, { foreignKey: "module_id", as: "courseModule", constraints: false });
        CourseModuleReview.belongsTo(Users, { foreignKey: "created_by", as: "creator", constraints: false });

        CourseInstructor.belongsTo(Courses, { foreignKey: "course_id", as: "course", constraints: false });
        CourseInstructor.belongsTo(Users, { foreignKey: "user_id", as: "instructor", constraints: false });
        Courses.hasMany(CourseInstructor, { foreignKey: "course_id", as: "instructors", constraints: false });

        Groups.hasMany(GroupMembers, { foreignKey: "group_id", as: "members", constraints: false });
        GroupMembers.belongsTo(Groups, { foreignKey: "group_id", as: "group", constraints: false });
        GroupMembers.belongsTo(Users, { foreignKey: "user_id", as: "user", constraints: false });
        Users.hasMany(Groups, { foreignKey: "created_by", as: "groups", constraints: false });
        Groups.belongsTo(Users, { foreignKey: "created_by", as: "creator", constraints: false });

        Groups.hasMany(GroupLeaveRequests, { foreignKey: "group_id", as: "leave_requests", constraints: false });
        GroupLeaveRequests.belongsTo(Groups, { foreignKey: "group_id", as: "group", constraints: false });
        GroupLeaveRequests.belongsTo(Users, { foreignKey: "user_id", as: "user", constraints: false });

        CourseProgress.belongsTo(Courses, { foreignKey: "course_id", as: "course", constraints: false });
        CourseProgress.belongsTo(Users, { foreignKey: "user_id", as: "user", constraints: false });
        Courses.hasMany(CourseProgress, { foreignKey: "course_id", as: "course_progress", constraints: false });

        NfcTags.belongsTo(Users, { foreignKey: "created_by", as: "creator", constraints: false });
        NfcTags.belongsTo(Reels, { foreignKey: "target_id", as: "reel", constraints: false });
        NfcTags.belongsTo(Courses, { foreignKey: "target_id", as: "course", constraints: false });
        NfcTags.belongsTo(Challenges, { foreignKey: "target_id", as: "challenge", constraints: false });
        NfcTags.belongsTo(Users, { foreignKey: "target_id", as: "profile", constraints: false });
        NfcTags.belongsTo(SystemSettingsBadges, { foreignKey: "target_id", as: "badge", constraints: false });
        NfcTags.belongsTo(SystemSettingsXp, { foreignKey: "target_id", as: "xp", constraints: false });
        NfcTags.belongsTo(SystemSettingsSubTitle, { foreignKey: "target_id", as: "subtitle", constraints: false });

        NfcTagsHistory.belongsTo(Users, { foreignKey: "user_id", as: "user", constraints: false });


        Reports.belongsTo(Users, { foreignKey: "actor_id", as: "user", constraints: false });
        Journals.belongsTo(Users, { foreignKey: "created_by", as: "user", constraints: false });
    } catch (error) {
        console.error(error, "relation related error");
    }
};
