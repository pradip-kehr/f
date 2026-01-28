import { DataTypes, Model, Sequelize, ModelAttributes } from "sequelize";
export const SYSTEM_SETTINGS_XP_TABLE_NAME = 'system_settings_xp';

export class SystemSettingsXp extends Model {
    declare id: string;
    declare name: string;
    declare description: string | null;
    declare logic_type: string;
    declare is_active: boolean;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
    declare created_by: string;
    declare updated_by: string;
    declare xp_points: number;
    declare frequency: string; //every_time or once
}

export const SystemSettingsXpTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    name: { type: DataTypes.STRING, allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    logic_type: { type: DataTypes.STRING, allowNull: false },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
    created_by: { type: DataTypes.UUID, allowNull: true },
    updated_by: { type: DataTypes.STRING, allowNull: true },
    xp_points: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    frequency: { type: DataTypes.STRING, allowNull: false, defaultValue: 'once' },
}
export const initSystemSettingsXpModel = (sequelize: Sequelize) => {
    SystemSettingsXp.init(SystemSettingsXpTableType, { schema: "app_schema", sequelize, tableName: SYSTEM_SETTINGS_XP_TABLE_NAME, paranoid: true, timestamps: true });

}

