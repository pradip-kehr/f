import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';
import { CourseModuleStatus, CourseModuleUser, ModuleSectionData } from '../../src/models/courseModules';
import { ModuleSections } from './ModuleSections';
import { Courses } from './Courses';

export const COURSE_MODULE_TABLE_NAME = 'course_modules';

export class CourseModules extends Model {
    declare id: string;
    declare course_id: string;
    declare title: string;
    declare description: string;
    declare xp: number;
    declare status: string;
    declare order: number;
    declare created_by: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
    declare creator: CourseModuleUser;
    declare active_count: number;
    declare total_xp: number;
    declare sections: ModuleSectionData[];
    declare moduleSections: ModuleSections[];
    declare min_required_sections: number;
    declare learning_objective: string;
    declare key_takeaways: string;

    declare course: Courses;
}
export const CourseModuleTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    course_id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, },
    title: { type: DataTypes.STRING, allowNull: true, defaultValue: null },
    description: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    xp: { type: DataTypes.FLOAT, allowNull: true, defaultValue: 0 },
    order: { type: DataTypes.INTEGER, allowNull: true, defaultValue: 0 },
    status: { type: DataTypes.STRING, allowNull: true, defaultValue: CourseModuleStatus.ACTIVE },
    created_by: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
    min_required_sections: { type: DataTypes.INTEGER, allowNull: true, defaultValue: 0 },
    learning_objective: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    key_takeaways: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
}
export const initCourseModuleModel = (sequelize: Sequelize) => {
    CourseModules.init(CourseModuleTableType, {
        schema: "app_schema",
        sequelize,
        tableName: COURSE_MODULE_TABLE_NAME,
        timestamps: true,
        paranoid: true
    });
}
