"use client";
import { useState, useRef } from 'react';
import VideoCapture from '@/components/interview/VideoCapture';
import AudioStreamer from '@/components/interview/audioStreamer';

export default function InterviewPage() {
  const [isActive, setIsActive] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const socketRef = useRef(null);

  // --- START INTERVIEW LOGIC ---
  const startInterview = () => {
    socketRef.current = new WebSocket("ws://localhost:8000/ws/visual-analysis");

    socketRef.current.onopen = () => console.log("WebSocket Opened: Analysis Started");
    
    socketRef.current.onmessage = (event) => {
      const data = JSON.parse(event.data);
      setAnalysis(data);
    };

    socketRef.current.onclose = () => {
      console.log("WebSocket Closed: Python is now generating report...");
    };

    setIsActive(true);
  };

  // --- END INTERVIEW LOGIC ---
  const endInterview = () => {
    if (socketRef.current) {
      socketRef.current.close(); // This triggers the report generation in Python
      socketRef.current = null;
    }
    setIsActive(false);
    setAnalysis(null);
  };

  const handleToggleInterview = () => {
    if (isActive) {
      endInterview();
    } else {
      startInterview();
    }
  };

  const handleFrame = (frameData) => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN && isActive) {
      const base64Data = frameData.split(',')[1];
      socketRef.current.send(base64Data);
    }
  };

  return (
    <main className="flex flex-col items-center p-12 bg-slate-50 min-h-screen text-slate-800 font-sans">
      <h1 className="text-3xl mb-10 font-medium tracking-tight">AI Interview Stage</h1>
      
      <div className="w-full max-w-4xl relative">
        <VideoCapture isActive={isActive} onFrame={handleFrame} />
        
        {/* {isActive && analysis && (
          <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm p-4 rounded-2xl shadow-lg border border-gray-100 text-sm space-y-2">
             <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${analysis.looking_at_camera ? 'bg-green-500' : 'bg-red-500'}`} />
              <span>{analysis.looking_at_camera ? "Good Eye Contact" : "Look at the Camera"}</span>
            </div>
          </div>
        )} */}
      </div>
      
      <div className="mt-6 flex justify-center w-full max-w-4xl h-10">
        <AudioStreamer isActive={isActive} />
      </div>

      <button 
        onClick={handleToggleInterview}
        className={`mt-4 px-8 py-3 rounded-full font-medium transition-all shadow-xl z-10 ${
          isActive 
            ? 'bg-white border border-gray-100 text-slate-700 hover:bg-gray-50' 
            : 'bg-blue-600 text-white hover:bg-blue-700 shadow-blue-600/20'
        }`}
      >
        {isActive ? "End Interview" : "Start Interview"}
      </button>
    </main>
  );
}


