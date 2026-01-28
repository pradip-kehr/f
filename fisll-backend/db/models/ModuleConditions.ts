import { DataTypes, Model, Sequelize, ModelAttributes } from "sequelize";
import { SystemSettingsLevel } from "./SystemSettingsLevel";
import { SystemSettingsBadges } from "./SystemSettingsBadges";
import { SystemSettingsXp } from "./SystemSettingsXp";
import { SystemSettingsSubTitle } from "./SystemSettingsSubTitle";
import { Titles } from "./Titles";

export const MODULE_CONDITIONS_TABLE = 'module_conditions';

export class ModuleConditions extends Model {
    declare id: string;
    declare type_id: string;
    declare type: string;
    declare module: string;
    declare metric: string;
    declare operator: string;
    declare value: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
    // this two fields are added for user progress when user get join
    declare is_completed: boolean;
    declare progress: number;
    declare systemSettingsLevel: SystemSettingsLevel;
    declare systemSettingsBadges: SystemSettingsBadges;
    declare systemSettingsXp: SystemSettingsXp;
    declare systemSettingsSubTitle: SystemSettingsSubTitle;
    declare systemSettingsTitle: Titles;
}

export const ModuleConditionsTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    type_id: { type: DataTypes.UUID, allowNull: false },
    type: { type: DataTypes.STRING, allowNull: false },
    module: { type: DataTypes.STRING, allowNull: false },
    metric: { type: DataTypes.STRING, allowNull: false },
    operator: { type: DataTypes.STRING, allowNull: false },
    value: { type: DataTypes.STRING, allowNull: false },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
}
export const initModuleConditionsModel = (sequelize: Sequelize) => {
    ModuleConditions.init(ModuleConditionsTableType, {
        schema: "app_schema",
        sequelize,
        tableName: MODULE_CONDITIONS_TABLE,
        timestamps: true,
        paranoid: true,
    });
}
