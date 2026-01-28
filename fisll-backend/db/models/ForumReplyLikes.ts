import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';


export class ForumReplyLike extends Model {
    declare id: string;
    declare user_id: string;
    declare reply_id: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
}
export const ForumReplyLikeTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    user_id: { type: DataTypes.UUID, allowNull: false },
    reply_id: { type: DataTypes.UUID, allowNull: false },
    // Timestamps
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
}
export const initForumReplyLikeModel = (sequelize: Sequelize) => {

    ForumReplyLike.init(ForumReplyLikeTableType, {
        schema: "app_schema",
        sequelize,
        tableName: 'forum_reply_like',
        paranoid: true, // Enable soft deletes
        timestamps: true, // Enable createdAt and updatedAt fields
    });
}
