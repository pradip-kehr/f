import { Model, DataTypes, Sequelize, ModelAttributes } from "sequelize";
import { ModuleConditions } from "./ModuleConditions";


export const TITLE_TABLE = "system_settings_title";
export class Titles extends Model {
    declare id: string;
    declare name: string;
    declare logic_type: string;
    declare is_active: boolean;
    declare description: string;
    declare order: number;
    declare created_by: string;
    declare updated_by: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
    declare conditions: ModuleConditions[];
}

export const TitleTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING, allowNull: false },
    logic_type: { type: DataTypes.STRING, allowNull: false },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    description: { type: DataTypes.TEXT, allowNull: true },
    order: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0 },
    created_by: { type: DataTypes.UUID, allowNull: false },
    updated_by: { type: DataTypes.UUID, allowNull: false },
    createdAt: { type: DataTypes.DATE, allowNull: false },
    updatedAt: { type: DataTypes.DATE, allowNull: false },
    deletedAt: { type: DataTypes.DATE, allowNull: true },
};
export const initTitlesModel = (sequelize: Sequelize) => {
    Titles.init(TitleTableType, {
        schema: "app_schema",
        sequelize, tableName: TITLE_TABLE, timestamps: true, paranoid: true,
    });
}
