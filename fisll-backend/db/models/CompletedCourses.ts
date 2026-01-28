import { Model, DataTypes, Sequelize, ModelAttributes, } from 'sequelize';
import { Courses } from './Courses';
import { Users } from './Users';

export const COURSE_PROGRESS_TABLE_NAME = 'course_progress';
export class CourseProgress extends Model {
    declare id: string;
    declare course_id: string;
    declare user_id: string;
    declare createdAt: Date;
    declare progress: number;
    declare updatedAt: Date;
    declare deletedAt: Date;

    declare course: Courses;
    declare user: Users;
}
export const CourseProgressTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true, },
    course_id: { type: DataTypes.UUID, allowNull: false, },
    user_id: { type: DataTypes.UUID, allowNull: false, },
    progress: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0, },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null, },
}

export const initCourseProgressModel = (sequelize: Sequelize) => {
    CourseProgress.init(CourseProgressTableType, {
        schema: "app_schema",
        sequelize,
        tableName: COURSE_PROGRESS_TABLE_NAME,
        paranoid: true,
    });
}
