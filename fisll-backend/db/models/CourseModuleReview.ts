import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';
import { Users } from './Users';
import { CourseModules } from './CourseModules';

export const CourseModuleReviewTableName = 'course_module_review';
export class CourseModuleReview extends Model {
    declare id: string;
    declare parent_id: string;
    declare module_id: string;
    declare user_id: string;
    declare content: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
    declare created_by: string;
    declare updated_by: string;

    declare module: CourseModules;
    declare creator: Users;
}
export const CourseModuleReviewTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    parent_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    module_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    user_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    content: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
    created_by: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    updated_by: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
}
export const initCourseModuleReviewModel = (sequelize: Sequelize) => {
    CourseModuleReview.init(CourseModuleReviewTableType, {
        schema: "app_schema",
        sequelize,
        tableName: CourseModuleReviewTableName,
        timestamps: true,
        paranoid: true
    });
}
