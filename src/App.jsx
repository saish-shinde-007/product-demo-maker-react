import React from 'react';
import useScreenRecorder from './hooks/useScreenRecorder';
import EditorComponent from './components/EditorComponent';
import './App.css';

const App = () => {
    // Use our custom hook to manage all recording state and logic
    const { isRecording, videoUrl, error, startRecording, stopRecording } = useScreenRecorder();

    // Function to handle the video download, kept here for convenience
    const handleDownload = () => {
        if (videoUrl) {
            const a = document.createElement('a');
            a.href = videoUrl;
            a.download = 'product-demo.webm';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            // Clean up the object URL to free up memory
            URL.revokeObjectURL(videoUrl);
        }
    };

    return (
        <div className="app-container">
            <header className="app-header">
                <h1>Product Demo Maker</h1>
            </header>
            <main className="app-main">
                {/* Display an error message if the hook returns one */}
                {error && <div className="error-message">{error}</div>}

                {/* Conditional rendering based on the app's state */}

                {/* State 1: No recording has started yet */}
                {!isRecording && !videoUrl && (
                    <div className="welcome-screen">
                        <h2>Create a stunning product demo in minutes.</h2>
                        <button className="record-button" onClick={startRecording}>
                            Start Recording
                        </button>
                        <p>Your screen and microphone will be recorded.</p>
                    </div>
                )}

                {/* State 2: Recording is currently in progress */}
                {isRecording && (
                    <div className="recording-status">
                        <div className="recording-dot"></div>
                        <p>Recording in progress... (Click to stop)</p>
                        <button className="stop-button" onClick={stopRecording}>
                            Stop
                        </button>
                    </div>
                )}

                {/* State 3: Recording has finished, show the editor */}
                {videoUrl && !isRecording && (
                    <EditorComponent videoUrl={videoUrl} />
                )}

            </main>
        </div>
    );
};

export default App;