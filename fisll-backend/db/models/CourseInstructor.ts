
import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';
import { Users } from './Users';

export const CourseInstructorTableName = 'course_instructor';
export class CourseInstructor extends Model {
    declare id: string;
    declare user_id: string;
    declare course_id: string;
    declare created_by: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;

    declare instructor: Users;
}
export const CourseInstructorTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    user_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    course_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    created_by: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
}
export const initCourseInstructorModel = (sequelize: Sequelize) => {
    CourseInstructor.init(CourseInstructorTableType, {
        schema: "app_schema",
        sequelize,
        tableName: CourseInstructorTableName,
        timestamps: true,
        paranoid: true
    });
}
