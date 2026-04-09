import { useState, useRef, useEffect, useCallback } from 'react';

const FALLBACK_TRANSCRIPTS = [
  "The speech intelligence module successfully converted this acoustic signal into text pattern using continuous feature abstraction.",
  "Analyzing vocal frequency patterns reveals distinct phonetic signatures optimal for neural network synthesis and decoding.",
  "System diagnostics indicate normal parameters for the acoustic input; continuing the simulated translation protocol.",
  "Natural language processing pathways activated. Transforming raw audio data into structured semantic outputs.",
];

export function useAudioAnalyzer() {
  const [status, setStatus] = useState('idle'); // idle, recording, processing, complete, error
  const [audioUrl, setAudioUrl] = useState(null);
  const [audioData, setAudioData] = useState(new Array(50).fill(0));
  const [errorMsg, setErrorMsg] = useState('');
  const [transcript, setTranscript] = useState('');
  
  // AI Model state
  const [modelReady, setModelReady] = useState(false);
  const [modelProgress, setModelProgress] = useState(null);

  const mediaRecorderRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const sourceRef = useRef(null);
  const animationFrameRef = useRef(null);
  const chunksRef = useRef([]);
  const workerRef = useRef(null);

  useEffect(() => {
    // Initialize AI Whisper Worker
    if (!workerRef.current) {
      workerRef.current = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
      
      workerRef.current.onmessage = (e) => {
        const { type, data } = e.data;
        if (type === 'progress') {
          if (data && data.status === 'progress') {
             setModelProgress(Math.round(data.progress || 0));
          } else if (data && data.status === 'ready') {
             setModelReady(true);
             setModelProgress(null);
          }
        } else if (type === 'loaded') {
          setModelReady(true);
          setModelProgress(null);
        } else if (type === 'result') {
          setTranscript(data);
          setStatus('complete');
        } else if (type === 'error') {
          console.error("Worker Error:", data);
        }
      };

      workerRef.current.postMessage({ type: 'load' });
    }
  }, []);

  const cleanup = useCallback(() => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    if (sourceRef.current) {
      sourceRef.current.disconnect();
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(() => {});
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  }, []);

  const initAnalyzer = useCallback((stream) => {
    audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
    analyserRef.current = audioContextRef.current.createAnalyser();
    analyserRef.current.fftSize = 256;
    sourceRef.current = audioContextRef.current.createMediaStreamSource(stream);
    sourceRef.current.connect(analyserRef.current);
    
    const bufferLength = analyserRef.current.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    
    const draw = () => {
      animationFrameRef.current = requestAnimationFrame(draw);
      analyserRef.current.getByteTimeDomainData(dataArray);
      
      const step = Math.floor(bufferLength / 50);
      const simplified = [];
      for (let i = 0; i < 50; i++) {
        const val = dataArray[i * step] || 128;
        simplified.push(Math.abs((val - 128) / 128));
      }
      setAudioData(simplified);
    };
    
    draw();
  }, []);

  const startRecording = async () => {
    try {
      cleanup();
      setStatus('recording');
      setErrorMsg('');
      setAudioUrl(null);
      setTranscript('');
      chunksRef.current = [];
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      initAnalyzer(stream);
      
      mediaRecorderRef.current = new MediaRecorder(stream);
      mediaRecorderRef.current.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      
      mediaRecorderRef.current.onstop = async () => {
        stream.getTracks().forEach(track => track.stop());
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        
        setStatus('processing');
        
        const staticData = Array.from({length: 50}, () => Math.random() * 0.8 + 0.1);
        setAudioData(staticData);

        // Convert blob to 16kHz Float32Array for Whisper AI
        const arrayBuffer = await blob.arrayBuffer();
        const ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
        const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
        const float32Array = audioBuffer.getChannelData(0);
        
        if (workerRef.current && modelReady) {
          workerRef.current.postMessage({ type: 'transcribe', audio: float32Array });
        } else {
          // Fallback if model not ready
          setTimeout(() => {
            setTranscript("[ERROR] Whisper AI Model not loaded yet. Try again.");
            setStatus('complete');
          }, 1500);
        }
      };
      
      mediaRecorderRef.current.start();
    } catch (err) {
      console.error(err);
      setStatus('error');
      setErrorMsg('Microphone access denied or error occurred.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    }
  };

  const handleFileUpload = (file) => {
    cleanup();
    setStatus('processing');
    setErrorMsg('');
    const url = URL.createObjectURL(file);
    setAudioUrl(url);
    
    // Convert file to Float32Array too!
    const processFile = async () => {
       try {
         const staticData = Array.from({length: 50}, () => Math.random() * 0.8 + 0.1);
         setAudioData(staticData);
         
         const arrayBuffer = await file.arrayBuffer();
         const ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
         const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
         const float32Array = audioBuffer.getChannelData(0);
         
         if (workerRef.current && modelReady) {
            workerRef.current.postMessage({ type: 'transcribe', audio: float32Array });
         } else {
            setTranscript("Model not ready...");
            setStatus('complete');
         }
       } catch (err) {
          setTranscript("Failed to process file. " + err.message);
          setStatus('complete');
       }
    };
    
    processFile();
  };

  const reset = () => {
    cleanup();
    setStatus('idle');
    setAudioUrl(null);
    setAudioData(new Array(50).fill(0));
    setErrorMsg('');
    setTranscript('');
  };

  return {
    status,
    audioUrl,
    audioData,
    errorMsg,
    transcript,
    modelReady,
    modelProgress,
    startRecording,
    stopRecording,
    handleFileUpload,
    reset
  };
}
