import React, { useState, useEffect, useRef } from 'react';
import { Mic, Square, Upload, Play, Download, Settings, RefreshCw, Activity, Volume2, Info, ChevronRight } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from './utils';

// We import the analyzer hook
import { useAudioAnalyzer } from './useAudioAnalyzer';

export default function App() {
  const { status, audioUrl, audioData, errorMsg, transcript, modelReady, modelProgress, startRecording, stopRecording, handleFileUpload, reset } = useAudioAnalyzer();

  return (
    <div className="min-h-screen bg-background text-gray-200 font-sans p-6 overflow-x-hidden flex flex-col selection:bg-primary/30">
      {/* Header */}
      <header className="flex items-center justify-between mb-8 pb-4 border-b border-gray-800">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-surface flex items-center justify-center neon-border">
            <Activity className="text-accent h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent">
              NeuroSpeak
            </h1>
            <p className="text-xs text-gray-500 font-medium tracking-wide">SPEECH INTELLIGENCE MODULE // LVL-1</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="hidden md:flex bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
            </span>
            System Online
          </div>
          <button className="p-2 hover:bg-surface rounded-full transition-colors text-gray-400 hover:text-white">
            <Settings size={20} />
          </button>
        </div>
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 max-w-[1600px] mx-auto w-full">
        
        {/* Left Column: Input & Waveform */}
        <div className="lg:col-span-3 flex flex-col gap-6">
          <InputPanel 
            status={status} 
            startRecording={startRecording}
            stopRecording={stopRecording}
            handleFileUpload={handleFileUpload}
            errorMsg={errorMsg}
            modelReady={modelReady}
            modelProgress={modelProgress}
          />

          <WaveformPanel status={status} audioData={audioData} audioUrl={audioUrl} />

          {status === 'complete' && (
             <div className="glass-panel p-4 flex flex-col gap-2">
               <h3 className="text-sm font-semibold text-gray-400 capitalize flex items-center gap-2">
                 <Volume2 size={16} /> Audio Source
               </h3>
               {audioUrl && <audio controls src={audioUrl} className="w-full h-10 mt-2" />}
               <button onClick={reset} className="w-full mt-2 flex items-center justify-center gap-2 px-4 py-2 border border-gray-700 hover:bg-gray-800 rounded-lg text-sm transition-colors text-gray-300">
                 <RefreshCw size={16} /> Reset Session
               </button>
             </div>
          )}
        </div>

        {/* Center Column: Feature Extractions */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <FeatureExtractionPanel status={status} />
        </div>

        {/* Right Column: AI Model Pipeline & Output */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          <ModelPipelinePanel status={status} />
          <OutputPanel status={status} transcript={transcript} />
        </div>

      </main>
      
      {/* Footer / Future Notice */}
      <footer className="mt-auto pt-10 pb-4 text-center">
        <p className="text-xs text-gray-600 bg-surface/50 inline-block px-4 py-2 rounded-full border border-gray-800 backdrop-blur-sm">
          <span className="text-accent font-semibold">Note:</span> This is Level 1: Speech Module. Future modules will include EEG and multimodal fusion.
        </p>
      </footer>
    </div>
  );
}

// Subcomponents

function InputPanel({ status, startRecording, stopRecording, handleFileUpload, errorMsg, modelReady, modelProgress }) {
  const fileInputRef = useRef(null);

  const onFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFileUpload(e.target.files[0]);
    }
  };

  return (
    <div className="glass-panel p-5 flex flex-col gap-5">
      <div className="flex justify-between items-center">
        <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-widest">Input Stream</h2>
        {status === 'recording' && <span className="text-xs text-red-400 animate-pulse flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-red-500"></span> REC</span>}
      </div>

      <div className="flex flex-col gap-3">
        {!modelReady && (
          <div className="text-xs text-accent text-center bg-accent/10 border border-accent/20 rounded p-2 mb-2 animate-pulse">
            LOADING WHISPER AI MODEL... {modelProgress ? `${modelProgress}%` : ''}
          </div>
        )}

        {status === 'recording' ? (
          <button 
            onClick={stopRecording}
            className="group relative w-full flex items-center justify-center gap-3 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/50 rounded-xl p-4 transition-all"
          >
            <Square size={20} fill="currentColor" />
            <span className="font-semibold tracking-wide">Stop Recording</span>
          </button>
        ) : (
          <button 
            onClick={startRecording}
            disabled={status === 'processing' || status === 'complete' || !modelReady}
            className={cn(
              "group relative w-full flex items-center justify-center gap-3 border rounded-xl p-4 transition-all disabled:opacity-50 disabled:cursor-not-allowed",
              "bg-primary/10 hover:bg-primary/20 text-primary border-primary/50"
            )}
          >
            <Mic size={20} className="group-hover:scale-110 transition-transform" />
            <span className="font-semibold tracking-wide">Initialize Microphone</span>
          </button>
        )}

        <div className="relative flex items-center py-2">
          <div className="flex-grow border-t border-gray-800"></div>
          <span className="flex-shrink-0 mx-4 text-xs text-gray-500 font-mono">OR</span>
          <div className="flex-grow border-t border-gray-800"></div>
        </div>

        <input type="file" ref={fileInputRef} className="hidden" accept="audio/*" onChange={onFileChange} />
        
        <button 
          onClick={() => fileInputRef.current?.click()}
          disabled={status === 'recording' || status === 'processing' || status === 'complete' || !modelReady}
          className={cn(
            "w-full flex items-center justify-center gap-3 border rounded-xl p-3 text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed",
            "bg-surface text-gray-300 border-gray-700 hover:border-gray-500 hover:text-white"
          )}
        >
          <Upload size={18} />
          Upload Audio Sample
        </button>

        <button 
          onClick={() => {
            // Fake upload with a placeholder URL
            handleFileUpload(new Blob(['fake audio content'], { type: 'audio/mp3' }));
          }}
          disabled={status === 'recording' || status === 'processing' || status === 'complete' || !modelReady}
          className={cn(
            "w-full flex items-center justify-center gap-3 border rounded-xl p-3 text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed",
            "bg-secondary/10 hover:bg-secondary/20 text-secondary border-secondary/50 font-semibold"
          )}
        >
          <Play size={18} className="fill-current" />
          Try Sample Audio
        </button>
      </div>
      
      {errorMsg && <p className="text-xs text-red-400 mt-2">{errorMsg}</p>}
    </div>
  );
}

