import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { Box, Button, DialogContent, Tooltip, useTheme, } from "@mui/material";
import { useAgoraChat } from "@/agora/agoraChat";
import ChatMessage from "./ChatMessage";
import { GROUP_TYPE, GroupsList, MessageType } from "@/services/cohortsGroup/cohortsGroupType";
import { useAppSelector } from "@/hooks/reduxHooks";
import MessageInput from "./MessageInput";
import { useGetGroupMessages, useRemoveMessageReaction, useSendAgoraMessage, useSendMessageReaction, useSendNotification } from "@/services/cohortsGroup";
import { AgoraChat } from "agora-chat";
import AC from "agora-chat";
import { ChatLoading } from "./ChatLoading";
import { createImageBlob } from "@/util";
import FileDownloadIcon from "@mui/icons-material/FileDownload"
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown"
type Props = {
    members: any[];
    groupName: string;
    agora_channel_id: string;
    group_type: string;
    group_details: GroupsList
}
type MessageAction =
    | { type: "ADD_OLDER"; payload: Partial<MessageType>[] }
    | { type: "ADD_ONE"; payload: Partial<MessageType> }
    | { type: "UPDATE_ONE"; payload: Partial<MessageType> }
    | { type: "ADD_REACTION"; payload: Partial<MessageType> };
