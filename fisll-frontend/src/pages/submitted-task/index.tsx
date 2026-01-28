import SubmittedTaskListing from '@/components/submitted-task/listing'
import { useParams } from 'react-router';

const SubmittedTask = () => {
    const { id } = useParams<{ id: string, sectionId: string }>();
    return (
        <SubmittedTaskListing goBackUrl={`/games/${id}`} />
    )
}

export default SubmittedTask;
