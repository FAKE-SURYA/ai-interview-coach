import React, { useState, useRef, useCallback, useEffect } from 'react';
import { GoogleGenAI, Modality } from '@google/genai';
import type { LiveSession, LiveServerMessage, Blob } from '@google/genai';
import { analyzeAnswer } from '../services/geminiService';
import { encode } from '../utils/audio';
import { Feedback, InterviewState } from '../types';
import LoadingSpinner from './LoadingSpinner';
import FeedbackCard from './FeedbackCard';
import MicIcon from './icons/MicIcon';
import StopIcon from './icons/StopIcon';

interface InterviewScreenProps {
  questions: string[];
  jobRole: string;
  onRestart: () => void;
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

const InterviewScreen: React.FC<InterviewScreenProps> = ({ questions, jobRole, onRestart }) => {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [state, setState] = useState<InterviewState>(InterviewState.IDLE);
  const [transcript, setTranscript] = useState('');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [error, setError] = useState<string | null>(null);

  const sessionPromiseRef = useRef<Promise<LiveSession> | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const cleanupAudio = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (scriptProcessorRef.current) {
      scriptProcessorRef.current.disconnect();
      scriptProcessorRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
  }, []);
  
  const handleStartListening = useCallback(async () => {
    setState(InterviewState.LISTENING);
    setTranscript('');
    setFeedback(null);
    setError(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Fix: Cast window to `any` to allow access to vendor-prefixed `webkitAudioContext` for broader browser compatibility.
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const source = audioContextRef.current.createMediaStreamSource(stream);
      scriptProcessorRef.current = audioContextRef.current.createScriptProcessor(4096, 1, 1);
      
      sessionPromiseRef.current = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          inputAudioTranscription: {},
          responseModalities: [Modality.AUDIO],
        },
        callbacks: {
          onopen: () => console.log('Live session opened.'),
          onmessage: (message: LiveServerMessage) => {
            if (message.serverContent?.inputTranscription) {
              const text = message.serverContent.inputTranscription.text;
              setTranscript(prev => prev + text);
            }
          },
          onerror: (e: ErrorEvent) => {
            console.error('Live session error:', e);
            setError('An error occurred during the session.');
            setState(InterviewState.IDLE);
          },
          onclose: (e: CloseEvent) => {
            console.log('Live session closed.');
            cleanupAudio();
          },
        },
      });

      scriptProcessorRef.current.onaudioprocess = (event: AudioProcessingEvent) => {
        const inputData = event.inputBuffer.getChannelData(0);
        const l = inputData.length;
        const int16 = new Int16Array(l);
        for (let i = 0; i < l; i++) {
          int16[i] = inputData[i] * 32768;
        }
        const pcmBlob: Blob = {
          data: encode(new Uint8Array(int16.buffer)),
          mimeType: 'audio/pcm;rate=16000',
        };
        
        if (sessionPromiseRef.current) {
            sessionPromiseRef.current.then((session) => {
                session.sendRealtimeInput({ media: pcmBlob });
            });
        }
      };

      source.connect(scriptProcessorRef.current);
      scriptProcessorRef.current.connect(audioContextRef.current.destination);

    } catch (err) {
      console.error('Failed to start microphone:', err);
      setError('Could not access microphone. Please grant permission and try again.');
      setState(InterviewState.IDLE);
    }
  }, [cleanupAudio]);
  
  const handleStopListening = useCallback(async () => {
    setState(InterviewState.PROCESSING);
    if (sessionPromiseRef.current) {
      const session = await sessionPromiseRef.current;
      session.close();
      sessionPromiseRef.current = null;
    }
    cleanupAudio();

    // Small delay to ensure final transcript chunk is processed
    setTimeout(async () => {
        try {
            const finalTranscript = transcript.trim();
            if (finalTranscript) {
                const newFeedback = await analyzeAnswer(questions[currentQuestionIndex], finalTranscript, jobRole);
                setFeedback(newFeedback);
            } else {
                setFeedback({
                    clarity: "No answer was recorded.",
                    accuracy: "N/A",
                    completeness: "N/A",
                    overall: "Please try answering the question again."
                });
            }
        } catch (err) {
            setError('Failed to get feedback from AI. Please try again.');
            console.error(err);
        } finally {
            setState(InterviewState.FEEDBACK_READY);
        }
    }, 500);
  }, [cleanupAudio, currentQuestionIndex, questions, jobRole, transcript]);

  const handleNextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setState(InterviewState.IDLE);
      setTranscript('');
      setFeedback(null);
      setError(null);
    } else {
      setState(InterviewState.FINISHED);
    }
  };
  
  useEffect(() => {
    return () => {
        if (sessionPromiseRef.current) {
            sessionPromiseRef.current.then(s => s.close());
        }
        cleanupAudio();
    };
  }, [cleanupAudio]);

  const currentQuestion = questions[currentQuestionIndex];

  if (state === InterviewState.FINISHED) {
    return (
        <div className="text-center flex flex-col items-center justify-center h-full">
            <h2 className="text-3xl font-bold text-cyan-400 mb-4">Interview Complete!</h2>
            <p className="text-gray-300 mb-6">You've answered all the questions. Well done!</p>
            <button onClick={onRestart} className="px-8 py-3 bg-cyan-600 text-white font-semibold rounded-md hover:bg-cyan-700 transition-colors">
                Start New Interview
            </button>
        </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="mb-4">
        <p className="text-cyan-400 font-semibold">Question {currentQuestionIndex + 1} of {questions.length}</p>
        <h2 className="text-2xl md:text-3xl font-bold mt-1">{currentQuestion}</h2>
      </div>

      <div className="bg-gray-700/50 rounded-lg p-4 my-4 flex-grow min-h-[150px]">
        <h3 className="font-semibold text-gray-400 mb-2">Your Answer:</h3>
        <p className="text-gray-200">{transcript || '...'}</p>
      </div>
      
      {error && <p className="text-red-400 my-2 text-center">{error}</p>}

      <div className="mt-auto pt-4 flex flex-col items-center">
        {state === InterviewState.IDLE && (
          <button onClick={handleStartListening} className="flex items-center gap-2 px-6 py-3 bg-green-600 rounded-full text-white font-bold hover:bg-green-700 transition-transform transform hover:scale-105">
            <MicIcon />
            Start Answering
          </button>
        )}
        {state === InterviewState.LISTENING && (
          <button onClick={handleStopListening} className="flex items-center gap-2 px-6 py-3 bg-red-600 rounded-full text-white font-bold animate-pulse">
            <StopIcon />
            Stop Answering
          </button>
        )}

        {state === InterviewState.PROCESSING && (
          <div className="text-center">
            <LoadingSpinner />
            <p className="mt-2 text-gray-300">Analyzing your answer...</p>
          </div>
        )}

        {state === InterviewState.FEEDBACK_READY && feedback && (
            <>
              <FeedbackCard feedback={feedback} />
              <button onClick={handleNextQuestion} className="mt-6 px-8 py-3 bg-cyan-600 text-white font-semibold rounded-md hover:bg-cyan-700 transition-colors">
                {currentQuestionIndex < questions.length - 1 ? 'Next Question' : 'Finish Interview'}
              </button>
            </>
        )}
      </div>
    </div>
  );
};

export default InterviewScreen;
