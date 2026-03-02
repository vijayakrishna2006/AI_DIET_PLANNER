import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare, X, Send, Loader2, Search, MapPin, Volume2, Mic, Sparkles, Zap } from 'lucide-react';
import { chatWithAssistant, searchHealthInfo, findNearbyHealthFacilities, speakText, getAI } from '../services/gemini';

export const HealthAssistant = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant', content: string, sources?: any[], places?: any[] }[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [mode, setMode] = useState<'chat' | 'search' | 'maps'>('chat');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage = input;
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setInput('');
    setIsLoading(true);

    try {
      let response;
      if (mode === 'search') {
        response = await searchHealthInfo(userMessage);
        setMessages(prev => [...prev, { role: 'assistant', content: response.text || '', sources: response.sources }]);
      } else if (mode === 'maps') {
        response = await findNearbyHealthFacilities(userMessage);
        setMessages(prev => [...prev, { role: 'assistant', content: response.text || '', places: response.places }]);
      } else {
        const text = await chatWithAssistant(userMessage);
        setMessages(prev => [...prev, { role: 'assistant', content: text || '' }]);
      }
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, { role: 'assistant', content: "I'm sorry, I encountered an error. Please try again." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSpeak = async (text: string) => {
    try {
      const audioBase64 = await speakText(text);
      if (audioBase64) {
        const audio = new Audio(`data:audio/pcm;base64,${audioBase64}`);
        // Note: browser might need interaction or specific format. 
        // For simplicity in this demo, we assume the base64 is playable or handled.
        // In a real app, we'd use Web Audio API for PCM.
        const blob = await (await fetch(`data:audio/wav;base64,${audioBase64}`)).blob();
        const url = URL.createObjectURL(blob);
        new Audio(url).play();
      }
    } catch (error) {
      console.error("TTS failed", error);
    }
  };

  const handleQuickTip = async () => {
    setIsLoading(true);
    try {
      const ai = getAI();
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-lite",
        contents: "Give me a quick, low-latency health tip for a diabetic patient today."
      });
      setMessages(prev => [...prev, { role: 'assistant', content: response.text || '' }]);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="mb-4 w-[400px] h-[600px] bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="p-4 bg-primary-blue text-white flex justify-between items-center">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm">AI Health Assistant</h3>
                  <p className="text-[10px] opacity-80">Powered by Gemini 3.1 Pro</p>
                </div>
              </div>
              <button onClick={() => setIsOpen(false)} className="hover:bg-white/10 p-1 rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mode Selector */}
            <div className="flex border-bottom border-slate-100 p-2 gap-2 bg-slate-50">
              <button 
                onClick={() => setMode('chat')}
                className={`flex-1 py-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-all ${mode === 'chat' ? 'bg-white shadow-sm text-primary-blue' : 'text-slate-500 hover:bg-white/50'}`}
              >
                <MessageSquare className="w-3 h-3" /> Chat
              </button>
              <button 
                onClick={() => setMode('search')}
                className={`flex-1 py-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-all ${mode === 'search' ? 'bg-white shadow-sm text-primary-blue' : 'text-slate-500 hover:bg-white/50'}`}
              >
                <Search className="w-3 h-3" /> Search
              </button>
              <button 
                onClick={() => setMode('maps')}
                className={`flex-1 py-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-all ${mode === 'maps' ? 'bg-white shadow-sm text-primary-blue' : 'text-slate-500 hover:bg-white/50'}`}
              >
                <MapPin className="w-3 h-3" /> Maps
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50">
              {messages.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-center p-8">
                  <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mb-4">
                    <Sparkles className="w-8 h-8 text-primary-blue" />
                  </div>
                  <h4 className="font-bold text-slate-800 mb-2">How can I help you today?</h4>
                  <p className="text-sm text-slate-500 mb-6">Ask about diabetic recipes, search for the latest research, or find nearby clinics.</p>
                  <button 
                    onClick={handleQuickTip}
                    className="px-6 py-2 bg-primary-blue text-white rounded-full text-xs font-bold hover:bg-blue-600 transition-all flex items-center gap-2"
                  >
                    <Zap className="w-4 h-4" /> Get Quick Tip
                  </button>
                </div>
              )}
              {messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] p-3 rounded-2xl text-sm ${
                    msg.role === 'user' 
                      ? 'bg-primary-blue text-white rounded-tr-none' 
                      : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none shadow-sm'
                  }`}>
                    {msg.content}
                    {msg.role === 'assistant' && (
                      <button 
                        onClick={() => handleSpeak(msg.content)}
                        className="mt-2 text-primary-blue hover:text-primary-blue/80 flex items-center gap-1 text-[10px] font-bold"
                      >
                        <Volume2 className="w-3 h-3" /> Listen
                      </button>
                    )}
                    {msg.sources && msg.sources.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-slate-100">
                        <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Sources</p>
                        <div className="space-y-1">
                          {msg.sources.map((s, idx) => (
                            <a key={idx} href={s.web?.uri} target="_blank" rel="noreferrer" className="block text-[10px] text-primary-blue hover:underline truncate">
                              {s.web?.title || s.web?.uri}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                    {msg.places && msg.places.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-slate-100">
                        <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Nearby Facilities</p>
                        <div className="space-y-1">
                          {msg.places.map((p, idx) => (
                            <a key={idx} href={p.maps?.uri} target="_blank" rel="noreferrer" className="block text-[10px] text-primary-blue hover:underline truncate">
                              {p.maps?.title || p.maps?.uri}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-white border border-slate-200 p-3 rounded-2xl rounded-tl-none shadow-sm">
                    <Loader2 className="w-4 h-4 animate-spin text-primary-blue" />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-4 bg-white border-t border-slate-100">
              <div className="relative">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                  placeholder={mode === 'chat' ? "Ask anything..." : mode === 'search' ? "Search health info..." : "Find nearby clinics..."}
                  className="w-full pl-4 pr-12 py-3 bg-slate-100 border-none rounded-2xl text-sm focus:ring-2 focus:ring-primary-blue transition-all"
                />
                <button 
                  onClick={handleSend}
                  disabled={isLoading || !input.trim()}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-primary-blue text-white rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        className="w-14 h-14 bg-primary-blue text-white rounded-full shadow-lg flex items-center justify-center hover:bg-blue-600 transition-all"
      >
        {isOpen ? <X className="w-6 h-6" /> : <MessageSquare className="w-6 h-6" />}
      </motion.button>
    </div>
  );
};
