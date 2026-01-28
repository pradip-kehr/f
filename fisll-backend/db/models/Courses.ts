import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';
import { CategoryType, Subscribers } from '../../src/models/course';
import { ReelUser as CreatorUser } from '../../src/models/reels';
import { SystemSettingsLevel } from './SystemSettingsLevel';
import { SystemSettingsBadges } from './SystemSettingsBadges';
import { Titles } from './Titles';
import { CourseInstructor } from './CourseInstructor';

export const CoursesTable = 'courses';
export class Courses extends Model {
    declare id: string;
    declare title: string;
    declare description: string;
    declare category_id: string;
    declare is_active: string;
    declare internal_process_status: string;
    declare xp_required: number;
    declare level_required: number;
    declare level_id: string;
    declare badge_id: string;
    declare title_id: string;
    declare document: string;
    declare subscriber_count: number;
    declare thumbnail: string;
    declare video_url: string;
    declare module_count: number;
    declare parent_id: string;
    declare level: string;
    declare required_order: number;
    declare created_by: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
    declare active_count: number;
    declare draft_count: number;
    declare total_subscribers: number;
    declare deep_link: string;
    declare course_progress: number;
    declare share_count: number;
    declare completion_message: string;

    declare category: CategoryType;
    declare creator: CreatorUser;
    declare subscribers: Subscribers[];
    declare gamification_level: SystemSettingsLevel;
    declare gamification_badge: SystemSettingsBadges;
    declare gamification_title: Titles;
    declare instructors: CourseInstructor[];
    declare moduleCount: number;
    declare subscriberCount: number;
    declare is_completed: boolean;
}

export const CoursesTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    parent_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    level: { type: DataTypes.STRING(255), allowNull: true, defaultValue: null }, // prev use for the title
    required_order: { type: DataTypes.INTEGER, allowNull: true, defaultValue: 0 },
    title: { type: DataTypes.STRING, allowNull: true, defaultValue: null },
    description: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    category_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    is_active: { type: DataTypes.STRING, allowNull: true, defaultValue: 'draft', },
    internal_process_status: { type: DataTypes.STRING(255), allowNull: true, defaultValue: null },
    xp_required: { type: DataTypes.INTEGER, allowNull: true, defaultValue: 0 },
    level_required: { type: DataTypes.INTEGER, allowNull: true, defaultValue: 0 },  //not in use
    level_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    badge_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    title_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    document: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    subscriber_count: { type: DataTypes.INTEGER, allowNull: true, defaultValue: 0 },
    thumbnail: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    video_url: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    module_count: { type: DataTypes.INTEGER, allowNull: true, defaultValue: 0 },  // not in use
    created_by: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
    share_count: { type: DataTypes.INTEGER, allowNull: true, defaultValue: 0 },
    deep_link: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    completion_message: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
}
export const initCoursesModel = (sequelize: Sequelize) => {
    Courses.init(CoursesTableType, {
        schema: "app_schema",
        sequelize,
        tableName: CoursesTable,
        timestamps: true,
        paranoid: true
    });
}
