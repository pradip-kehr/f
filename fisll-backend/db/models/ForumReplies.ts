import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';
import { STATUS } from '../../src/comman/constance';


export class ForumReply extends Model {
    declare id: string;
    declare comment: string;
    declare user_id: string;
    declare forum_id: string;
    declare source: string
    declare image_process_status: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
}
export const ForumReplyTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    comment: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    user_id: { type: DataTypes.UUID, allowNull: false },
    forum_id: { type: DataTypes.UUID, allowNull: false },
    source: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    // Timestamps
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
    image_process_status: { type: DataTypes.STRING, allowNull: true, defaultValue: STATUS.complete.value },
}

export const initForumReplyModel = (sequelize: Sequelize) => {

    ForumReply.init(ForumReplyTableType, {
        schema: "app_schema",
        sequelize,
        tableName: 'forum_reply',
        paranoid: true, // Enable soft deletes
        timestamps: true, // Enable createdAt and updatedAt fields
    });
}
