import React, { useState, useRef, useEffect } from "react";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { haptic } from "../lib/haptics";
import AppButton from "./AppButton";
import { X, Send, Bot, User, Loader2 } from "lucide-react";
import {
  GEMINI_API_KEY,
  GEMINI_MODEL,
  MUJEEB_SYSTEM_PROMPT,
  MUJEEB_WELCOME,
} from "../lib/aiKnowledge";

interface MehdiAIChatModalProps {
  visible: boolean;
  onClose: () => void;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

export const MehdiAIChatModal: React.FC<MehdiAIChatModalProps> = ({ visible, onClose }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "assistant", content: MUJEEB_WELCOME },
  ]);
  const [input, setInput] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: ChatMessage = { role: "user", content: input.trim() };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);
    haptic.light();

    try {
      if (!GEMINI_API_KEY) {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: "المساعد الذكي غير مفعّل: المفتاح غير مضبوط. يرجى إضافة VITE_GEMINI_API_KEY في ملف .env ثم إعادة بناء التطبيق." },
        ]);
        return;
      }
      const model = genAI.getGenerativeModel({ model: GEMINI_MODEL });
      const chat = model.startChat({
        history: [
          { role: "user", parts: [{ text: MUJEEB_SYSTEM_PROMPT }] },
          {
            role: "model",
            parts: [
              {
                text: "فهمت. أنا مجيب، المساعد الذكي الشامل لتطبيق نسيم. أعرف كل موارد التطبيق وسأجيب بكل التفاصيل. كيف أساعدك؟",
              },
            ],
          },
          ...messages.map((m) => ({
            role: m.role === "user" ? "user" as const : "model" as const,
            parts: [{ text: m.content }],
          })),
        ],
      });

      const result = await chat.sendMessage(userMessage.content);
      const reply = result.response.text();
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch (error) {
      console.error("Mujeeb error:", error);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "عذراً، حدث خطأ في الاتصال بالذكاء الاصطناعي. تأكد من اتصالك بالإنترنت وحاول مرة أخرى.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#2D241E]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6" onClick={onClose}>
      <div className="w-full max-w-lg h-[80vh] rounded-[32px] bg-white border border-[#E6E0D8] shadow-2xl flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="p-5 border-b border-[#E6E0D8] bg-[#FAF8F5] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-2xl bg-[#4A5D4E] text-white flex items-center justify-center font-bold">
              <Bot className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-lg font-bold font-serif text-[#2D241E]">مجيب</h3>
              <p className="text-[11px] text-[#8C7E6E]">المساعد الذكي الشامل لتطبيق نسيم</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-xl text-[#8C7E6E] hover:text-[#2D241E] hover:bg-[#E6E0D8] transition-colors cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#F9F7F5]">
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === "user" ? "justify-start" : "justify-end"}`}>
              <div className={`max-w-[85%] p-4 rounded-2xl text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-[#4A5D4E] text-white rounded-br-md"
                  : "bg-white border border-[#E6E0D8] text-[#2D241E] rounded-bl-md"
              }`}>
                <div className="flex items-start gap-2">
                  {msg.role === "assistant" && <Bot className="w-4 h-4 text-[#4A5D4E] shrink-0 mt-0.5" />}
                  {msg.role === "user" && <User className="w-4 h-4 text-white shrink-0 mt-0.5" />}
                  <span className="whitespace-pre-wrap">{msg.content}</span>
                </div>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-end">
              <div className="bg-white border border-[#E6E0D8] p-4 rounded-2xl rounded-bl-md">
                <Loader2 className="w-5 h-5 text-[#4A5D4E] animate-spin" />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="p-4 border-t border-[#E6E0D8] bg-white shrink-0">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") sendMessage(); }}
              placeholder="اسأل مجيب عن أي شيء..."
              className="flex-1 px-4 py-2.5 rounded-2xl bg-[#F1EFEC] border border-[#E6E0D8] text-sm text-[#2D241E] placeholder-[#8C7E6E] focus:outline-none focus:border-[#4A5D4E]"
            />
            <AppButton variant="primary" size="md" icon={<Send className="w-4 h-4" />} onPress={sendMessage} disabled={!input.trim() || isLoading}>
              إرسال
            </AppButton>
          </div>
          <p className="text-[10px] text-[#8C7E6E] mt-2 text-center">
            مجيب يعرف كل موارد التطبيق. لا يُقدم فتاوى شرعية بديلاً عن المرجع.
          </p>
        </div>
      </div>
    </div>
  );
};

export default MehdiAIChatModal;