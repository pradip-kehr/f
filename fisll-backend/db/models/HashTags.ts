import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';

export const HASHTAGS_TABLE_NAME = 'hash_tags';
export class HashTags extends Model {
    declare id: string;
    declare tag_name: string;
    declare created_by: string;
    declare updated_by: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
}

export const HashTagTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true, },
    tag_name: { type: DataTypes.STRING(255), allowNull: false, },
    created_by: { type: DataTypes.UUID, allowNull: false, },
    updated_by: { type: DataTypes.UUID, allowNull: false, },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null, },
}
export const initHashTagsModel = (sequelize: Sequelize) => {

    HashTags.init(HashTagTableType, {
        schema: "app_schema",
        sequelize,
        tableName: HASHTAGS_TABLE_NAME,
        timestamps: true,
        paranoid: true,
        indexes: [
            {
                unique: true,
                fields: ["name"], // ensures fast lookup and uniqueness
            },
        ],
    });
}
