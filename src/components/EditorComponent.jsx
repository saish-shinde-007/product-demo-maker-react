import React, { useState, useRef, useEffect } from 'react';
import AnnotationList from './AnnotationList';
import Timeline from './Timeline';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile } from '@ffmpeg/util';
import '../App.css';

const ffmpeg = new FFmpeg();
ffmpeg.on('log', ({ message }) => console.log(message));

const EditorComponent = ({ videoUrl }) => {
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const [annotations, setAnnotations] = useState([]);
    const [currentTime, setCurrentTime] = useState(0);
    const [activeTool, setActiveTool] = useState('click');
    const [textInput, setTextInput] = useState('');
    const [videoDimensions, setVideoDimensions] = useState({ width: 800, height: 450 });
    const [isRendering, setIsRendering] = useState(false);
    const [textColor, setTextColor] = useState('#ffffff');
    const [arrowStyle, setArrowStyle] = useState('normal');
    const [videoTitle, setVideoTitle] = useState('My Product Demo');

    // New state for text styling
    const [fontSize, setFontSize] = useState(24);
    const [textPlacement, setTextPlacement] = useState('click');

    // A simple function to draw annotations on the canvas
    const drawAnnotations = (ctx, videoTime) => {
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

        annotations.forEach(annotation => {
            if (videoTime >= annotation.timestamp && videoTime <= annotation.timestamp + 2) {
                if (annotation.type === 'click') {
                    ctx.fillStyle = 'rgba(255, 255, 0, 0.6)';
                    ctx.beginPath();
                    ctx.arc(annotation.x, annotation.y, 25, 0, 2 * Math.PI);
                    ctx.fill();
                }
                if (annotation.type === 'text') {
                    ctx.font = `${annotation.style.size}px Arial`;
                    ctx.fillStyle = annotation.style.color;
                    ctx.strokeStyle = 'black';
                    ctx.lineWidth = 2;
                    ctx.fillText(annotation.style.text, annotation.x, annotation.y);
                    ctx.strokeText(annotation.style.text, annotation.x, annotation.y);
                }
                if (annotation.type === 'arrow') {
                    ctx.strokeStyle = annotation.style.color;
                    ctx.lineWidth = 4;
                    ctx.beginPath();
                    if (annotation.style.type === 'normal') {
                        ctx.moveTo(annotation.x, annotation.y);
                        ctx.lineTo(annotation.x - 50, annotation.y - 50);
                        ctx.stroke();
                        ctx.beginPath();
                        ctx.moveTo(annotation.x, annotation.y);
                        ctx.lineTo(annotation.x - 30, annotation.y - 45);
                        ctx.moveTo(annotation.x, annotation.y);
                        ctx.lineTo(annotation.x - 45, annotation.y - 30);
                        ctx.stroke();
                    } else if (annotation.style.type === 'thin') {
                        ctx.lineWidth = 2;
                        ctx.moveTo(annotation.x, annotation.y);
                        ctx.lineTo(annotation.x - 50, annotation.y - 50);
                        ctx.stroke();
                        ctx.beginPath();
                        ctx.moveTo(annotation.x, annotation.y);
                        ctx.lineTo(annotation.x - 20, annotation.y - 40);
                        ctx.moveTo(annotation.x, annotation.y);
                        ctx.lineTo(annotation.x - 40, annotation.y - 20);
                        ctx.stroke();
                    }
                }
                if (annotation.type === 'rectangle') {
                    ctx.strokeStyle = '#4c51bf';
                    ctx.lineWidth = 4;
                    ctx.strokeRect(annotation.x, annotation.y, 100, 50);
                }
            }
        });
    };

    useEffect(() => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas) return;

        const handleTimeUpdate = () => {
            const ctx = canvas.getContext('2d');
            setCurrentTime(video.currentTime);
            drawAnnotations(ctx, video.currentTime);
        };

        const handleLoadedMetadata = () => {
            setVideoDimensions({
                width: video.videoWidth,
                height: video.videoHeight,
            });
        };

        video.addEventListener('timeupdate', handleTimeUpdate);
        video.addEventListener('loadedmetadata', handleLoadedMetadata);

        return () => {
            video.removeEventListener('timeupdate', handleTimeUpdate);
            video.removeEventListener('loadedmetadata', handleLoadedMetadata);
        };
    }, [annotations, videoDimensions]);

    const handleVideoClick = (e) => {
        const video = videoRef.current;
        if (!video) return;

        const rect = video.getBoundingClientRect();
        const scaleX = videoDimensions.width / rect.width;
        const scaleY = videoDimensions.height / rect.height;
        const x = (e.clientX - rect.left) * scaleX;
        const y = (e.clientY - rect.top) * scaleY;

        let newAnnotation = null;

        if (activeTool === 'click') {
            newAnnotation = { type: 'click', timestamp: video.currentTime, x: x, y: y };
        } else if (activeTool === 'text' && textInput) {
            newAnnotation = {
                type: 'text',
                timestamp: video.currentTime,
                x: x,
                y: textPlacement === 'bottom' ? videoDimensions.height - 50 : y,
                style: {
                    text: textInput,
                    color: textColor,
                    size: fontSize,
                }
            };
        } else if (activeTool === 'arrow') {
            newAnnotation = {
                type: 'arrow',
                timestamp: video.currentTime,
                x: x,
                y: y,
                style: {
                    color: textColor,
                    type: arrowStyle,
                }
            };
        } else if (activeTool === 'rectangle') {
            newAnnotation = {
                type: 'rectangle',
                timestamp: video.currentTime,
                x: x,
                y: y,
            };
        }

        if (newAnnotation) {
            setAnnotations([...annotations, newAnnotation]);
            setTextInput('');
        }
    };

    const handleJumpToTime = (time) => {
        if (videoRef.current) {
            videoRef.current.currentTime = time;
        }
    };

    const handleDeleteAnnotation = (indexToDelete) => {
        setAnnotations(prevAnnotations =>
            prevAnnotations.filter((_, index) => index !== indexToDelete)
        );
    };

    const handleClearAllAnnotations = () => {
        setAnnotations([]);
    };

    const handleRenderAndDownload = async () => {
        setIsRendering(true);
        if (!ffmpeg.loaded) {
            await ffmpeg.load({
                coreURL: 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/ffmpeg-core.js',
            });
        }

        const inputFilename = 'input.webm';
        const outputFilename = 'output.webm';

        await ffmpeg.writeFile(inputFilename, await fetchFile(videoUrl));

        let filterComplex = '';

        annotations.forEach((anno, index) => {
            const startTime = anno.timestamp.toFixed(2);
            const endTime = (anno.timestamp + 2).toFixed(2);
            const enable = `enable='between(t,${startTime},${endTime})'`;

            let filterString = '';
            let inputLabel = index === 0 ? '0' : `[v${index}]`;
            let outputLabel = `[v${index+1}]`;

            switch (anno.type) {
                case 'text':
                    const textX = anno.x;
                    const textY = anno.y;
                    filterString = `${inputLabel}drawtext=text='${anno.style.text}':x=${textX}:y=${textY}:fontcolor=${anno.style.color}:fontsize=${anno.style.size}:box=1:boxcolor=black@0.5:boxborderw=5:${enable}${outputLabel}`;
                    break;
                case 'click':
                    filterString = `${inputLabel}drawbox=x=${anno.x-25}:y=${anno.y-25}:w=50:h=50:color=yellow@0.6:t=5:${enable}${outputLabel}`;
                    break;
                case 'arrow':
                    filterString = `${inputLabel}drawtext=text='➡️':x=${anno.x}:y=${anno.y}:fontsize=40:fontcolor=${anno.style.color}:${enable}${outputLabel}`;
                    break;
                case 'rectangle':
                    filterString = `${inputLabel}drawbox=x=${anno.x}:y=${anno.y}:w=100:h=50:color=blue@0.6:t=5:${enable}${outputLabel}`;
                    break;
                default:
                    break;
            }
            filterComplex += filterString;
            if (index < annotations.length -1) {
                filterComplex += ';';
            }
        });

        const lastOutputLabel = annotations.length > 0 ? `[v${annotations.length}]` : '[0]';

        const command = [
            '-i', inputFilename,
            '-filter_complex', filterComplex,
            '-map', lastOutputLabel,
            '-c:v', 'libvpx-vp9',
            '-c:a', 'copy',
            outputFilename
        ];

        console.log("Generated FFmpeg Command:", command.join(' '));

        await ffmpeg.exec(command);
        const data = await ffmpeg.readFile(outputFilename);

        const blob = new Blob([data.buffer], { type: 'video/webm' });
        const renderedVideoUrl = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = renderedVideoUrl;
        a.download = `${videoTitle.replace(/\s/g, '-')}-annotated.webm`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(renderedVideoUrl);

        setIsRendering(false);
    };

    const getGuideMessage = () => {
        switch (activeTool) {
            case 'click': return 'Click on the video to add a highlight.';
            case 'text': return `Type your text below, then click on the video to place it.`;
            case 'arrow': return 'Click on the video to place an arrow.';
            case 'rectangle': return 'Click on the video to place a rectangle.';
            default: return '';
        }
    };

    return (
        <div className="editor-container">
            <h3>Editing your Demo...</h3>
            <div className="title-input-container">
                <label htmlFor="video-title">Video Title:</label>
                <input
                    id="video-title"
                    type="text"
                    className="title-input"
                    value={videoTitle}
                    onChange={(e) => setVideoTitle(e.target.value)}
                />
            </div>
            <div className="editor-layout">
                <div
                    className="video-canvas-container"
                    style={{ width: videoDimensions.width, height: videoDimensions.height }}
                >
                    <p className="guide-message">{getGuideMessage()}</p>
                    <video
                        ref={videoRef}
                        src={videoUrl}
                        controls
                        className="editor-video"
                        onClick={handleVideoClick}
                    />
                    <canvas
                        ref={canvasRef}
                        width={videoDimensions.width}
                        height={videoDimensions.height}
                        className="annotation-canvas"
                    />
                </div>

                <div className="editor-controls">
                    <div className="tool-section">
                        <h4>Annotation Tools</h4>
                        <div className="tool-buttons">
                            <button
                                className={`tool-button ${activeTool === 'click' ? 'active' : ''}`}
                                onClick={() => setActiveTool('click')}
                            >
                                Click Highlight
                            </button>
                            <button
                                className={`tool-button ${activeTool === 'text' ? 'active' : ''}`}
                                onClick={() => setActiveTool('text')}
                            >
                                Text
                            </button>
                            <button
                                className={`tool-button ${activeTool === 'arrow' ? 'active' : ''}`}
                                onClick={() => setActiveTool('arrow')}
                            >
                                Arrow
                            </button>
                            <button
                                className={`tool-button ${activeTool === 'rectangle' ? 'active' : ''}`}
                                onClick={() => setActiveTool('rectangle')}
                            >
                                Rectangle
                            </button>
                        </div>

                        {(activeTool === 'text' || activeTool === 'arrow') && (
                            <div className="styling-controls">
                                <label>
                                    Color:
                                    <input
                                        type="color"
                                        value={textColor}
                                        onChange={(e) => setTextColor(e.target.value)}
                                    />
                                </label>
                            </div>
                        )}

                        {activeTool === 'text' && (
                            <div className="text-options">
                                <div className="text-tool-container">
                                    <input
                                        type="text"
                                        className="text-input"
                                        value={textInput}
                                        onChange={(e) => setTextInput(e.target.value)}
                                        placeholder="Type your annotation text..."
                                    />
                                </div>
                                <div className="text-styling-options">
                                    <label>
                                        Size:
                                        <select value={fontSize} onChange={(e) => setFontSize(parseInt(e.target.value))}>
                                            <option value="16">16</option>
                                            <option value="24">24</option>
                                            <option value="32">32</option>
                                        </select>
                                    </label>
                                    <label>
                                        Placement:
                                        <select value={textPlacement} onChange={(e) => setTextPlacement(e.target.value)}>
                                            <option value="click">Click</option>
                                            <option value="bottom">Bottom</option>
                                        </select>
                                    </label>
                                </div>
                            </div>
                        )}

                        {activeTool === 'arrow' && (
                            <div className="arrow-style-controls">
                                <span>Arrow Style:</span>
                                <div className="arrow-style-buttons">
                                    <button
                                        className={`arrow-button ${arrowStyle === 'normal' ? 'active' : ''}`}
                                        onClick={() => setArrowStyle('normal')}
                                    >
                                        Normal
                                    </button>
                                    <button
                                        className={`arrow-button ${arrowStyle === 'thin' ? 'active' : ''}`}
                                        onClick={() => setArrowStyle('thin')}
                                    >
                                        Thin
                                    </button>
                                </div>
                            </div>
                        )}
                        <div className="clear-all-section">
                            <button className="clear-all-button" onClick={handleClearAllAnnotations}>
                                Clear All Annotations
                            </button>
                        </div>
                    </div>

                    <AnnotationList
                        annotations={annotations}
                        onJumpToTime={handleJumpToTime}
                        onDeleteAnnotation={handleDeleteAnnotation}
                    />
                </div>
            </div>

            <Timeline
                videoDuration={videoRef.current?.duration}
                annotations={annotations}
                isRendering={isRendering}
                onRenderAndDownload={handleRenderAndDownload}
                onStartNewRecording={() => window.location.reload()}
                onJumpToTime={handleJumpToTime}
            />
        </div>
    );
};

export default EditorComponent;
