import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';

export const SYSTEM_SETTINGS_SUBTITLE_TABLE_NAME = 'system_settings_sub_title';
export class SystemSettingsSubTitle extends Model {
    declare id: string;
    declare title: string;
    declare description: string;
    declare logic_type: string;
    declare is_active: boolean;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
    declare created_by: string;
}
export const SystemSettingsSubTitleTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    title: { type: DataTypes.STRING, allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    logic_type: { type: DataTypes.STRING, allowNull: false },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
    created_by: { type: DataTypes.STRING, allowNull: false },
}
export const initSystemSettingsSubTitleModel = (sequelize: Sequelize) => {
    SystemSettingsSubTitle.init(SystemSettingsSubTitleTableType, {
schema:"app_schema",
        sequelize,
        tableName: SYSTEM_SETTINGS_SUBTITLE_TABLE_NAME,
        timestamps: true,
        paranoid: true
    });
}
