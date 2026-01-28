import { DataTypes, Model, Sequelize, ModelAttributes } from "sequelize";


export class Roles extends Model {
    declare id: string;
    declare role_name: string;
    declare display_name: string;
    declare description: string;
    declare status: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
}
export const RolesTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    role_name: { type: DataTypes.STRING(255), allowNull: false },
    display_name: { type: DataTypes.STRING(255), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'active' },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null }
}
export const initRolesModel = (sequelize: Sequelize) => {
    Roles.init(RolesTableType, {schema:"app_schema", sequelize, tableName: 'roles', });

}
