"use client";

import React, { useRef, useEffect, useState } from 'react';
import { User, CameraOff } from 'lucide-react';

const VideoCapture = ({ isActive, onFrame }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [streamError, setStreamError] = useState(false);
  const [isCameraReady, setIsCameraReady] = useState(false);

  useEffect(() => {
    let stream = null;

    const startCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          setIsCameraReady(true);
        }
      } catch (err) {
        console.error("Error accessing camera:", err);
        setStreamError(true);
      }
    };

    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  useEffect(() => {
    let intervalId;

    if (isActive && isCameraReady) {
      intervalId = setInterval(() => {
        if (videoRef.current && canvasRef.current) {
          const video = videoRef.current;
          const canvas = canvasRef.current;
          
          if (video.videoWidth === 0 || video.videoHeight === 0) return;

          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d');
          
          // Draw video frame to canvas
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          
          // Get Data URL (JPEG format, 0.5 quality)
          const dataUrl = canvas.toDataURL('image/jpeg', 0.5);
          
          if (onFrame) {
            onFrame(dataUrl);
          }
        }
      }, 1000);
    }

    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [isActive, isCameraReady, onFrame]);

  return (
    <div className="w-full mx-auto bg-white rounded-3xl shadow-2xl shadow-slate-200/50 border border-gray-100 p-6 flex flex-col">
      {/* Top Header Row for Indicators */}
      <div className="flex justify-between items-center h-8 mb-4 px-2">
        <div className="flex items-center space-x-2">
          {isActive && isCameraReady && !streamError && (
            <div className="flex items-center bg-slate-50 px-3 py-1.5 rounded-full border border-gray-100 shadow-sm">
              <div className="relative flex h-2.5 w-2.5 items-center justify-center mr-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
              </div>
              <span className="text-xs font-semibold text-slate-600 tracking-wider uppercase">Recording</span>
            </div>
          )}
        </div>
        <div className="flex items-center">
             <span className="text-xs font-medium text-slate-400 uppercase tracking-widest">Studio Feed</span>
        </div>
      </div>
      
      {/* Video Container */}
      <div className="relative w-full aspect-video rounded-2xl bg-slate-50 overflow-hidden border border-gray-100 flex items-center justify-center shadow-inner">
        {/* Fallback states */}
        {streamError ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500 z-10">
            <CameraOff className="w-10 h-10 mb-3 text-slate-300" />
            <p className="text-sm font-medium text-slate-600">Camera access denied</p>
            <p className="text-xs text-slate-500 mt-1">Please check your permissions</p>
          </div>
        ) : !isCameraReady ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 z-10 bg-slate-50">
            <User className="w-10 h-10 mb-3 text-slate-300 animate-pulse" />
            <p className="text-sm font-medium text-slate-500">Initializing camera...</p>
          </div>
        ) : null}
        
        {/* Video element */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`w-full h-full object-cover transform scale-x-[-1] transition-opacity duration-500 ${
            isCameraReady && !streamError ? 'opacity-100' : 'opacity-0'
          }`}
        />
        
        {/* Hidden canvas for frame capture */}
        <canvas ref={canvasRef} className="hidden" />
      </div>
    </div>
  );
};

export default VideoCapture;
