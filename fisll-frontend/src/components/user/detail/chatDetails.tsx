import { useEffect, useState } from "react";
import { firebasedb } from "@/services/firebase/firebase";
import { onValue, ref, get } from "firebase/database";
import { Box, List, ListItem, ListItemText, Typography, Grid, Paper, Button, Avatar, Skeleton } from "@mui/material";
import { UserDataType } from "@/services/user/types";

interface Props {
    user?: UserDataType;
}
interface AppUserFirebase {
    uid: string;
    firstName:string;
    lastName:string;
    playerName:string
    profileImage:string    
    // Add other user fields as needed
    [key: string]: any;
  }

interface Message {
    senderUid: string;
  receiverUid: string;
  message: string;
  read:boolean;
  timestamp: number;
  sender_name:string;
  // Add other fields if needed
}

const ChatUserSkeleton = () => (
  <Box sx={{ display: 'flex', alignItems: 'center', width: '100%', mb: 1 }}>
    <Skeleton variant="circular" width={40} height={40}>
      <Avatar />
    </Skeleton>
    <Box sx={{ flex: 1, ml: 2 }}>
      <Skeleton width="60%" height={24} />
      <Skeleton width="40%" height={18} />
    </Box>
  </Box>
);

const UserChatUsers = ({ user }: Props) => {
    const [userList, setUserList] = useState<AppUserFirebase[]>([]);    
    const currentUserId = user?.id;
    const [selectedUser, setSelectedUser] = useState<AppUserFirebase | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [userLoader, setUserLoader] = useState(true)         
    useEffect(() => {
      if (!currentUserId) return;
      const chatRoomsRef = ref(firebasedb, "chat_rooms");
      const unsubscribe = onValue(chatRoomsRef, async (snapshot) => {
        setUserLoader(true)
        if (snapshot.exists() && typeof snapshot.val() === "object") {
          const chatRoomsMap = snapshot.val() as Record<string, any>;
          const otherUserIds = new Set<string>();
          const unread: Record<string, number> = {};
          Object.entries(chatRoomsMap).forEach(([roomId, roomData]) => {
            const parts = roomId.split("_");
            if (parts.length === 2) {
              let otherId = "";
              if (parts[0] === currentUserId) {
                otherId = parts[1];
              } else if (parts[1] === currentUserId) {
                otherId = parts[0];
              }
              if (otherId) {
                otherUserIds.add(otherId);
                // Unread count for this chat room for current user
                if (
                  roomData.UnreadCount &&
                  typeof roomData.UnreadCount[currentUserId] === "number"
                ) {
                  unread[otherId] = roomData.UnreadCount[currentUserId];
                } else {
                  unread[otherId] = 0;
                }
              }
            }
          });
          // Fetch user details
          const usersSnapshot = await get(ref(firebasedb, "users"));
          if (usersSnapshot.exists() && typeof usersSnapshot.val() === "object") {
            const usersMap = usersSnapshot.val() as Record<string, any>;
            const filteredUsers = Object.values(usersMap)
              .map((userData) => ({ ...userData } as AppUserFirebase))
              .filter((user) => otherUserIds.has(user.uid));
            setUserList(filteredUsers);
            setUserLoader(false)
          } else {
            setUserList([]);
            setUserLoader(false)
          }
        } else {
          setUserList([]);
          setUserLoader(false)
        }
      });
  
      // Cleanup
      return () => unsubscribe();
    }, [currentUserId]);

  // Fetch messages when a user is selected, and reset unread count
  useEffect(() => {
    if (!currentUserId || !selectedUser) return;
    const roomId =
      currentUserId < selectedUser.uid
        ? `${currentUserId}_${selectedUser.uid}`
        : `${selectedUser.uid}_${currentUserId}`;
    const messagesRef = ref(firebasedb, `chat_rooms/${roomId}/messages`);
    // const unreadCountRef = ref(firebasedb, `chat_rooms/${roomId}/UnreadCount/${currentUserId}`);

    // Reset unread count for this chat
    // import("firebase/database").then(({ set }) => set(unreadCountRef, 0));

    const unsubscribe = onValue(messagesRef, (snapshot) => {
      if (snapshot.exists() && typeof snapshot.val() === "object") {
        const msgs = Object.values(snapshot.val() || {}) as Message[];
        msgs.sort((a, b) => a.timestamp - b.timestamp);
        setMessages(msgs);
      } else {
        setMessages([]);
      }
    });
    return () => unsubscribe();
  }, [currentUserId, selectedUser]);    
  return (
    <Grid container spacing={2}>
      {/* User List Column */}
      <Grid size={{xs:4}} >
        <Paper style={{ height: "80vh", overflowY: "auto" }}>        
          <List sx={{padding:2, alignContent:"center"}}>
            {userList.map((user) => (
              <ListItem
                sx={{ margin: 1,
                    backgroundColor: (selectedUser?.uid == user.uid ? '#eee':"")
                 }}
                component={Button}
                key={user.uid}
                onClick={() => setSelectedUser(user)}
                alignItems="center"
              >
                <Box sx={{ display: "flex", alignItems: "center", width: "100%", justifyContent: "space-between" }}>
                  <Box sx={{ display: "flex", alignItems: "center" }}>
                    <Avatar
                      src={user.avatarUrl || user.profileImage || '/default-profile-image.png'}
                      alt={`${user.firstName} ${user.lastName}`}
                      sx={{ marginRight: 2 }}
                    />
                    <ListItemText primary={`${user.firstName} ${user.lastName}`} />                    
                  </Box>
                </Box>
              </ListItem>
            ))}
            {!userLoader && userList.length == 0 &&
                <Typography>No Chat History Found</Typography>                
            }
            {userLoader &&  
              <>
                {[...Array(5)].map((_, idx) => (
                  <ChatUserSkeleton key={idx} />
                ))}
              </>
            }
          </List>
        </Paper>
      </Grid>
      {/* Chat Messages Column */}
      <Grid size={{xs:8}}>
        <Paper style={{ height: "80vh", display: "flex", flexDirection: "column" }}>          
            {selectedUser &&
                <Box sx={{ display: "flex", alignItems: "center"}} padding={2} borderBottom="1px solid #eee">
                <Avatar
                    src={selectedUser.avatarUrl || selectedUser.profileImage || '/default-profile-image.png'}
                    alt={`${selectedUser.firstName} ${selectedUser.lastName}`}
                    sx={{ marginRight: 2 }}
                />
                    <ListItemText primary={`${selectedUser.firstName} ${selectedUser.lastName}`} />
                </Box>      
            }  
            <Box flex={1} p={2} style={{ overflowY: "auto" }}>         
                {selectedUser && (
                <List>
                    {messages.map((msg, idx) => (
                    <ListItem
                        key={idx}
                        style={{
                        justifyContent:
                            msg.senderUid === currentUserId ? "flex-end" : "flex-start",
                        }}
                    >
                        <Box
                            bgcolor={msg.senderUid === currentUserId ? "primary.main" : "grey.300"}
                            color={msg.senderUid === currentUserId ? "white" : "black"}
                            px={2}
                            py={1}
                            borderRadius={2}
                            maxWidth="70%"
                        >
                        <Typography variant="body2">{msg.message}</Typography>
                        <Typography variant="caption" display="block" align="right">
                            {new Date(msg.timestamp).toLocaleTimeString()}
                        </Typography>
                        </Box>
                    </ListItem>
                    ))}
                </List>
                )}
                {!selectedUser && 
                    <Typography variant="h5">User not Selected</Typography>
                }
            </Box>
        </Paper>
      </Grid>
    </Grid>
  );
};
export default UserChatUsers