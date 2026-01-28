import SubmittedTaskListing from '@/components/submitted-task/listing'

const SubmittedTaskDetails = () => {
    return (
        <SubmittedTaskListing goBackUrl={`/game/task-submissions`} />
    )
}

export default SubmittedTaskDetails;
