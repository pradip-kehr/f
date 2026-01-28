import { STATUS } from "@/util"
import Uppy from "@uppy/core"
import XHRUpload from "@uppy/xhr-upload"
import { useEffect, useMemo, useRef, useState } from "react"
import '@uppy/core/dist/style.min.css';
import '@uppy/dashboard/dist/style.min.css';
import { toast } from "react-toastify";

type Props = {
    id?: string
    file?: File;
    md5_hash: string;
    uploadUrl?: string;
    removeUploadContent?: (id?: string) => void
    onUploadSuccess?: () => void;
}
export const useUploadProcessor = ({ id, file, uploadUrl, removeUploadContent, onUploadSuccess, md5_hash }: Props) => {
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState<string>("");
    const [uploadProgress, setUploadProgress] = useState(0)
    const uploadStartTimeRef = useRef<number | null>(null);
    const uppy = useMemo(() => new Uppy({
        restrictions: {
            maxNumberOfFiles: 1,
        },
    }).use(XHRUpload, {
        endpoint: uploadUrl || "",
        method: 'PUT',
        formData: false,
        headers: {
            'Content-Type': file?.type || "",
            ...(md5_hash ? { 'Content-MD5': md5_hash } : {}),
        },
        getResponseData(_xhr) {
            if (_xhr?.status !== 200) {
                throw new Error('S3 did not respond with 200 OK');
            }
            return {
                url: "objectUrl",
            };
        },
    }), [file, uploadUrl]);
    useEffect(() => {
        if (file && uppy?.getFiles()?.length <= 0)
            uppy.addFile(file);
    }, [file, uppy]);
    useEffect(() => {
        uppy.on('upload', () => {
            setLoading(true);
            setUploadProgress(0); // Reset progress
            uploadStartTimeRef.current = Date.now();
        });
        uppy.on("upload-error", () => {
            console.log("error")
            toast.error("Failed to upload. please try again")
            setLoading(false);
            handleUploadAction(STATUS.error.value);
        })
        uppy.on('upload-progress', (_file, progress) => {
            // const now = Date.now();
            // const elapsed = (now - (uploadStartTimeRef.current ?? now)) / 1000; // seconds

            // const bytesUploaded = progress?.bytesUploaded;
            // const bytesTotal = progress?.bytesTotal || 1;

            // const speed = bytesUploaded / (elapsed || 1); // bytes/sec
            // const remaining = (bytesTotal - bytesUploaded) / (speed || 1); // seconds
            const percent = progress.bytesTotal
                ? parseFloat(((progress.bytesUploaded / progress.bytesTotal) * 100).toFixed(2))
                : 0;
            setUploadProgress(percent);

        });
        uppy.on('complete', (result) => {
            toast.success("Upload completed successfully")
            setLoading(false);
            if ((result?.failed?.length || 0) <= 0 && (result?.successful?.length || 0) > 0) {
                onUploadSuccess?.();
            }
        });
        return () => {
            uppy.clear();
        };
    }, [uppy]);
    const removeUpload = () => {
        setLoading(false);
        uppy.clear()
        removeUploadContent?.(id);
    }
    const handleUploadAction = (action: string) => {
        setStatus(action as keyof typeof STATUS)
        switch (action) {
            case "pause":
                uppy.pauseAll();
                break;
            case "resume":
                uppy.resumeAll()
                break;
            case "cancel":
                uppy.cancelAll()
                break;
            case "retry":
                uppy.retryAll()
                break;
        }

    }
    return {
        status,
        uploadProgress,
        removeUpload,
        startUpload: () => {
            uppy.upload();
        },
        setStatus,
        loading,
    }
}
