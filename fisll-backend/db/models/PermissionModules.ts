import { DataTypes, Model, Sequelize, ModelAttributes } from "sequelize";

export class PermissionModules extends Model {
    declare id: string;
    declare slug: string;
    declare label: string;
    declare path: string;
    declare parent: string;
    declare dynamic_path: string;
    declare status: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
    declare order: number;
}

export const PermissionModulesTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    slug: { type: DataTypes.TEXT, allowNull: false },
    label: { type: DataTypes.STRING(255), allowNull: false },
    path: { type: DataTypes.TEXT, allowNull: true },
    parent: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    dynamic_path: { type: DataTypes.TEXT, allowNull: true },
    status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'active' },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
    order: { type: DataTypes.INTEGER, allowNull: true, defaultValue: 0 }
}
export const initPermissionModulesModel = (sequelize: Sequelize) => {
    PermissionModules.init(PermissionModulesTableType, { schema: "app_schema", sequelize, tableName: 'modules', });

}
