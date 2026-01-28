import { DataTypes, Model, ModelAttributes, Sequelize } from "sequelize";

export const COURSE_SUBSCRIBER_TABLE_NAME = 'course_subscribers';
export class CourseSubscribers extends Model {
    declare id: string;
    declare course_id: string;
    declare user_id: string;
    declare status: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
}

export const CourseSubscriberTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    course_id: { type: DataTypes.UUID, allowNull: false },
    user_id: { type: DataTypes.UUID, allowNull: false },
    status: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'active' },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
};
export const initCourseSubscriberModel = (sequelize: Sequelize) => {
    CourseSubscribers.init(CourseSubscriberTableType, {
        schema: "app_schema",
        sequelize,
        tableName: COURSE_SUBSCRIBER_TABLE_NAME,
        timestamps: true,
        paranoid: true,
        indexes: [
            {
                unique: true,
                fields: ['course_id', 'user_id'],
                name: 'course_user_unique_constraint',
            },
        ],
    });
}

