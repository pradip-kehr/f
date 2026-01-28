import { Post } from "../models/post";
import { addPost, getPost, getPosts } from "./postAPI";

type AppSyncEvent = {
    request: {
        headers: {
            authorization: string;
        },
    },
    info: {
        fieldName: string;
    };
    arguments: {
        postReq: Post;
        id: string
    };
};

exports.handler = async (event: AppSyncEvent) => {
    console.info("User Subscription Event", event);

    switch (event.info.fieldName) {
        case "addPost":
            return await addPost(event.arguments.postReq);
        case "getPosts":
            return await getPosts();
        case "getPost":
            return await getPost(event.arguments.id);
        default:
            throw new Error(`Unknown field: ${event.info.fieldName}`);
    }
};
