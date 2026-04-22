"use client";

import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff } from 'lucide-react';

const AudioStreamer = ({ isActive }) => {
  const processorRef = useRef(null);
  const socketRef = useRef(null);
  const streamRef = useRef(null);

  // Audio Visualizer Refs
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const animationFrameRef = useRef(null);
  const barsRef = useRef([]);

  // State for UI indicator
  const [isRecording, setIsRecording] = useState(false);

  useEffect(() => {
    const startAudioStreaming = async () => {
      try {
        // 1. Open WebSocket connection
        socketRef.current = new WebSocket("ws://localhost:8001/ws/audio-bridge");
        socketRef.current.binaryType = 'arraybuffer';

        socketRef.current.onopen = () => {
          console.log("Audio WebSocket Opened: Ready to stream");
        };

        socketRef.current.onerror = (error) => {
          console.error("Audio WebSocket Error:", error);
        };

        // 2. Request microphone access
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;

        // --- VISUALIZER SETUP ---
        // Initialize Web Audio API
        const audioContext = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
        audioContextRef.current = audioContext;

        const analyser = audioContext.createAnalyser();
        analyserRef.current = analyser;
        analyser.fftSize = 256;

        const source = audioContext.createMediaStreamSource(stream);
        source.connect(analyser);

        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);

        const updateVisualizer = () => {
          if (!analyserRef.current) return;

          analyserRef.current.getByteFrequencyData(dataArray);

          const barCount = 5;
          const chunkSize = Math.floor(bufferLength / barCount);

          for (let i = 0; i < barCount; i++) {
            if (!barsRef.current[i]) continue;

            let sum = 0;
            // Average chunk of frequencies for smoother visual
            for (let j = 0; j < chunkSize; j++) {
              sum += dataArray[i * chunkSize + j];
            }
            const average = sum / chunkSize;

            // Map the average amplitude (0 to 255) to a height in pixels (min 4px, max 24px)
            const minHeight = 4;
            const maxHeight = 24;
            const height = minHeight + (average / 255) * (maxHeight - minHeight);

            // Directly mutate style to avoid React render lag
            barsRef.current[i].style.height = `${height}px`;
          }

          animationFrameRef.current = requestAnimationFrame(updateVisualizer);
        };

        // Start animation loop
        updateVisualizer();
        // ------------------------

        // --- STREAMING (ScriptProcessor) ---
        const processor = audioContext.createScriptProcessor(4096, 1, 1);
        processorRef.current = processor;

        processor.onaudioprocess = (e) => {
          if (socketRef.current?.readyState === WebSocket.OPEN) {
            const float32 = e.inputBuffer.getChannelData(0);
            // Convert Float32 to Int16 (linear16)
            const int16 = new Int16Array(float32.length);
            for (let i = 0; i < float32.length; i++) {
              int16[i] = Math.max(-32768, Math.min(32767, float32[i] * 32768));
            }
            socketRef.current.send(int16.buffer);
          }
        };

        source.connect(processor);
        processor.connect(audioContext.destination);

        setIsRecording(true);

      } catch (err) {
        console.error("Error initializing audio stream:", err);
      }
    };

    const stopAudioStreaming = () => {
      // 1. Stop Animation
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }

      // 2. Safely close AudioContext
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(console.error);
      }

      // 3. Stop ScriptProcessor
      if (processorRef.current) {
        processorRef.current.disconnect();
      }

      // 4. Release hardware microphone tracks
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }

      // 5. Close WebSocket
      if (socketRef.current) {
        socketRef.current.close();
      }

      processorRef.current = null;
      streamRef.current = null;
      socketRef.current = null;
      audioContextRef.current = null;
      analyserRef.current = null;

      setIsRecording(false);
    };

    if (isActive) {
      startAudioStreaming();
    } else {
      stopAudioStreaming();
    }

    return () => {
      stopAudioStreaming();
    };
  }, [isActive]);

  return (
    <div className="flex items-center space-x-3 py-2 px-4 bg-white rounded-full shadow-sm border border-gray-100 max-w-fit">
      {isRecording ? (
        <>
          <div className="relative flex items-center justify-center w-8 h-8 bg-blue-50 rounded-full text-blue-600">
            <Mic className="w-4 h-4 z-10" />
            <span className="absolute inset-0 rounded-full border border-blue-300 animate-ping opacity-60"></span>
          </div>

          {/* Dynamic Audio Bars */}
          <div className="flex items-center space-x-1 h-6">
            {[...Array(5)].map((_, i) => (
              <div
                key={i}
                ref={el => barsRef.current[i] = el}
                className="w-1 rounded-full bg-blue-600"
                style={{ height: '4px', transition: 'height 75ms ease-out' }}
              />
            ))}
          </div>

          <span className="text-xs font-semibold text-slate-500 tracking-wide uppercase pr-1 ml-1">Listening</span>
        </>
      ) : (
        <>
          <div className="flex items-center justify-center w-8 h-8 bg-slate-50 rounded-full text-slate-400">
            <MicOff className="w-4 h-4" />
          </div>

          {/* Static Inactive Bars */}
          <div className="flex items-center space-x-1 h-6 mix-blend-multiply">
            {[...Array(5)].map((_, i) => (
              <div
                key={i}
                className="w-1 rounded-full bg-gray-200"
                style={{ height: '4px' }}
              />
            ))}
          </div>

          <span className="text-xs font-semibold text-slate-400 tracking-wide uppercase pr-1 ml-1">Mic Off</span>
        </>
      )}
    </div>
  );
};

export default AudioStreamer;
