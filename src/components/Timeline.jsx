import React from 'react';
import './Timeline.css';

const Timeline = ({ videoDuration, annotations, isRendering, onRenderAndDownload, onStartNewRecording, onJumpToTime }) => {
    // This function renders the visual markers on the timeline
    const renderTimelineMarkers = () => {
        if (!videoDuration || annotations.length === 0) {
            return null;
        }

        // We use a separate click handler for the markers to avoid
        // interference with the timeline bar itself.
        return annotations.map((anno, index) => (
            <div
                key={index}
                className="timeline-marker"
                style={{ left: `${(anno.timestamp / videoDuration) * 100}%` }}
                onClick={(e) => {
                    e.stopPropagation(); // Prevents click from bubbling up to the timeline-bar
                    onJumpToTime(anno.timestamp);
                }}
                title={`Annotation at ${anno.timestamp.toFixed(1)}s`}
            ></div>
        ));
    };

    return (
        <div className="timeline-container">
            <div className="timeline-bar">
                {renderTimelineMarkers()}
            </div>

            <div className="action-buttons-bottom">
                {isRendering ? (
                    <div className="rendering-status">
                        <div className="spinner"></div>
                        <p>Rendering video... this may take a moment.</p>
                    </div>
                ) : (
                    <button className="download-button" onClick={onRenderAndDownload}>
                        Render & Download
                    </button>
                )}
                <button className="new-recording-button" onClick={onStartNewRecording}>
                    Start a New Recording
                </button>
            </div>
        </div>
    );
};

export default Timeline;
