import { Menu, MenuItem } from '@mui/material'
import Delete from '@mui/icons-material/Delete';

type Props = {
    handleMenuClose: () => void;
    anchorEl: HTMLElement | null;
    deleteComment: () => void;
}

const CommentOptions = ({ handleMenuClose, anchorEl, deleteComment }: Props) => {
    return (
        <>
            <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={handleMenuClose}
                transformOrigin={{ horizontal: "right", vertical: "top" }}
                anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
            >
                {/* <MenuItem onClick={handleReply}> */}
                {/*     <Reply sx={{ mr: 1 }} /> */}
                {/*     Reply */}
                {/* </MenuItem> */}
                {/* <MenuItem onClick={handleMenuClose}>
                    <Flag sx={{ mr: 1 }} />
                    Report
                </MenuItem> */}
                {/* <MenuItem onClick={handleMenuClose}>
                    <Block sx={{ mr: 1 }} />
                    Block User
                </MenuItem> */}
                <MenuItem onClick={deleteComment}>
                    <Delete color="error" sx={{ mr: 1 }} />
                    Delete Comment
                </MenuItem>
            </Menu>
        </>
    )
}

export default CommentOptions