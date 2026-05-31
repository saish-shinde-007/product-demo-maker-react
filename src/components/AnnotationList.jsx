import React from 'react';
import './AnnotationList.css';

// Helper function to format seconds into a mm:ss string
const formatTime = (timeInSeconds) => {
    const minutes = Math.floor(timeInSeconds / 60);
    const seconds = Math.floor(timeInSeconds % 60);
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

const AnnotationList = ({ annotations, onJumpToTime, onDeleteAnnotation }) => {
    return (
        <div className="annotation-list-container">
            <h4>Annotations ({annotations.length})</h4>
            <ul className="annotation-list">
                {annotations.length === 0 ? (
                    <p>No annotations yet.</p>
                ) : (
                    annotations.map((annotation, index) => (
                        <li
                            key={index}
                            className="annotation-item"
                        >
                            <div
                                className="annotation-content"
                                onClick={() => onJumpToTime(annotation.timestamp)}
                            >
                <span className="annotation-type">
                  {annotation.type === 'click' ? 'Click' : annotation.type === 'text' ? 'Text' : annotation.type === 'arrow' ? 'Arrow' : 'Rectangle'}
                </span>
                                <span className="annotation-time">
                  {formatTime(annotation.timestamp)}
                </span>
                            </div>
                            <button
                                className="delete-button"
                                onClick={() => onDeleteAnnotation(index)}
                            >
                                🗑️
                            </button>
                        </li>
                    ))
                )}
            </ul>
        </div>
    );
};

export default AnnotationList;
