import { COURSE_CONTENT_TYPES } from "@/services/course/types"

import QuizIcon from '@mui/icons-material/Quiz';
import PollIcon from '@mui/icons-material/Poll';
import ImageIcon from '@mui/icons-material/Image';
import GroupsIcon from '@mui/icons-material/Groups';
import ArticleIcon from '@mui/icons-material/Article';
import PlayCircleIcon from '@mui/icons-material/PlayCircle';
import HeadphonesIcon from '@mui/icons-material/Headphones';
import AssignmentIcon from '@mui/icons-material/Assignment';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import FormatColorTextIcon from '@mui/icons-material/FormatColorText';

export const getTypeIcon = (type: string) => {
    switch (type) {
        case COURSE_CONTENT_TYPES.video.value:
            return <PlayCircleIcon sx={{ color: "#ef4444" }} />
        case COURSE_CONTENT_TYPES.audio.value:
            return <HeadphonesIcon sx={{ color: "#8b5cf6" }} />
        case COURSE_CONTENT_TYPES.image.value:
            return <ImageIcon sx={{ color: "#8b5cf6" }} />
        case COURSE_CONTENT_TYPES.text.value:
            return <FormatColorTextIcon sx={{ color: "#8042da" }} />
        case COURSE_CONTENT_TYPES.pdf.value:
            return <PictureAsPdfIcon sx={{ color: "#10b981" }} />
        case COURSE_CONTENT_TYPES.quiz.value:
            return <QuizIcon />;
        case COURSE_CONTENT_TYPES.survey.value:
            return <PollIcon sx={{ color: COURSE_CONTENT_TYPES.survey.color }} />;
        case COURSE_CONTENT_TYPES.task.value:
            return <AssignmentIcon sx={{ color: "#aa3200" }} />
        case COURSE_CONTENT_TYPES.meeting.value:
            return <GroupsIcon sx={{ color: "#ec4899" }} />
        default:
            return <ArticleIcon />
    }
}