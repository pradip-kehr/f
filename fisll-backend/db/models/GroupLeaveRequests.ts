import { Model, DataTypes, Sequelize, ModelAttributes } from 'sequelize';
import { GROUP_LEAVE_REQUESTS_STATUS } from '../../src/group/groupsType';
import { Users } from './Users';

export const GroupLeaveRequestTableName = 'group_leave_requests'

export class GroupLeaveRequests extends Model {
    declare id: string;
    declare group_id: string;
    declare user_id: string;
    declare status: string;
    declare createdAt: Date;
    declare updatedAt: Date;
    declare deletedAt: Date;
    declare user: Users;
}

export const GroupLeaveRequestsTableType: ModelAttributes = {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    group_id: { type: DataTypes.UUID, allowNull: false },
    user_id: { type: DataTypes.UUID, allowNull: false },
    status: { type: DataTypes.STRING, allowNull: false, defaultValue: GROUP_LEAVE_REQUESTS_STATUS.PENDING },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    deletedAt: { type: DataTypes.DATE, allowNull: true, defaultValue: null }
}
export const initGroupLeaveRequestsModel = (sequelize: Sequelize) => {
    GroupLeaveRequests.init(GroupLeaveRequestsTableType, {
        schema: "app_schema",
        sequelize,
        tableName: GroupLeaveRequestTableName,
        indexes: [
            {
                unique: true,
                fields: ['group_id', 'user_id']
            }
        ]
    });
}
