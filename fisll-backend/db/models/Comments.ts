import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';
import { CommentUser } from '../../src/models/comment';

export class Comments extends Model {
    declare id: string;
    declare reel_id: string;
    declare parent_id: string;
    declare comment: string;
    declare status: string;
    declare created_by: string;
    declare updated_by: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
    declare creator: CommentUser

    // need to calculate te like and replay count dynamically
}
export const CommentTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true, },
    reel_id: { type: DataTypes.UUID, allowNull: false },
    parent_id: { type: DataTypes.UUID, allowNull: true, },
    comment: { type: DataTypes.TEXT, allowNull: false, },
    created_by: { type: DataTypes.UUID, allowNull: false, },
    updated_by: { type: DataTypes.UUID, allowNull: false, },
    status: { type: DataTypes.STRING, allowNull: false, defaultValue: 'active', },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null, },
}

export const initCommentModel = (sequelize: Sequelize) => {
    Comments.init(CommentTableType, {
        schema: "app_schema",
        sequelize,
        tableName: 'comments',
        paranoid: true,
        timestamps: true
    });
};

