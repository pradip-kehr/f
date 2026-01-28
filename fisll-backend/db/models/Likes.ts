import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';
import { CommentUser } from '../../src/models/comment';

export class Likes extends Model {
    declare id: string;
    declare reel_id: string;
    declare created_by: string;
    declare createdAt: Date;
    declare creator: CommentUser

}
export const LikeTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true, },
    reel_id: { type: DataTypes.UUID, allowNull: false },
    created_by: { type: DataTypes.UUID, allowNull: false, },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
}
export const initLikesModel = (sequelize: Sequelize) => {
    Likes.init(LikeTableType, {
        schema: "app_schema",
        sequelize,
        tableName: 'likes',
        // paranoid:true,
        // timestamps:true
    });
}
