import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';
import { CommentUser } from '../../src/models/comment';


export const CommentLikeTableName = 'comment_likes'
export class CommentLike extends Model {
    declare id: string;
    declare comment_id: string;
    declare user_id: string;
    declare createdAt: Date;

    declare creator: CommentUser

}
export const CommentLikeTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true, },
    comment_id: { type: DataTypes.UUID, allowNull: false },
    user_id: { type: DataTypes.UUID, allowNull: false, },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
}
export const initCommentLikesModel = (sequelize: Sequelize) => {
    CommentLike.init(CommentLikeTableType, {
        schema: "app_schema",
        sequelize,
        tableName: CommentLikeTableName,
        timestamps: false,
    });
}
