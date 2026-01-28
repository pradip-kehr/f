import { initDb } from "../../db/models";
import { getSequelize } from "../../db/sequelize";
import { CommentReq, UpdateCommentReq, DeleteCommentReq, CommentLikeReq } from "../models/comment";
import { CognitoIdentity } from "../models/common";
import { commentLike, createComment, deleteComment, updateComment } from "./commentAPI";

type AppSyncEvent = {
    info: {
        fieldName: string;
    };
    arguments: {
        id: string;
        count: number;
        commentReq: CommentReq;
        updateCommentReq: UpdateCommentReq;
        deleteCommentReq: DeleteCommentReq;
        commentLikeReq: CommentLikeReq;
    };
    identity: CognitoIdentity,
    source?: string
};

export const handler = async (event: AppSyncEvent) => {
    if (event?.source === 'aws.events') {
        console.info('CommentWriteLambda Warmed up!');
        return 'Comment Write Lambda Warmed up!';
    }

    const sequelize = await getSequelize();
    initDb(sequelize);
    switch (event.info.fieldName) {
        case "createComment":
            return createComment(event.arguments.commentReq, event.identity.username);
        case "updateComment":
            return updateComment(event.arguments.updateCommentReq, event.identity.username);
        case "deleteComment":
            return deleteComment(event.arguments.deleteCommentReq, event.identity.username);
        // case "insertBatchComments":
        //     return insertBatchComments(event.arguments.id, event.arguments.count);
        case "commentLike":
            return commentLike(event.arguments.commentLikeReq, event.identity.username);
        default:
            return `Unable to process request for field: ${event.info.fieldName}`;
    }
};
