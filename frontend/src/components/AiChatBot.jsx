import React, { useState, useRef, useEffect } from 'react';
import { aiService } from '../services/api';
import {
  MessageSquare,
  X,
  Send,
  Sparkles,
  Bot,
  User,
  Trash2,
  RefreshCw,
  Fuel,
  ShieldAlert,
  Wrench,
  HelpCircle,
  Minimize2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const SUGGESTED_PROMPTS = [
  { text: 'আজকের তেলের দাম কত?', icon: Fuel },
  { text: 'Emergency SOS কিভাবে রিকোয়েস্ট করব?', icon: ShieldAlert },
  { text: 'আশুলিয়া ও সাভারের গ্যারেজ লোকেশন দাও', icon: Wrench },
  { text: 'Rain ride safety tips for bikes', icon: HelpCircle },
];

const AiChatBot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'bot',
      text: 'হ্যালো! আমি **Rider Rescue AI**। 🏍️\n\nঢাকা ও আশুলিয়া হাইওয়েতে রিয়েল-টাইম তেলের দাম, জরুরি রেসকিউ SOS, মেকানিক সার্ভিস সেন্টার এবং রোড সেফটি বিষয়ে আপনাকে সাহায্য করতে পারি। কি জানতে চান বলুন!',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
      setTimeout(() => inputRef.current?.focus(), 200);
    }
  }, [isOpen, messages]);

  const handleSendMessage = async (textToSend) => {
    const query = (textToSend || inputMessage).trim();
    if (!query || loading) return;

    const userMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    // Append user message
    setMessages((prev) => [...prev, userMessage]);
    setInputMessage('');
    setLoading(true);

    try {
      // Build history for backend
      const historyPayload = messages
        .filter((m) => m.id !== 'welcome')
        .map((m) => ({
          sender: m.sender,
          text: m.text,
        }));

      const res = await aiService.chat({
        message: query,
        history: historyPayload,
      });

      const replyText =
        res.data?.reply ||
        res.data?.data?.reply ||
        'কোনো উত্তর পাওয়া যায়নি। দয়া করে আবার চেষ্টা করুন।';

      const botMessage = {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text: replyText,
        source: res.data?.source,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, botMessage]);
    } catch (err) {
      console.error('Chat error:', err);
      const errorMessage = {
        id: `err-${Date.now()}`,
        sender: 'bot',
        text: '⚠️ সংযোগে সমস্যা হচ্ছে। দয়া করে ইন্টারনেট চেক করুন অথবা সরাসরি আমাদের হটলাইনে (+8801700000000) যোগাযোগ করুন।',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleClearChat = () => {
    setMessages([
      {
        id: 'welcome-cleared',
        sender: 'bot',
        text: 'চ্যাট হিস্ট্রি রিসেট করা হয়েছে। আপনার হাইওয়ে রাইড বা ফুয়েল সম্পর্কিত যেকোনো প্রশ্ন করুন!',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  // Helper to render bold markdown and line breaks cleanly
  const renderFormattedText = (text) => {
    const lines = text.split('\n');
    return lines.map((line, lIdx) => {
      // Parse **bold** parts
      const parts = line.split(/(\*\*.*?\*\*)/g);
      return (
        <span key={lIdx} className="block min-h-[1.2em]">
          {parts.map((part, pIdx) => {
            if (part.startsWith('**') && part.endsWith('**')) {
              return (
                <strong key={pIdx} className="text-amber-300 font-bold">
                  {part.slice(2, -2)}
                </strong>
              );
            }
            return part;
          })}
        </span>
      );
    });
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 font-sans">
      {/* Floating Toggle Button */}
      {!isOpen && (
        <motion.button
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.94 }}
          onClick={() => setIsOpen(true)}
          className="relative group p-4 rounded-full bg-gradient-to-r from-amber-500 via-amber-600 to-amber-500 text-slate-950 font-bold shadow-[0_0_30px_rgba(245,158,11,0.5)] border-2 border-amber-300 flex items-center justify-center transition-all"
          title="Open Rider Rescue AI Assistant"
        >
          {/* Pulsing online ring */}
          <span className="absolute -top-1 -right-1 flex h-4 w-4">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-4 w-4 bg-cyan-500 border-2 border-[#080B12]"></span>
          </span>

          <Sparkles className="w-6 h-6 text-slate-950 group-hover:rotate-12 transition-transform" />
          <span className="hidden sm:inline-block ml-2 text-xs font-mono tracking-wider font-extrabold uppercase">
            Ask AI
          </span>
        </motion.button>
      )}

      {/* Floating Chat Modal */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.94 }}
            transition={{ duration: 0.25 }}
            className="w-[92vw] sm:w-[420px] h-[580px] max-h-[85vh] rounded-3xl bg-[#0D111A]/95 border border-white/10 shadow-[0_15px_45px_rgba(0,0,0,0.8)] backdrop-blur-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 py-4 bg-gradient-to-r from-amber-500/10 via-cyan-500/10 to-transparent border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="relative flex items-center justify-center w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-500/20 to-cyan-500/20 border border-amber-500/40 text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.3)]">
                  <Bot className="w-5 h-5" />
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-[#0D111A]"></span>
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-black text-white uppercase tracking-wider font-mono">
                      RIDER<span className="text-amber-400">AI</span>
                    </h3>
                    <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                      2.5 Flash
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                    Live Road & Fuel Intelligence
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1 text-slate-400">
                <button
                  type="button"
                  onClick={handleClearChat}
                  title="Clear chat history"
                  className="p-1.5 rounded-xl hover:bg-white/10 hover:text-white transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  title="Close chat"
                  className="p-1.5 rounded-xl hover:bg-white/10 hover:text-white transition-colors"
                >
                  <Minimize2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Messages Scroll Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5 scrollbar-thin">
              {messages.map((msg) => {
                const isUser = msg.sender === 'user';
                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
                  >
                    {/* Avatar */}
                    <div
                      className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 text-xs font-bold ${
                        isUser
                          ? 'bg-amber-500 text-slate-950 font-mono shadow-[0_0_10px_rgba(245,158,11,0.4)]'
                          : 'bg-cyan-500/20 border border-cyan-500/40 text-cyan-400'
                      }`}
                    >
                      {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                    </div>

                    {/* Bubble */}
                    <div
                      className={`max-w-[82%] px-3.5 py-2.5 text-xs leading-relaxed ${
                        isUser
                          ? 'bg-gradient-to-r from-amber-500/25 to-amber-600/20 border border-amber-500/35 text-white rounded-2xl rounded-tr-sm shadow-[0_0_15px_rgba(245,158,11,0.15)]'
                          : 'bg-white/5 border border-white/10 text-slate-200 rounded-2xl rounded-tl-sm shadow-sm'
                      }`}
                    >
                      <div>{renderFormattedText(msg.text)}</div>
                      <span className="block text-[9px] text-slate-500 font-mono text-right mt-1.5">
                        {msg.timestamp}
                      </span>
                    </div>
                  </motion.div>
                );
              })}

              {/* Typing indicator */}
              {loading && (
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-400 flex items-center justify-center">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="px-4 py-3 rounded-2xl rounded-tl-sm bg-white/5 border border-white/10 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce"></span>
                    <span
                      className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce"
                      style={{ animationDelay: '0.15s' }}
                    ></span>
                    <span
                      className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce"
                      style={{ animationDelay: '0.3s' }}
                    ></span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Quick Prompt Chips */}
            <div className="px-3 py-2 border-t border-white/5 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
              {SUGGESTED_PROMPTS.map((prompt, idx) => {
                const Icon = prompt.icon;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSendMessage(prompt.text)}
                    disabled={loading}
                    className="px-2.5 py-1 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-amber-400/50 text-[10px] text-slate-300 font-mono flex items-center gap-1 shrink-0 transition-all"
                  >
                    <Icon className="w-3 h-3 text-amber-400" />
                    <span>{prompt.text}</span>
                  </button>
                );
              })}
            </div>

            {/* Input Footer */}
            <div className="p-3 bg-black/40 border-t border-white/10">
              <div className="relative flex items-center">
                <input
                  ref={inputRef}
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask about fuel prices, road safety, SOS..."
                  disabled={loading}
                  className="w-full pl-3.5 pr-11 py-2.5 rounded-2xl bg-white/5 border border-white/10 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-amber-400 transition-all font-sans"
                />

                <button
                  type="button"
                  onClick={() => handleSendMessage()}
                  disabled={loading || !inputMessage.trim()}
                  className="absolute right-1.5 p-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-30 disabled:hover:bg-amber-500 text-slate-950 font-bold transition-all shadow-[0_0_12px_rgba(245,158,11,0.3)]"
                >
                  {loading ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between text-[9px] font-mono text-slate-500 mt-2 px-1">
                <span>Rider Rescue AI • Bangla / English</span>
                <span className="text-cyan-400">gemini-2.5-flash</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AiChatBot;
