import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';
import { ModuleSectionStatus, ModuleSectionUser } from '../../src/models/moduleSection';
import { CourseModules } from './CourseModules';

export const MODULE_SECTION_TABLE_NAME = 'module_sections';
export class ModuleSections extends Model {
    declare id: string;
    declare module_id: string;
    declare title: string;
    declare description: string;
    declare type: string;
    declare source: string;
    declare duration: number;
    declare order: number;
    declare status: string;
    declare internal_process_status: string;
    declare created_by: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
    declare task_type: string;
    declare task_interval: number;
    declare task_count: number;
    declare referral_count: number;
    declare auto_approve_task: boolean;
    declare creator: ModuleSectionUser;

    declare course_module: CourseModules;

}
export const ModuleSectionTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    module_id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, },
    title: { type: DataTypes.STRING, allowNull: true, defaultValue: null },
    description: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    type: { type: DataTypes.STRING, allowNull: true, defaultValue: null },
    source: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    duration: { type: DataTypes.FLOAT, allowNull: true, defaultValue: 0 },
    order: { type: DataTypes.INTEGER, allowNull: true, defaultValue: 0 },
    status: { type: DataTypes.STRING, allowNull: true, defaultValue: ModuleSectionStatus.ACTIVE },
    created_by: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
    internal_process_status: { type: DataTypes.STRING, allowNull: true, defaultValue: null }, // to process video or images
    task_type: { type: DataTypes.STRING, allowNull: true, defaultValue: null },
    task_interval: { type: DataTypes.INTEGER, allowNull: true, defaultValue: null }, //in days
    task_count: { type: DataTypes.INTEGER, allowNull: true, defaultValue: null },
    auto_approve_task: { type: DataTypes.BOOLEAN, allowNull: true, defaultValue: null },
    referral_count: { type: DataTypes.INTEGER, allowNull: true, defaultValue: null },
}
export const initModuleSectionModel = (sequelize: Sequelize) => {
    ModuleSections.init(ModuleSectionTableType, {
        schema: "app_schema",
        sequelize,
        tableName: MODULE_SECTION_TABLE_NAME,
        timestamps: true,
        paranoid: true
    });
}
