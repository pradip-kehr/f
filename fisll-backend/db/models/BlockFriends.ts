import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';


export class BlockFriends extends Model {
    declare id: string;
    declare user_id: string;
    declare blocked_user_id: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
}

export const BlockFriendsTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    user_id: { type: DataTypes.UUID, allowNull: false },
    blocked_user_id: { type: DataTypes.UUID, allowNull: false },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
}
export const initBlockFriendsModel = (sequelize: Sequelize) => {
    BlockFriends.init(BlockFriendsTableType, {
        schema:"app_schema",
        sequelize,
        tableName: 'block_friends',
        paranoid: true, // Enable soft deletes
        timestamps: true, // Enable createdAt and updatedAt fields    
    });
}

