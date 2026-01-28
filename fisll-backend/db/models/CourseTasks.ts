import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';
import { Users } from './Users';
import { ModuleSections } from './ModuleSections';


export const COURSE_TASKS_TABLE_NAME = 'course_tasks';
export class CourseTasks extends Model {
    declare id: string;
    declare course_id: string;
    declare module_id: string;
    declare section_id: string;
    declare user_id: string;
    declare status: string;
    declare content_file_type: string;
    declare source: string;
    declare thumbnail: string;
    declare tags: string;
    declare comment: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
    declare user: Users;
    declare section: ModuleSections;
    declare userCount: string;
    declare auto_approved: boolean;
    declare task_proccess_count: number;
    declare approved_tasks_count: number;
    declare rejected_tasks_count: number;
    declare in_review_tasks_count: number;
}
export const CourseTasksTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    course_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    module_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    section_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    user_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    status: { type: DataTypes.STRING, allowNull: true, defaultValue: 'processing' },
    content_file_type: { type: DataTypes.STRING, allowNull: true, defaultValue: null },
    source: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    thumbnail: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    tags: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
    comment: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    auto_approved: { type: DataTypes.BOOLEAN, allowNull: true, defaultValue: null },
    task_proccess_count: { type: DataTypes.INTEGER, allowNull: true, defaultValue: 0 },
}
export const initCourseTasksModel = (sequelize: Sequelize) => {
    CourseTasks.init(CourseTasksTableType, {
        schema: "app_schema",
        sequelize,
        tableName: COURSE_TASKS_TABLE_NAME,
        timestamps: true,
        paranoid: true
    });
}
