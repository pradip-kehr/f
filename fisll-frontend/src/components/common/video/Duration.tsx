import { format } from "@/util";

export default function Duration({ className, seconds }: { className?: string; seconds: number }) {
    return (
        <time dateTime={`P${Math.round(seconds)}S`} className={className}>
            {format(seconds)}
        </time>
    );
}