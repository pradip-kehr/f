import { AgoraChat} from "agora-chat";
import AC from "agora-chat";
export const sendGroupMessage = async (
  client: AgoraChat.Connection,
  groupId: string,
  text: string,
) => {
  try {     
    const options:any = {
      chatType: "groupChat",
      type: "txt",
      to: groupId,
      msg: text,  
      from: ""    
    }    
    const message = AC.message.create(options);  
    await client.send(message);   
    return true 
  } catch (e) {
    console.error("clientService error", e);
    return false 
  }
};