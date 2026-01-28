import { useEffect, useRef, useState } from "react";

const useDebounce = (
    value: string,
    delay: number,
    callback?: () => void
) => {
    const [debouncedValue, setDebouncedValue] = useState(value);
    const prevTimeout = useRef<NodeJS.Timeout | null>(null);
    const isFirstRender = useRef(true);

    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            setDebouncedValue(value); 
            return;
        }

        if (prevTimeout.current) {
            clearTimeout(prevTimeout.current);
        }

        prevTimeout.current = setTimeout(() => {
            setDebouncedValue(value);
            if (callback) callback();
        }, delay);

        return () => {
            if (prevTimeout.current) {
                clearTimeout(prevTimeout.current);
            }
        };
    }, [value, delay]);

    return debouncedValue;
};

export default useDebounce;
