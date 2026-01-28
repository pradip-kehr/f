import { DataTypes, Model, Sequelize, ModelAttributes } from 'sequelize';
import { ModuleConditions } from "./ModuleConditions";

export const SYSTEM_SETTINGS_LEVEL_TABLE = 'system_settings_levels';

export class SystemSettingsLevel extends Model {
    declare id: string;
    declare name: string;
    declare description: string | null;
    declare color: string;
    declare logic_type: string;
    declare is_active: boolean;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
    declare created_by: string;
    declare display_order: number | null;
    declare conditions: ModuleConditions[];
}

export const SystemSettingsLevelTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    name: { type: DataTypes.STRING, allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    color: { type: DataTypes.STRING, allowNull: false },
    logic_type: { type: DataTypes.STRING, allowNull: false },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    created_by: { type: DataTypes.STRING, allowNull: false },
    display_order: { type: DataTypes.BIGINT, allowNull: true, defaultValue: null },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
}
export const initSystemSettingsLevelModel = (sequelize: Sequelize) => {
    SystemSettingsLevel.init(SystemSettingsLevelTableType, { schema: "app_schema", sequelize, tableName: SYSTEM_SETTINGS_LEVEL_TABLE });

}


