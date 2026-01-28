import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';
import { STATUS } from '../../src/comman/constance';
import { Courses } from './Courses';
import { Users } from './Users';
import { Groups } from './Groups';
import { ForumReply } from './ForumReplies';



export class Forum extends Model {
    declare id: string;
    declare title: string;
    declare post_description: string;
    declare user_id: string;
    declare course_id: string;
    declare group_id: string;
    declare category: string;
    declare source: string
    declare internal_process_status: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
    declare like_count: number;
    declare reply_count: number;

    declare course: Courses;
    declare user: Users;
    declare group: Groups;
    declare replies: ForumReply[]
}

export const ForumTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    title: { type: DataTypes.TEXT, allowNull: false },
    post_description: { type: DataTypes.TEXT, allowNull: false },
    user_id: { type: DataTypes.UUID, allowNull: false },
    course_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    group_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
    category: { type: DataTypes.STRING, allowNull: true, defaultValue: null },
    internal_process_status: { type: DataTypes.STRING, allowNull: true, defaultValue: STATUS.complete.value },
    source: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    like_count: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    reply_count: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    // Timestamps
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
}

export const initForumModel = (sequelize: Sequelize) => {
    Forum.init(ForumTableType, {
        schema: "app_schema",
        sequelize,
        tableName: 'forum',
        paranoid: true, // Enable soft deletes
        timestamps: true, // Enable createdAt and updatedAt fields
    });
}