function messageReducer(state: Partial<MessageType>[], action: MessageAction): Partial<MessageType>[] {
    switch (action.type) {
        case "ADD_OLDER": {
            const older = [...action.payload].reverse();
            return [...older, ...state];
        }
        case "ADD_ONE": {
            return [...state, action.payload];
        }
        case "UPDATE_ONE": {
            return state.map((msg) =>
                msg.ext?.tmp_id === action.payload.ext?.tmp_id
                    ? { ...msg, ...action.payload }
                    : msg
            );
        }
        case "ADD_REACTION": {
            return state.map((msg) =>
                msg.id === action.payload.messageId
                    ? { ...msg, reactions: [...(action.payload.reactions || [])] }
                    : msg
            );
        }
        default:
            return state;
    }
}
export default function ChatWindow({ group_details, members, groupName, agora_channel_id, group_type }: Props) {
    const theme = useTheme();
    const [newMessage, setNewMessage] = useState("");
    // const [messages, setMessages] = useState<Partial<MessageType>[]>([]);
    const [messages, setMessages] = useReducer(messageReducer, []);
    const [selectedReply, setSelectedReply] = useState<MessageType>();
    const [latestMember, setLatestMember] = useState<any[]>([]);
    const [cursor, setCursor] = useState<string | null>("");
    const userDetails = useAppSelector((store) => store?.user?.details);
    const client = useAgoraChat(userDetails?.username?.replace(/-/g, "")!);
    const [selectedFiles, setSelectedFiles] = useState<File[]>([])
    const messagesContainerRef = useRef<HTMLDivElement>(null)
    const messagesEndRef = useRef<HTMLDivElement>(null)
    const fileUploadRef = useRef<HTMLInputElement>(null);
    const [showScrollButton, setShowScrollButton] = useState(false);
    const pageSize = useMemo(() => 200, []);
    const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(null)
    const { data: messagesData, isLoading: messagesLoading, isRefetching } = useGetGroupMessages(client, agora_channel_id, pageSize, cursor);
    const { mutate: sendNotification, } = useSendNotification();
    const [notificationMessage, setNotificationMessage] = useState<string>("");
    const { mutate: sendMessage, } = useSendAgoraMessage((data) => {
        sendNotification({
            groups: [
                {
                    id: group_details.id,
                    group_id: agora_channel_id,
                    group_name: group_details.name,
                    conversationType: "GROUP",
                }
            ],
            members: [],
            body: `${notificationMessage}`,
            extra: JSON.stringify({
                'type': 'chat',
                'conversationType': 'GROUP',
                'group_id': agora_channel_id,
                'id': group_details.id,
                'group_name': groupName || '',
            })
        });
        setNotificationMessage("");
        if (data.message?.ext?.tmp_id) {
            setMessages({
                type: "UPDATE_ONE",
                payload: {
                    ...data.message,
                    isSending: false
                }
            })
        }
    });
    const { mutate: sendReaction, } = useSendMessageReaction(()=>{
        console.log("sendReaction data")
    });
    const { mutate: removeReaction, } = useRemoveMessageReaction(()=>{
        console.log("removeReaction data")
    });

    const sendReactionOnMessage = (data:any) => {
        if (!client) return;

        const filter = data.message?.reactions?.find((msg:any) => msg.reaction === data.emoji)
        const Request = {
            messageId:data.message.id,
            reaction:data.emoji,                       
        }
        if(filter != undefined && filter.userList?.includes(userDetails?.username?.replace(/-/g, "")!)){
            removeReaction({options:Request,client})
        }else{        
            sendReaction({options:Request,client})
        }                       
    }
    
    useEffect(() => {
        if (!client) return;
        client.addEventHandler("groupChat", {
            onTextMessage: (msg: any) => {
                console.log("onTextMessage", msg)
                if (msg.chatType === "groupChat" && msg.to == agora_channel_id) {
                    // setMessages((prev) => [...prev, msg]);
                    setMessages({
                        type: "ADD_ONE",
                        payload: {
                            ...msg,
                        }
                    })
                    scrollToBottom();
                }
            },
            onImageMessage: (msg: any) => {
                if (msg.chatType === "groupChat" && msg.to == agora_channel_id) {
                    // setMessages((prev) => [...prev, msg]);
                    setMessages({
                        type: "ADD_ONE",
                        payload: {
                            ...msg,
                        }
                    })
                    scrollToBottom();
                }
            },
            onVideoMessage: (msg: any) => {
                if (msg.chatType === "groupChat" && msg.to == agora_channel_id) {
                    setMessages({
                        type: "ADD_ONE",
                        payload: {
                            ...msg,
                        }
                    })
                    scrollToBottom();
                }
            },
            onAudioMessage: (msg: any) => {
                if (msg.chatType === "groupChat" && msg.to == agora_channel_id) {
                    setMessages({
                        type: "ADD_ONE",
                        payload: {
                            ...msg,
                        }
                    })
                    scrollToBottom();
                }
            },
            onCustomMessage: (msg: any) => {
                if (msg.chatType === "groupChat" && msg.to == agora_channel_id) {
                    setMessages({
                        type: "ADD_ONE",
                        payload: {
                            ...msg,
                        }
                    })
                    scrollToBottom();
                }
            },
            onReactionChange: (msg: any) => { 
                if (msg.chatType === "groupChat" && msg.to == agora_channel_id) {                               
                    setMessages({
                        type: "ADD_REACTION",
                        payload: {
                            ...msg,
                            reactions: msg.reactions.filter((r:any) => r.count > 0),
                        }
                    })
                }
            },    
        });
        return () => {
            client.removeEventHandler("groupChat");
        };
    }, [client]);
    useEffect(() => {        
        if (messagesLoading || isRefetching) return;        
        const data = [...messagesData?.messages || []]
        setMessages({
            type: "ADD_OLDER",
            payload: data
        });
        // setMessages(() => [...(messagesData?.messages?.reverse() || [])]); // append older messages

        // TODO: set cursor when you want next page
        // setCursor(messagesData.cursor);
    }, [JSON.stringify(messagesData?.messages), messagesLoading, isRefetching])
    const handleSend = async () => {
        if ((!newMessage && !selectedFiles.length) || !client) return;
        // const response = await sendGroupMessage(client, groupId, newMessage);
        const tmpId = new Date().getTime();
        let file: AgoraChat.FileObj | undefined = undefined;
        if (selectedFiles.length > 0 && fileUploadRef.current) {
            let input = document.getElementById("chatfileInput") as HTMLInputElement;
            file = AC.utils.getFileUrl(input);
        }
        const type = file ? "img" : "txt";
        const ext = {
            tmp_id: tmpId,
            file_length: file?.data?.size,
            ...(selectedReply ? {
                // reply_message: selectedReply,
                reply_to_content: selectedReply.type === "img" ? "📷 Photo" : selectedReply.msg,
                reply_to_msg_id: selectedReply.id,
                reply_to_sender: selectedReply?.user?.display_name,
                reply_to_sender_id: selectedReply.from,
                reply_to_type: selectedReply.type,
                reply_to_url: selectedReply?.url || "",
            } : {}),
        };
        const options: AgoraChat.CreateMsgType = {
            chatType: "groupChat",
            type,
            to: agora_channel_id,
            msg: newMessage,
            ext,
            from: "",
            ...(file ? {
                file,
                onFileUploadError: function() {
                    console.log("onFileUploadError");
                },
                onFileUploadProgress: function(e) {
                    console.log("inProgress", e);
                },
                onFileUploadComplete: function() {
                    console.log("onFileUploadComplete");
                },
            } : {}),
        }
        sendMessage({
            client, options
        });


        let imageUrl = "";
        if (selectedFiles.length > 0 && fileUploadRef.current) {
            imageUrl = await createImageBlob(selectedFiles[0]) as string;
        }
        setMessages({
            type: "ADD_ONE",
            payload: {
                msg: newMessage,
                type,
                from: userDetails?.username?.replace(/-/g, ""),
                time: new Date().getTime(),
                ext,
                isSending: true,
                url: imageUrl,
            }
        })
        setNotificationMessage(newMessage);
        setNewMessage("");
        setSelectedFiles([]);
        setSelectedReply(undefined);
    };

    useEffect(() => {        
        const enrichedMessages = messages.map((msg: any) => {
            const member = members.find((m: any) => m.agora_user_id === msg.from);
            const memberMap = new Map(
                members.map(m => [m.agora_user_id, m])
              );
              const reactionMembers = msg.reactions?.map((r: any) => ({
                ...r,
                members: r.userList
                  .map((userId: any) => memberMap.get(userId))
                  .filter(Boolean)
              }));            
            return {
                ...msg,
                reactions:reactionMembers,
                user: member ? {
                    first_name: member.first_name,
                    last_name: member.last_name,
                    avatar: member.profile_url,
                    display_name: member.display_name,
                } : null
            };
        });
        setLatestMember(enrichedMessages);
    }, [messages, members]);
    const handleScroll = () => {
        if (!messagesContainerRef.current) return

        // Show scroll to bottom button when not at the bottom
        const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current
        const isNearBottom = scrollHeight - scrollTop - clientHeight < 100
        setShowScrollButton(!isNearBottom)
    }
    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
        setShowScrollButton(false);
    }
    const handleScrollToMessage = (messageId: string) => {
        const messageElement = document.getElementById(`message-${messageId}`)
        if (messageElement && messagesContainerRef.current) {
            messageElement.scrollIntoView({ behavior: "smooth", block: "center" })
            setHighlightedMessageId(messageId)

            // Remove highlight after 1.5 seconds
            setTimeout(() => {
                setHighlightedMessageId(null)
            }, 1500)
        }
    }
    useEffect(() => {        
        if (!messagesEndRef.current || messages.length === 0 || !!cursor) return;
        setTimeout(() => {
            scrollToBottom();
        }, 100);
    }, [messages, messagesEndRef.current])
    // const handleScroll = () => {
    //     if (!messagesContainerRef.current) return
    //
    //     const { scrollTop } = messagesContainerRef.current
    //
    //     // Trigger load when user scrolls near the top (within 200px)
    //     if (scrollTop < 200 /*&& !loading && hasMore*/) {
    //         loadMessages()
    //     }
    // }
    return (
        <>
            <DialogContent
                sx={{
                    p: 0,
                    display: "flex",
                    flexDirection: "column",
                    height: "100%",
                }}
            >
                {/* onScroll={handleScroll} */}
                <Box
                    ref={messagesContainerRef}
                    onScroll={handleScroll}
                    sx={{
                        flex: 1,
                        overflowY: "auto",
                        p: { xs: 1.5, sm: 3 },
                        display: "flex",
                        flexDirection: "column",
                        gap: 2,
                        bgcolor: "background.default",
                        "&::-webkit-scrollbar": {
                            width: "8px",
                        },
                        "&::-webkit-scrollbar-track": {
                            bgcolor: "transparent",
                        },
                        "&::-webkit-scrollbar-thumb": {
                            bgcolor: theme.palette.mode === "dark" ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.2)",
                            borderRadius: "4px",
                            "&:hover": {
                                bgcolor: theme.palette.mode === "dark" ? "rgba(255,255,255,0.3)" : "rgba(0,0,0,0.3)",
                            },
                        },
                    }}
                >

                    {messagesData?.cursor && messagesData?.cursor !== "undefined" && (
                        <Box sx={{ display: "flex", justifyContent: "center", py: 1 }}>
                            <Button
                                onClick={() => {
                                    setCursor(messagesData?.cursor);
                                }}
                                disabled={messagesLoading}
                                startIcon={<FileDownloadIcon />}
                                sx={{
                                    textTransform: "none",
                                    borderRadius: 3,
                                    px: 3,
                                    py: 0.75,
                                    fontSize: "0.95rem",
                                    fontWeight: 500,
                                    background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
                                    color: "white",
                                    boxShadow: `0 4px 15px ${theme.palette.primary.main}40`,
                                    transition: "all 0.3s ease",
                                    "&:hover": {
                                        transform: "translateY(-2px)",
                                        boxShadow: `0 6px 20px ${theme.palette.primary.main}60`,
                                    },
                                    "&:disabled": {
                                        opacity: 0.7,
                                    },
                                }}
                            >
                                {messagesLoading ? "Loading..." : "Load More"}
                            </Button>
                        </Box>
                    )}
                    {messagesLoading &&
                        <ChatLoading />
                    }
                    {latestMember?.map((msg, index) => (
                        <Box key={msg.id + `${msg.time}`} >
                            <div id={`message-${msg.id}`}>
                                <ChatMessage message={msg} showTimestamp={
                                    index === 0 ||
                                    (index > 0 &&
                                        new Date(messages[index - 1]?.time || 0).getTime() - new Date(msg?.time || 0).getTime() >
                                        5 * 60000)
                                }
                                    setSelectedReply={setSelectedReply}
                                    onScrollToMessage={handleScrollToMessage}
                                    isHighlighted={highlightedMessageId === msg.id}
                                    group_type={group_type}
                                    sendReaction={sendReactionOnMessage}
                                />
                            </div>
                        </Box>
                    ))}
                    <div id="messagesEndRef" ref={messagesEndRef} />
                </Box>
                {showScrollButton && (
                    <Tooltip title="Scroll to bottom" placement="left">
                        <Box
                            onClick={scrollToBottom}
                            sx={{
                                position: "absolute",
                                bottom: 100,
                                right: 20,
                                width: 48,
                                height: 48,
                                borderRadius: "50%",
                                background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                cursor: "pointer",
                                boxShadow: `0 4px 15px ${theme.palette.primary.main}40`,
                                transition: "all 0.3s ease",
                                animation: "float 2s ease-in-out infinite",
                                "&:hover": {
                                    transform: "scale(1.1)",
                                    boxShadow: `0 6px 20px ${theme.palette.primary.main}60`,
                                },
                                "@keyframes float": {
                                    "0%, 100%": {
                                        transform: "translateY(0px)",
                                    },
                                    "50%": {
                                        transform: "translateY(-8px)",
                                    },
                                },
                            }}
                        >
                            <KeyboardArrowDownIcon sx={{ color: "white", fontSize: 28 }} />
                        </Box>
                    </Tooltip>
                )}
                {group_type === GROUP_TYPE.COHORT && <MessageInput message={newMessage} onChange={setNewMessage} onSend={handleSend} selectedFiles={selectedFiles} setSelectedFiles={setSelectedFiles} fileUploadRef={fileUploadRef} selectedReply={selectedReply} setSelectedReply={setSelectedReply} />}
            </DialogContent>
        </>

    )

}
