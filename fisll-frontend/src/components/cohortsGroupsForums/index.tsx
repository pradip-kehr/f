import { useFetGroupDetailsForAdmin, useGetForumsList } from "@/services/cohortsGroup";
import { ArrowBack, Clear, Search } from "@mui/icons-material";
import { Avatar, Box, Button, Card, Container, Grid, IconButton, InputAdornment, Stack, TextField, Typography } from "@mui/material";
import { useNavigate, useParams } from "react-router";
import { useMemo, useState } from "react";
import AddForumDialog from "./addForumDialog";
import { DiscussionCard } from "../courses/details/discussion/DiscussionCard";
import { CohortGroupForumsSkeleton } from "./cohortGroupForumsSkeleton";
import DeleteGroupForum from "./deleteGroupForum";

export default function CohortGroupsForumsComponent() {
    const navigate = useNavigate()
    const { id } = useParams()
    const [search, setSearchTerm] = useState("")
    const [openAddForumDialog, setOpenAddForumDialog] = useState(false)
    const [openDeleteForumDialog, setopenDeleteForumDialog] = useState(false)
    const [initialForum, setInitialForum] = useState<any>({})
    const { data: groupListingData, isPending: groupsStatsPending } = useFetGroupDetailsForAdmin(id || "")
    const { data: forums, isPending: forumsStatusPending } = useGetForumsList({ groupId: id })

    const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        setSearchTerm(event.target.value)
    }
    const filteredData = useMemo(() => {
        return forums?.filter(item =>
            item.title?.toLowerCase().includes(search.toLowerCase())
        );
    }, [forums, search]);
    const handleAddForumDialogOpen = () => {
        setOpenAddForumDialog(true)
        setInitialForum({})
    }
    const handleAddForumDialogClose = () => {
        setOpenAddForumDialog(false)
        setInitialForum({})
    }
    const openEdit = (data: any) => {
        setOpenAddForumDialog(true)
        setInitialForum(data)
    }

    const openDelete = (data: any) => {
        setopenDeleteForumDialog(true)
        setInitialForum(data)
    }

    const closeDelete = () => {
        setopenDeleteForumDialog(false)
        setInitialForum({})
    }

    if (groupsStatsPending) {
        return <CohortGroupForumsSkeleton count={1} />
    }

    return (<>
        {groupsStatsPending ? <CohortGroupForumsSkeleton count={1} /> :
            <Box sx={{ backgroundColor: "background.default" }}>
                <Card
                    sx={{
                        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                        color: "white",
                        p: 3,
                    }}>
                    <Box sx={{ display: "flex", alignItems: "center", mb: 3, justifyContent: "space-between" }}>
                        <Box sx={{ display: "flex", alignItems: "center" }}>
                            <IconButton onClick={() => navigate("/cohorts-groups")} sx={{ color: "white", mr: 2 }}>
                                <ArrowBack />
                            </IconButton>
                            <Typography variant="h4" sx={{ fontWeight: 700 }}>
                                Group Forums
                            </Typography>
                        </Box>
                    </Box>
                    <Grid container spacing={3}>
                        <Grid size={{ xs: 12, md: 10 }}>
                            <Box sx={{ display: "flex", mb: 2 }}>
                                <Avatar src={groupListingData?.data?.avatar || "/default-profile-image.png"} sx={{ width: 60, height: 60, mr: 2 }} />
                                <Box>
                                    <Typography variant="h5" sx={{ fontWeight: 700, mb: 0.5 }}>
                                        {groupListingData?.data?.name || "No title"}
                                    </Typography>
                                    {groupListingData?.data?.creator?.first_name && groupListingData?.data?.creator?.last_name && (
                                        <Typography variant="body1" sx={{ opacity: 0.9 }}>
                                            by {groupListingData?.data?.creator?.first_name} {groupListingData?.data?.creator?.last_name}
                                        </Typography>
                                    )}
                                    {groupListingData?.data?.total_members && groupListingData?.data?.total_members && (
                                        <Typography variant="body2" sx={{ opacity: 0.9 }}>
                                            {groupListingData?.data?.total_members} Members
                                        </Typography>
                                    )}
                                </Box>
                            </Box>
                            {groupListingData?.data?.description && groupListingData?.data?.description && (
                                <Typography variant="body1" sx={{ opacity: 0.9, mb: 2 }}>
                                    {groupListingData?.data?.description}
                                </Typography>
                            )}

                        </Grid>
                        <Grid size={{ xs: 12, md: 2 }}>
                            {groupListingData?.data?.type == 'cohort' && groupListingData?.data?.allow_forum && (
                                <Box sx={{ display: "flex", alignItems: "center", my: 1, justifyContent: "flex-end" }}>
                                    <Button sx={{ color: "primary.main", backgroundColor: "primary.main", borderRadius: 2 }} onClick={handleAddForumDialogOpen}>
                                        <Typography variant="body1" sx={{ fontWeight: 700, mb: 0.5, color: "white" }} >
                                            Add New Forum
                                        </Typography>
                                    </Button>
                                </Box>)
                            }
                        </Grid>
                    </Grid>
                </Card>

                <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", my: 1, flexDirection: "column" }}>
                    <TextField
                        placeholder="Search..."
                        value={search}
                        fullWidth
                        onChange={handleSearchChange}
                        sx={{ flexGrow: 1, mb: 2 }}
                        slotProps={{
                            input: {
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <Search sx={{ color: "#9CA3AF" }} />
                                    </InputAdornment>
                                ),
                                endAdornment: search && (
                                    <InputAdornment position="end">
                                        <IconButton size="small" onClick={() => setSearchTerm("")}>
                                            <Clear sx={{ fontSize: "1rem" }} />
                                        </IconButton>
                                    </InputAdornment>
                                ),
                            },
                        }}
                    />
                </Box>
                {forumsStatusPending ? (
                    <CohortGroupForumsSkeleton count={3} />
                ) : forums?.length === 0 ? (
                    <Typography sx={{ color: "#6B7280" }}>No Groups Forums Found</Typography>
                ) : (<></>)
                }
                <Container maxWidth="lg" sx={{ mt: 3 }}>
                    <Stack spacing={2}>
                        {filteredData?.map((discussion) => (
                            <DiscussionCard key={discussion.id} discussion={discussion} type={groupListingData?.data?.type} openEdit={openEdit} openDelete={openDelete} />
                        ))}
                    </Stack>
                </Container>
                {openAddForumDialog &&
                    <AddForumDialog
                        open={openAddForumDialog}
                        onClose={handleAddForumDialogClose}
                        initial={initialForum}
                        groupId={id || ""}
                    />
                }
                {openDeleteForumDialog &&
                    <DeleteGroupForum
                        open={openDeleteForumDialog}
                        onClose={closeDelete}
                        initial={initialForum}
                        groupId={id || ""}
                    />
                }
            </Box>
        }

    </>)
}
