import { Box, Paper, Stack, Typography, IconButton, useTheme, Skeleton } from "@mui/material"
import { Close as CloseIcon, OpenInNew as OpenInNewIcon } from "@mui/icons-material"
import { Fragment, memo, useState } from "react"
import useLinkPreview from "use-link-preview";
import { useGetBranchData } from "@/services/cohortsGroup";
interface LinkPreviewProps {
    url: string;
    customClick?: () => void;
}
export const LinkPreviewCard = ({ url, customClick, }: LinkPreviewProps) => {
    const theme = useTheme()
    const [removed, setRemoved] = useState(false)
    const { metadata, isLoading, } = useLinkPreview(url);
    const { data: branchData, isPending } = useGetBranchData(url);
    let link = branchData;
    if (branchData?.data?.custom_data?.type === "course" && branchData?.data?.custom_data?.course_id) {
        link = `/games/${branchData?.data?.custom_data?.course_id}`
    }
    if (branchData?.data?.custom_data?.type === "reel" && branchData?.data?.custom_data?.reel_id) {
        link = `/reels/${branchData?.data?.custom_data?.reel_id}`
    }    
    if (removed) return null
    if (isLoading || isPending) {
        return (
            <Paper
                sx={{
                    p: 2,
                    borderRadius: 2,
                    bgcolor: theme.palette.mode === "dark" ? "background.paper" : "background.default",
                    border: `1px solid ${theme.palette.divider}`,
                    width: "100%",
                }}
            >
                <Stack spacing={1}>
                    <Skeleton variant="text" width="70%" height={24} />
                    <Skeleton variant="text" width="100%" height={16} />
                    <Skeleton variant="rectangular" height={120} />
                </Stack>
            </Paper>
        )
    }
    const displayDomain = metadata?.domain || new URL(link).hostname

    return (
        <Paper
            elevation={0}
            sx={{
                overflow: "hidden",
                borderRadius: 2,
                bgcolor: theme.palette.mode === "dark" ? "action.hover" : "background.paper",
                border: `1px solid ${theme.palette.divider}`,
                transition: "all 0.3s ease",
                cursor: "pointer",
                "&:hover": {
                    boxShadow: `0 8px 24px ${theme.palette.primary.main}30`,
                    borderColor: theme.palette.primary.main,
                    transform: "translateY(-2px)",
                },
            }}
            title={link}
            onClick={() => {
                if (customClick) customClick();
                else window.open(link, "_blank", "noopener,noreferrer");
            }}
        >
            {/* Preview Content */}
            <Stack direction={{ xs: "column", sm: "row" }} spacing={0}>
                {/* Image Section */}
                {metadata?.img && (
                    <Box
                        component="img"
                        src={metadata?.img as string}
                        alt={metadata?.title || ""}
                        sx={{
                            width: { xs: "100%", sm: 180 },
                            height: { xs: 160, sm: 140 },
                            objectFit: "contain",
                            flexShrink: 0,
                        }}
                    />
                )}

                {/* Content Section */}
                <Stack
                    spacing={1}
                    sx={{
                        p: 2,
                        flex: 1,
                        display: "flex",
                        flexwrap: "wrap",
                        justifyContent: "space-between",
                    }}
                >
                    <Box>
                        {/* Title */}
                        <Typography
                            variant="subtitle2"
                            sx={{
                                fontWeight: 600,
                                color: "text.primary",
                                mb: 0.5,
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                display: "-webkit-box",
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: "vertical",
                            }}
                        >
                            {metadata?.title}
                        </Typography>

                        {/* Description */}
                        <Typography
                            variant="caption"
                            sx={{
                                color: "text.secondary",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                display: "-webkit-box",
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: "vertical",
                                mb: 1,
                                width: "300px",
                            }}
                        >
                            {metadata?.description}
                        </Typography>

                        {/* Domain */}
                        <Stack direction="row" spacing={0.5} alignItems="center">
                            {/* {metadata?. && ( */}
                            {/*     <Box component="img" src={favicon} alt="favicon" sx={{ width: 16, height: 16, borderRadius: "2px" }} /> */}
                            {/* )} */}
                            <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 500 }}>
                                {displayDomain}
                            </Typography>
                        </Stack>
                    </Box>

                    {/* Action Buttons */}
                    <Stack direction="row" spacing={0.5} justifyContent="flex-end" alignItems="center" sx={{ mt: 1 }}>
                        <IconButton                        
                            size="small"
                            component={"button"}
                            sx={{
                                color: "primary.main",
                                transition: "all 0.2s ease",
                                "&:hover": {
                                    bgcolor: "primary.lighter",
                                    transform: "scale(1.1)",
                                },
                            }}
                        >
                            <OpenInNewIcon sx={{ fontSize: 18 }} />
                        </IconButton>
                        <IconButton
                            size="small"
                            onClick={(e) => {
                                e.stopPropagation()
                                setRemoved(true)
                            }}
                            sx={{
                                color: "text.secondary",
                                transition: "all 0.2s ease",
                                "&:hover": {
                                    color: "error.main",
                                    transform: "scale(1.1)",
                                },
                            }}
                        >
                            <CloseIcon sx={{ fontSize: 18 }} />
                        </IconButton>
                    </Stack>
                </Stack>
            </Stack>

            {/* URL Bar at top */}
            {/* {showLink && ( */}
            {/*     <Box */}
            {/*         sx={{ */}
            {/*             px: 2, */}
            {/*             py: 1, */}
            {/*             bgcolor: theme.palette.mode === "dark" ? "background.paper" : "action.hover", */}
            {/*             borderTop: `1px solid ${theme.palette.divider}`, */}
            {/*             display: "flex", */}
            {/*             alignItems: "center", */}
            {/*             justifyContent: "space-between", */}
            {/*         }} */}
            {/*     > */}
            {/*         <Typography */}
            {/*             variant="caption" */}
            {/*             sx={{ */}
            {/*                 color: "text.secondary", */}
            {/*                 fontSize: "0.75rem", */}
            {/*                 overflow: "hidden", */}
            {/*                 textOverflow: "ellipsis", */}
            {/*                 whiteSpace: "nowrap", */}
            {/*                 flex: 1, */}
            {/*             }} */}
            {/*         > */}
            {/*             {url} */}
            {/*         </Typography> */}
            {/*     </Box> */}
            {/* )} */}
        </Paper >
    )
}
const CustomBranchLink = memo(({ url, isCurrentUser }: { url: string, isCurrentUser: boolean }) => {
    const { data: branchData, isPending } = useGetBranchData(url);
    if (isPending) return <Skeleton variant="text" width="50px" height={24} />
    let link = "";
    if (branchData?.data?.custom_data?.type === "course" && branchData?.data?.custom_data?.course_id) {
        link = `/games/${branchData?.data?.custom_data?.course_id}`
    }
    if (branchData?.data?.custom_data?.type === "reel" && branchData?.data?.custom_data?.reel_id) {
        link = `/reels/${branchData?.data?.custom_data?.reel_id}`
    }    
    return (
        <a
            href={link || url}
            target="_blank"
            rel="noopener noreferrer"
            style={{ wordBreak: "break-all", color: isCurrentUser ? "#fff" : "#3B82F6" }}
        >
            {url}
        </a>)
})

