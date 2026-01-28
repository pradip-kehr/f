import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';


export class ForumFavourite extends Model {
    declare id: string;
    declare user_id: string;
    declare forum_id: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
}
export const ForumFavouriteTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    user_id: { type: DataTypes.UUID, allowNull: false },
    forum_id: { type: DataTypes.UUID, allowNull: false },
    // Timestamps
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
}

export const initForumFavouriteModel = (sequelize: Sequelize) => {

    ForumFavourite.init(ForumFavouriteTableType, {
        schema: "app_schema",
        sequelize,
        tableName: 'forum_favourite',
        paranoid: true, // Enable soft deletes
        timestamps: true, // Enable createdAt and updatedAt fields
    });
}
