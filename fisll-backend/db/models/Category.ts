import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';

export class Category extends Model {
    declare id: string;
    declare title: string;
    declare description: string;
    declare status: string;
    declare created_by: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
}
export const CategoryTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    title: { type: DataTypes.STRING, allowNull: true, defaultValue: null },
    description: { type: DataTypes.STRING, allowNull: true, defaultValue: null },
    status: { type: DataTypes.STRING, allowNull: true, defaultValue: 'active' },
    created_by: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
}

export const initCategoryModel = (sequelize: Sequelize) => {
    Category.init(CategoryTableType, {
        schema: "app_schema",
        sequelize,
        tableName: 'category',
        timestamps: true,
        paranoid: true
    });
};

