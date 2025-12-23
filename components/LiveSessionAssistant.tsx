
import React, { useEffect, useRef, useState } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality, Type, FunctionDeclaration, LiveSession } from '@google/genai';
import { Mic, MicOff, Volume2, Activity, Zap, X, BrainCircuit, Waves, RefreshCw, AlertTriangle } from 'lucide-react';
import { Session, TrialResponse } from '../types';
import { arrayBufferToBase64, base64ToUint8Array, decodeAudioData, float32ToInt16 } from '../services/liveAudioUtils';

interface LiveSessionAssistantProps {
  session: Session;
  onLogTrial: (targetId: string, response: TrialResponse) => void;
  onLogBehavior: (behaviorId: string, value: number, intensity?: number) => void;
  onClose: () => void;
}

const API_KEY = process.env.API_KEY || '';

const LiveSessionAssistant: React.FC<LiveSessionAssistantProps> = ({ session, onLogTrial, onLogBehavior, onClose }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [transcript, setTranscript] = useState<{role: 'user' | 'model', text: string}[]>([]);
  const [volumeLevel, setVolumeLevel] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const sessionPromiseRef = useRef<Promise<LiveSession> | null>(null);
  
  // Audio Playback
  const nextStartTimeRef = useRef<number>(0);
  const outputContextRef = useRef<AudioContext | null>(null);
  const outputGainRef = useRef<GainNode | null>(null);

  // Initialize
  useEffect(() => {
    if (!API_KEY) {
      setErrorMsg("API Key missing");
      return;
    }

    const ai = new GoogleGenAI({ apiKey: API_KEY });

    // Define Tools based on current session config
    // We map IDs in the System Instruction to keep tool definition simple and compliant
    const logTrialTool: FunctionDeclaration = {
      name: 'logTrial',
      description: 'Log a trial response for a specific clinical target.',
      parameters: {
        type: Type.OBJECT,
        properties: {
          targetId: { 
            type: Type.STRING, 
            description: "The ID of the target." 
          },
          response: { 
            type: Type.STRING, 
            description: 'The response type: "CORRECT", "INCORRECT", "PROMPTED"' 
          }
        },
        required: ['targetId', 'response']
      }
    };

    const logBehaviorTool: FunctionDeclaration = {
      name: 'logBehavior',
      description: 'Log a maladaptive behavior incident.',
      parameters: {
        type: Type.OBJECT,
        properties: {
          behaviorId: { 
            type: Type.STRING, 
            description: "The ID of the behavior." 
          },
          intensity: { 
            type: Type.NUMBER, 
            description: 'Intensity level (1-10)' 
          },
          count: { 
            type: Type.NUMBER, 
            description: 'Count or Duration value' 
          }
        },
        required: ['behaviorId']
      }
    };

    // Inject ID mappings into system instruction for context
    const sysInstruction = `You are Kindred, an expert ABA clinical assistant. 
    Your role is to listen to the therapy session and help log data hands-free.
    
    Current Client: ${session.clientName}
    
    Active Targets (ID - Name):
    ${session.targets.map(t => `- ${t.id} : ${t.name}`).join('\n')}
    
    Behaviors to Track (ID - Name):
    ${session.behaviors.map(b => `- ${b.id} : ${b.name}`).join('\n')}
    
    Instructions:
    1. When the user speaks (e.g., "Log correct for [Target Name]" or "Behavior [Name] intensity 5"), identify the corresponding ID from the lists above.
    2. Call the appropriate tool (logTrial or logBehavior) with the ID and parameters.
    3. Respond briefly to confirm action (e.g., "Logged Correct for [Target Name]").
    4. If the user input is ambiguous, ask for clarification.
    `;

    // Connect
    try {
        sessionPromiseRef.current = ai.live.connect({
          model: 'gemini-2.5-flash-native-audio-preview-09-2025',
          config: {
            responseModalities: [Modality.AUDIO],
            systemInstruction: sysInstruction,
            tools: [{ functionDeclarations: [logTrialTool, logBehaviorTool] }],
            inputAudioTranscription: {}, // Empty object enables default transcription model
          },
          callbacks: {
            onopen: async () => {
              setIsConnected(true);
              setErrorMsg(null);
              await startAudioStream();
            },
            onmessage: async (msg: LiveServerMessage) => {
              // Handle Tools
              if (msg.toolCall) {
                for (const fc of msg.toolCall.functionCalls) {
                  let result = "Action failed";
                  
                  try {
                      if (fc.name === 'logTrial') {
                        const args = fc.args as any;
                        const target = session.targets.find(t => t.id === args.targetId);
                        if (target) {
                            onLogTrial(args.targetId, args.response as TrialResponse);
                            result = `Logged ${args.response} for ${target.name}`;
                        } else {
                            result = `Error: Target ID ${args.targetId} not found.`;
                        }
                      } else if (fc.name === 'logBehavior') {
                        const args = fc.args as any;
                        const behavior = session.behaviors.find(b => b.id === args.behaviorId);
                        const countVal = Number(args.count) || 1;
                        const intensityVal = args.intensity ? Number(args.intensity) : undefined;
                        
                        if (behavior) {
                            onLogBehavior(args.behaviorId, countVal, intensityVal);
                            result = `Logged ${behavior.name}`;
                        } else {
                            result = `Error: Behavior ID ${args.behaviorId} not found.`;
                        }
                      }
                  } catch (e) {
                      console.error("Error executing tool action:", e);
                      result = "Error executing action";
                  }

                  // MUST send response back to model
                  sessionPromiseRef.current?.then(sess => {
                      sess.sendToolResponse({
                        functionResponses: [{
                          id: fc.id,
                          name: fc.name,
                          response: { result: result }
                        }]
                      });
                  });
                }
              }

              // Handle Audio Output
              const audioData = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
              if (audioData) {
                playAudioResponse(audioData);
              }

              // Handle Transcript
              if (msg.serverContent?.modelTurn?.parts?.[0]?.text) {
                 setTranscript(prev => [...prev, { role: 'model', text: msg.serverContent?.modelTurn?.parts?.[0]?.text || '' }]);
              }
              
              // User Transcript (Input)
              if (msg.serverContent?.inputTranscription) {
                 setTranscript(prev => [...prev, { role: 'user', text: msg.serverContent?.inputTranscription?.text || '' }]);
              }
            },
            onclose: () => {
              setIsConnected(false);
            },
            onerror: (err) => {
              console.error("Gemini Live Error", err);
              setErrorMsg("Connection error: " + (err.message || 'Unknown'));
              setIsConnected(false);
            }
          }
        });
    } catch (e) {
        console.error("Connection Init Error", e);
        setErrorMsg("Failed to initialize connection.");
    }

    return () => {
      stopAudioStream();
    };
  }, [session.id]); // Re-connect if session ID changes

  const startAudioStream = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: { 
          sampleRate: 16000, 
          channelCount: 1,
          echoCancellation: true 
        } 
      });
      streamRef.current = stream;
      
      const audioContext = new AudioContext({ sampleRate: 16000 });
      audioContextRef.current = audioContext;
      
      // Ensure context is running (sometimes suspended by browser)
      if (audioContext.state === 'suspended') {
          await audioContext.resume();
      }
      
      const source = audioContext.createMediaStreamSource(stream);
      sourceRef.current = source;
      
      const processor = audioContext.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      processor.onaudioprocess = (e) => {
        if (isMuted) return;
        
        const inputData = e.inputBuffer.getChannelData(0);
        
        // Visualizer
        let sum = 0;
        for(let i=0; i<inputData.length; i+=100) sum += Math.abs(inputData[i]);
        setVolumeLevel(Math.min(100, (sum / (inputData.length/100)) * 500));

        // Convert to PCM Int16
        const pcmData = float32ToInt16(inputData);
        const base64Data = arrayBufferToBase64(pcmData.buffer);

        sessionPromiseRef.current?.then(session => {
          session.sendRealtimeInput({
            media: {
              mimeType: 'audio/pcm;rate=16000',
              data: base64Data
            }
          });
        });
      };

      source.connect(processor);
      processor.connect(audioContext.destination);

      // Setup Output
      const outCtx = new AudioContext({ sampleRate: 24000 });
      outputContextRef.current = outCtx;
      outputGainRef.current = outCtx.createGain();
      outputGainRef.current.connect(outCtx.destination);

    } catch (err) {
      console.error("Audio Setup Failed", err);
      setErrorMsg("Microphone access denied or error.");
    }
  };

  const stopAudioStream = () => {
    streamRef.current?.getTracks().forEach(t => t.stop());
    audioContextRef.current?.close();
    outputContextRef.current?.close();
  };

  const playAudioResponse = async (base64Audio: string) => {
    if (!outputContextRef.current || !outputGainRef.current) return;
    
    const ctx = outputContextRef.current;
    if (ctx.state === 'suspended') await ctx.resume();

    const audioBytes = base64ToUint8Array(base64Audio);
    const audioBuffer = await decodeAudioData(audioBytes, ctx, 24000, 1);
    
    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(outputGainRef.current);
    
    const now = ctx.currentTime;
    // Schedule seamlessly
    const startTime = Math.max(now, nextStartTimeRef.current);
    source.start(startTime);
    nextStartTimeRef.current = startTime + audioBuffer.duration;
  };

  return (
    <div className="fixed bottom-6 right-6 w-80 bg-white rounded-2xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col z-50 animate-in slide-in-from-bottom-10 fade-in duration-300 ring-4 ring-white/50">
      {/* Header */}
      <div className={`p-4 flex justify-between items-center transition-colors ${isConnected ? 'bg-indigo-600' : errorMsg ? 'bg-stone-800' : 'bg-stone-800'}`}>
        <div className="flex items-center space-x-2 text-white">
          <div className="relative">
             <BrainCircuit size={20} />
             {isConnected && <span className="absolute -top-1 -right-1 w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></span>}
          </div>
          <span className="font-bold text-sm">Kindred Live</span>
        </div>
        <div className="flex space-x-2">
           <button onClick={() => setIsMuted(!isMuted)} className="text-white/80 hover:text-white p-1 rounded-full hover:bg-white/10 transition-colors">
              {isMuted ? <MicOff size={16} /> : <Mic size={16} />}
           </button>
           <button onClick={onClose} className="text-white/80 hover:text-white p-1 rounded-full hover:bg-white/10 transition-colors">
              <X size={16} />
           </button>
        </div>
      </div>

      {/* Visualizer & Status */}
      <div className="h-16 bg-stone-50 border-b border-stone-100 relative flex items-center justify-center overflow-hidden">
         {errorMsg ? (
             <div className="flex items-center text-xs font-bold text-amber-600 px-4 text-center">
                 <AlertTriangle size={14} className="mr-2"/> {errorMsg}
             </div>
         ) : isConnected ? (
             <div className="flex items-end justify-center space-x-1 h-8">
                 {[...Array(5)].map((_, i) => (
                     <div 
                        key={i} 
                        className="w-1.5 bg-indigo-500 rounded-full transition-all duration-75"
                        style={{ height: `${Math.max(20, Math.random() * volumeLevel + 10)}%`, opacity: isMuted ? 0.3 : 1 }}
                     ></div>
                 ))}
             </div>
         ) : (
             <span className="text-xs font-bold text-stone-400 animate-pulse">Connecting to Gemini...</span>
         )}
      </div>

      {/* Transcript / Log */}
      <div className="h-64 overflow-y-auto p-4 space-y-3 bg-white scroll-smooth">
         {transcript.length === 0 && (
             <div className="text-center text-stone-400 text-xs mt-10">
                 <Waves size={24} className="mx-auto mb-2 opacity-50" />
                 <p>"I'm listening. Try saying 'Log correct for {session.targets[0]?.name || 'Target'}'"</p>
             </div>
         )}
         {transcript.map((msg, i) => (
             <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                 <div className={`max-w-[85%] rounded-xl px-3 py-2 text-xs ${
                     msg.role === 'user' 
                     ? 'bg-indigo-50 text-indigo-900 rounded-tr-none' 
                     : 'bg-stone-100 text-stone-800 rounded-tl-none'
                 }`}>
                     {msg.text}
                 </div>
             </div>
         ))}
      </div>

      {/* Footer */}
      <div className="p-3 border-t border-stone-100 bg-stone-50 text-[10px] text-stone-400 text-center flex justify-between items-center px-4">
          <span>Gemini 2.0 Flash Native</span>
          {isConnected && <span className="text-emerald-600 font-bold flex items-center"><Activity size={8} className="mr-1"/> Online</span>}
      </div>
    </div>
  );
};

export default LiveSessionAssistant;
