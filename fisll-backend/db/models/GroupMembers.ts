import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';
import { GROUP_MEMBER_ROLE, GROUP_MEMBER_STATE } from '../../src/group/groupsType';
import { Users } from './Users';

export const GroupMemberTableName = 'group_members'

export class GroupMembers extends Model {
    declare id: string;
    declare group_id: string;
    declare user_id: string;
    declare is_favourite: boolean;
    declare is_muted: boolean;
    declare clearedAt: Date;
    declare role: string;
    declare state: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
    declare user: Users
}

export const GroupMembersTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    group_id: { type: DataTypes.UUID, allowNull: false },
    user_id: { type: DataTypes.UUID, allowNull: false },
    role: { type: DataTypes.STRING, allowNull: false, defaultValue: GROUP_MEMBER_ROLE.MEMBER },
    state: { type: DataTypes.STRING, allowNull: false, defaultValue: GROUP_MEMBER_STATE.JOINED },
    is_favourite: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    is_muted: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    clearedAt: { type: DataTypes.DATE, allowNull: true },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null }
}
export const initGroupMembersModel = (sequelize: Sequelize) => {
    GroupMembers.init(GroupMembersTableType, {
        schema: "app_schema",
        sequelize,
        tableName: GroupMemberTableName,
        indexes: [
            {
                unique: true,
                fields: ['group_id', 'user_id']
            }
        ]
    });
}
