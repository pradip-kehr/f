import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';
import { ModuleConditions } from './ModuleConditions';

export const SYSTEM_SETTINGS_BADGES_TABLE_NAME = 'system_settings_badges';
export class SystemSettingsBadges extends Model {
    declare id: string;
    declare title: string;
    declare description: string;
    declare image: string;
    declare color: string;
    declare logic_type: string;
    declare is_active: boolean;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
    declare conditions: ModuleConditions[];
}
export const SystemSettingsBadgesTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    title: { type: DataTypes.STRING, allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    image: { type: DataTypes.STRING, allowNull: true },
    color: { type: DataTypes.STRING, allowNull: true },
    logic_type: { type: DataTypes.STRING, allowNull: false },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
}
export const initSystemSettingsBadgesModel = (sequelize: Sequelize) => {
    SystemSettingsBadges.init(SystemSettingsBadgesTableType, {
schema:"app_schema",
        sequelize,
        tableName: SYSTEM_SETTINGS_BADGES_TABLE_NAME,
        timestamps: true,
        paranoid: true
    });
}