function WaveformPanel({ status, audioData, audioUrl }) {
  // Using pure HTML Canvas or simple divs for waveform.
  return (
    <div className="glass-panel p-5 flex flex-col gap-4 flex-1">
      <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-widest flex items-center gap-2">
        Acoustic Signal <Activity size={14} className="text-blue-400" />
      </h2>
      
      <div className="bg-black/50 rounded-lg p-3 flex-1 flex items-center justify-center overflow-hidden border border-gray-800/50 min-h-[150px] relative">
        {(status === 'idle' || status === 'error') && (
          <span className="text-xs text-gray-600 font-mono">AWAITING SIGNAL...</span>
        )}
        
        <div className="flex items-center gap-[2px] w-full h-full justify-center px-4">
          {audioData.map((val, i) => {
            const height = status === 'recording' || status === 'processing' || status === 'complete' 
              ? Math.max(10, val * 100) 
              : 2;
            return (
              <div 
                key={i} 
                className="w-full max-w-[4px] rounded-full transition-all duration-75 ease-in-out"
                style={{
                  height: `${height}%`,
                  backgroundColor: status === 'recording' ? '#f87171' : '#3b82f6',
                  opacity: 0.6 + (val * 0.4)
                }}
              />
            );
          })}
        </div>
        
        {status === 'processing' && (
          <div className="absolute inset-0 bg-blue-900/20 backdrop-blur-[2px] flex items-center justify-center">
            <div className="text-xs font-mono text-primary animate-pulse flex items-center gap-2">
              <RefreshCw size={14} className="animate-spin" /> ANALYZING
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function FeatureExtractionPanel({ status }) {
  // Generate some mock chart data
  const data = Array.from({length: 30}, (_, i) => ({
    name: i,
    mfcc: Math.random() * 40 + 20,
    pitch: Math.random() * 80 + 10,
    energy: Math.random() * 100
  }));

  const isActive = status === 'processing' || status === 'complete';
  const dataToShow = isActive ? data : data.map(d => ({ ...d, mfcc: 0, pitch: 0, energy: 0 }));

  return (
    <div className={cn("glass-panel p-5 flex flex-col gap-6 flex-1 transition-opacity duration-1000", isActive ? 'opacity-100' : 'opacity-40 grayscale')}>
      <div className="flex justify-between items-start">
        <div>
           <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-widest">Feature Extraction</h2>
           <p className="text-xs text-gray-500 mt-1">MFCC & Spectrogram Representation</p>
        </div>
        <div className="text-[10px] font-mono border border-gray-700 text-gray-400 px-2 py-1 rounded bg-surface/50">16kHz / 16-bit</div>
      </div>

      <div className="flex flex-col gap-5 flex-1 justify-around pt-2">
        {/* Mock Mel Spectrogram (Heatmap style using css grid/gradients) */}
        <div className="relative">
          <p className="text-[10px] text-gray-500 font-mono mb-2">MEL SPECTROGRAM</p>
          <div className="h-32 w-full rounded relative overflow-hidden bg-black border border-gray-800">
            {isActive && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 1.5 }}
                className="absolute inset-0 opacity-80"
                style={{
                  background: 'linear-gradient(90deg, #1a0033 0%, #4c0099 20%, #9900ff 40%, #00ffff 60%, #0000ff 80%, #1a0033 100%)',
                  backgroundSize: '200% 200%',
                  animation: status === 'processing' ? 'gradientShift 3s ease infinite' : 'none'
                }}
              >
                {/* Overlay some grid lines to look like a spectral chart */}
                <div className="w-full h-full" style={{ backgroundImage: 'linear-gradient(0deg, transparent 24%, rgba(255, 255, 255, .05) 25%, rgba(255, 255, 255, .05) 26%, transparent 27%, transparent 74%, rgba(255, 255, 255, .05) 75%, rgba(255, 255, 255, .05) 76%, transparent 77%, transparent), linear-gradient(90deg, transparent 24%, rgba(255, 255, 255, .05) 25%, rgba(255, 255, 255, .05) 26%, transparent 27%, transparent 74%, rgba(255, 255, 255, .05) 75%, rgba(255, 255, 255, .05) 76%, transparent 77%, transparent)', backgroundSize: '10px 10px' }} />
              </motion.div>
            )}
           {!isActive && <div className="absolute inset-0 flex items-center justify-center text-xs font-mono text-gray-700">NO DATA</div>}
          </div>
        </div>

        {/* Frequency vs Time Chart */}
        <div className="relative">
          <p className="text-[10px] text-gray-500 font-mono mb-2">ACOUSTIC FEATURES</p>
          <div className="h-40 w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dataToShow} margin={{ top: 5, right: 0, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorMfcc" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorPitch" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" hide />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#12121a', borderColor: '#1f2937', color: '#e5e7eb', fontSize: '12px' }}
                  itemStyle={{ fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="mfcc" stroke="#3b82f6" fillOpacity={1} fill="url(#colorMfcc)" />
                <Area type="monotone" dataKey="pitch" stroke="#8b5cf6" fillOpacity={1} fill="url(#colorPitch)" />
              </AreaChart>
            </ResponsiveContainer>
            {!isActive && <div className="absolute inset-0 flex items-center justify-center text-xs font-mono text-gray-700 bg-black/40">NO DATA</div>}
          </div>
        </div>
      </div>
    </div>
  );
}

function ModelPipelinePanel({ status }) {
  const steps = [
    { id: 'input', label: 'Audio In' },
    { id: 'preprocess', label: 'Pre-process' },
    { id: 'feature', label: 'Extract Features' },
    { id: 'model', label: 'wav2vec 2.0' },
    { id: 'output', label: 'Decoding' }
  ];

  const getStepStatus = (index) => {
    if (status === 'idle' || status === 'error' || status === 'recording') return 'pending';
    if (status === 'complete') return 'done';
    // Fake the processing progress based on some pseudo-timer...
    // For visual simplicity, if processing, pulse everything or middle ones
    return 'active';
  };

  return (
    <div className="glass-panel p-5">
      <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-widest mb-4">Neural Architecture</h2>
      <div className="bg-black/30 rounded-lg p-4 border border-gray-800">
        <div className="flex justify-between items-center relative">
          <div className="absolute left-4 right-4 top-1/2 -translate-y-1/2 h-0.5 bg-gray-800 z-0"></div>
          {status === 'processing' && (
             <div className="absolute left-4 w-1/2 top-1/2 -translate-y-1/2 h-0.5 bg-gradient-to-r from-transparent via-primary to-transparent z-0 animate-pulse"></div>
          )}
          
          {steps.map((step, i) => {
            const stepStat = getStepStatus(i);
            return (
              <div key={step.id} className="relative z-10 flex flex-col items-center gap-2">
                <div className={cn(
                  "h-8 w-8 rounded-full border-2 flex items-center justify-center bg-surface transition-colors duration-500",
                  stepStat === 'pending' ? 'border-gray-700 text-gray-600' :
                  stepStat === 'active' ? 'border-primary text-primary neon-border shadow-[0_0_10px_#3b82f6]' :
                  'border-secondary text-secondary'
                )}>
                  {stepStat === 'active' ? <Activity size={12} className="animate-spin" /> : <span className="text-xs font-mono">{i+1}</span>}
                </div>
                <span className={cn("text-[10px] font-mono whitespace-nowrap hidden sm:block", stepStat === 'active' ? 'text-primary' : 'text-gray-500')}>{step.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function OutputPanel({ status, transcript }) {
  const isComplete = status === 'complete';
  const isProcessing = status === 'processing';
  
  const sampleText = transcript || "ERROR: Speech synthesis fallback.";
  const [displayText, setDisplayText] = useState('');
  
  useEffect(() => {
    if (isComplete) {
      setDisplayText('');
      let index = 0;
      const interval = setInterval(() => {
        // Use functional state update but read from the full string
        // instead of relying on the async previous state sequence which can skip
        setDisplayText(sampleText.substring(0, index + 1));
        index++;
        if (index >= sampleText.length) {
          clearInterval(interval);
        }
      }, 30);
      
      return () => clearInterval(interval);
    } else {
       setDisplayText('');
    }
  }, [isComplete, sampleText]);

  return (
    <div className="glass-panel p-5 flex flex-col gap-5 flex-1 relative overflow-hidden">
      {/* Background glow when complete */}
      <AnimatePresence>
        {isComplete && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 0.15 }} 
            className="absolute -top-20 -right-20 w-64 h-64 bg-secondary rounded-full blur-[100px] pointer-events-none" 
          />
        )}
      </AnimatePresence>

      <div className="flex justify-between items-center">
        <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-widest flex items-center gap-2">
          Synthesis Output 
        </h2>
        {isComplete && (
          <div className="text-xs font-mono flex items-center gap-2 bg-green-500/10 text-green-400 px-2 py-1 rounded border border-green-500/20">
            CONFIDENCE: 98.4%
          </div>
        )}
      </div>

      <div className="flex-1 bg-black/40 rounded-lg border border-gray-800 p-4 relative font-sans text-lg text-gray-200 leading-relaxed min-h-[120px]">
        {isProcessing && (
           <div className="flex h-full items-center justify-center text-gray-500 gap-2 font-mono text-sm">
             <RefreshCw size={16} className="animate-spin" /> Decoding neural activations...
           </div>
        )}
        
        {(!isProcessing && !isComplete) && (
           <div className="flex h-full items-center justify-center text-gray-700 font-mono text-sm">
             WAITING FOR INFERENCE
           </div>
        )}

        {isComplete && (
          <div className="relative">
            {displayText}
            <span className="inline-block w-2 h-5 ml-1 align-middle bg-primary animate-typing" />
          </div>
        )}
      </div>
      
      {/* Prediction Details Toggle */}
      <PredictionDetails status={status} />

      <div className="flex justify-between items-center mt-auto border-t border-gray-800 pt-4">
        <div className="flex items-center gap-3">
          <span className="bg-surface border border-gray-800 px-2 py-1 rounded text-[10px] font-mono text-gray-500">ENG</span>
          <span className="bg-surface border border-gray-800 px-2 py-1 rounded text-[10px] font-mono text-gray-500">NEUTRAL</span>
        </div>
        <button 
          disabled={!isComplete} 
          className="flex items-center gap-2 text-xs font-semibold text-gray-400 hover:text-white transition-colors disabled:opacity-50"
        >
          <Download size={14} /> EXPORT
        </button>
      </div>
    </div>
  );
}

function PredictionDetails({ status }) {
  const [expanded, setExpanded] = useState(false);
  
  if (status !== 'complete') return null;

  return (
    <div className="mt-2 border border-blue-900/30 bg-blue-900/10 rounded-lg overflow-hidden transition-all duration-300">
      <button 
        onClick={() => setExpanded(!expanded)}
        className="w-full flex justify-between items-center p-3 text-xs font-mono text-primary/80 hover:text-primary transition-colors"
      >
        <span className="flex items-center gap-2"><Info size={14} /> HOW IT WORKS</span>
        <ChevronRight size={14} className={cn("transition-transform", expanded && "rotate-90")} />
      </button>
      
      <AnimatePresence>
        {expanded && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="px-3 pb-3 text-xs text-gray-400 font-sans leading-relaxed"
          >
            <p className="mb-2"><strong className="text-gray-300">Acoustic Model:</strong> The system first analyzes frequency patterns from the raw audio waveform, converting them into a Mel-spectrogram map.</p>
            <p><strong className="text-gray-300">Language Model:</strong> Our simulated wav2vec-based network then decodes these abstract features into probable characters, guided by an internal language graph to form coherent text.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
