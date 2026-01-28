import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';

export class FriendRequest extends Model {
    declare id: string;
    declare sender_id: string;
    declare receiver_id: string;
    declare status: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
}
export const FriendRequestTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    sender_id: { type: DataTypes.UUID, allowNull: false },
    receiver_id: { type: DataTypes.UUID, allowNull: false },
    status: { type: DataTypes.STRING, allowNull: false, defaultValue: 'pending' }, // 'pending', 'accepted', 'rejected'
    // Timestamps
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
}
export const initFriendRequestModel = (sequelize: Sequelize) => {
    FriendRequest.init(FriendRequestTableType, {
        schema: "app_schema",
        sequelize,
        tableName: 'friend_requests',
        paranoid: true, // Enable soft deletes
        timestamps: true, // Enable createdAt and updatedAt fields
    });
}