export const TextWithLinks = ({ text, isCurrentUser }: { text: string, isCurrentUser: boolean }) => {
    return (
        <>
            {linkifyText(text, isCurrentUser)}
        </>
    );
};

export function linkifyText(text: string, isCurrentUser: boolean) {
    const urlRegex = /(https?:\/\/[^\s]+)/;

    // Step 1: split by line breaks
    const lines = text.split("\n");

    const elements: React.ReactNode[] = [];
    let firstLink: React.ReactNode | null = null;

    lines.forEach((line, lineIndex) => {
        const parts = line.split(urlRegex);

        parts.forEach((part, index) => {
            const isLink = urlRegex.test(part);

            if (isLink && !firstLink) {                
                firstLink = <LinkPreviewCard key={`preview-${lineIndex}-${index}`} url={part} />;
            }
            if (isLink && part.includes(import.meta.env.VITE_BRANCH_DOMAIN)) {
                elements.push(<CustomBranchLink key={`link-${lineIndex}-${index}`} url={part} isCurrentUser={isCurrentUser} />)
            } else if (isLink) {
                elements.push(
                    <a
                        key={`link-${lineIndex}-${index}`}
                        href={part}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ wordBreak: "break-all", color: isCurrentUser ? "#fff" : "#3B82F6" }}
                    >
                        {part}
                    </a>
                );
            } else {
                elements.push(
                    <Fragment key={`text-${lineIndex}-${index}`}>
                        {part}
                    </Fragment>
                );
            }
        });

        // Add a line break after each line except the last one
        if (lineIndex < lines.length - 1) {
            elements.push(<br key={`br-${lineIndex}`} />);
        }
    });

    return [firstLink, ...elements];
}
