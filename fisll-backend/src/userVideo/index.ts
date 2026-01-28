import { likeRequest } from "../models/video";
import { getVideoLikes, videoLike } from "./videoAPI";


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
        likeReq:likeRequest;
        id:string
  };
};

exports.handler = async (event: AppSyncEvent) => {

  switch (event.info.fieldName) {    
    case "videoLike":
      return videoLike(event.arguments.likeReq);        
    case "getVideoLike":
      return getVideoLikes(event.arguments.id);        
    default:
      return null;
  }
};
