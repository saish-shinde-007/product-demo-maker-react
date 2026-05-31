import { useState, useRef, useCallback } from 'react';

const useScreenRecorder = () => {
    const [isRecording, setIsRecording] = useState(false);
    const [videoUrl, setVideoUrl] = useState(null);
    const [error, setError] = useState(null);
    const mediaRecorderRef = useRef(null);
    const mediaStreamRef = useRef(null);
    const recordedChunks = useRef([]);

    const startRecording = useCallback(async () => {
        if (isRecording) return;
        setIsRecording(true);
        setVideoUrl(null); // Reset video URL for a new recording
        setError(null);

        try {
            // Get display media (screen, window, or tab) and system audio
            const stream = await navigator.mediaDevices.getDisplayMedia({
                video: true,
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                },
            });

            // Combine display media and microphone audio for a full demo
            const audioStream = await navigator.mediaDevices.getUserMedia({
                audio: true,
            });

            const fullStream = new MediaStream([
                ...stream.getVideoTracks(),
                ...audioStream.getAudioTracks(),
            ]);

            mediaStreamRef.current = fullStream;
            recordedChunks.current = [];

            const options = { mimeType: 'video/webm; codecs=vp9' };
            mediaRecorderRef.current = new MediaRecorder(fullStream, options);

            mediaRecorderRef.current.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    recordedChunks.current.push(event.data);
                }
            };

            mediaRecorderRef.current.onstop = () => {
                const blob = new Blob(recordedChunks.current, { type: 'video/webm' });
                setVideoUrl(URL.createObjectURL(blob));
                // Clean up the stream tracks
                fullStream.getTracks().forEach((track) => track.stop());
            };

            mediaRecorderRef.current.start();
        } catch (err) {
            console.error("Error starting recording:", err);
            setError("Failed to start recording. Please check permissions.");
            setIsRecording(false);
            // Clean up in case of an error
            if (mediaStreamRef.current) {
                mediaStreamRef.current.getTracks().forEach((track) => track.stop());
            }
        }
    }, [isRecording]);

    const stopRecording = useCallback(() => {
        if (!isRecording) return;

        mediaRecorderRef.current?.stop();
        setIsRecording(false);
    }, [isRecording]);

    return { isRecording, videoUrl, error, startRecording, stopRecording };
};

export default useScreenRecorder;