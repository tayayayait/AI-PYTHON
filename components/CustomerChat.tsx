import React, { useState, useRef, useEffect } from 'react';
import { Banner, Button, Skeleton } from './ui';
import { Send, Paperclip, Bot } from 'lucide-react';
import { fetchChatHistory, sendChatMessage } from '../services/dataService';
import { ChatMessage } from '../types';
import { useAppStore } from '../store/useAppStore';
import { handleError } from '../services/errorPolicy';

interface Message {
  id: string;
  role: 'user' | 'agent';
  text: string;
  timestamp: Date;
}

const toMessage = (msg: ChatMessage): Message => ({
  id: msg.id,
  role: msg.sender === 'agent' ? 'agent' : 'user',
  text: msg.text,
  timestamp: new Date(msg.timestamp),
});

export const CustomerChat: React.FC = () => {
  const caseId = useAppStore((state) => state.selectedCaseId);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const history = await fetchChatHistory(caseId);
        setMessages(history.map(toMessage));
      } catch (err) {
        setError(handleError('customerChat.history', err, '채팅 기록을 불러오지 못했습니다.'));
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [caseId]);

  useEffect(scrollToBottom, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMsg: Message = { id: Date.now().toString(), role: 'user', text: input, timestamp: new Date() };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      const historyPayload: ChatMessage[] = messages
        .map((m, idx) => ({
          id: `${idx}`,
          sender: m.role === 'agent' ? 'agent' : 'user',
          text: m.text,
          timestamp: m.timestamp,
        }))
        .concat({ id: userMsg.id, sender: 'user', text: userMsg.text, timestamp: userMsg.timestamp });

      const response = await sendChatMessage(caseId, userMsg.text, historyPayload);

      const agentMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'agent',
        text: response,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, agentMsg]);
    } catch (e) {
      setError(handleError('customerChat.send', e, '메시지 전송에 실패했습니다.'));
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="max-w-md mx-auto h-full flex flex-col bg-white shadow-xl rounded-lg overflow-hidden border border-neutral-border my-4">
      {/* Header */}
      <div className="bg-brand-primary p-4 flex items-center justify-between">
        <div className="flex items-center">
          <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center text-white mr-3">
            <Bot className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-white font-bold">AI 상담</h2>
            <p className="text-blue-200 text-xs flex items-center">
              <span className="w-2 h-2 bg-green-400 rounded-full mr-1"></span> 상담 가능
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3">
          <Banner variant="danger" title="오류" onClose={() => setError(null)}>
            {error}
          </Banner>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-neutral-bg">
        {loading && <Skeleton className="h-16" />}
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-3 shadow-sm ${
                msg.role === 'user'
                  ? 'bg-brand-primary text-white rounded-br-none'
                  : 'bg-white text-neutral-textStrong rounded-bl-none'
              }`}
            >
              <p className="text-sm">{msg.text}</p>
              <span
                className={`text-[10px] mt-1 block opacity-70 ${
                  msg.role === 'user' ? 'text-blue-100' : 'text-neutral-textMuted'
                }`}
              >
                {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-white rounded-2xl rounded-bl-none px-4 py-3 shadow-sm">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-75"></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-150"></div>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-3 bg-white border-t border-neutral-border flex items-center gap-2">
        <button className="p-2 text-neutral-textMuted hover:bg-neutral-bg rounded-full transition-colors">
          <Paperclip className="h-5 w-5" />
        </button>
        <input
          className="flex-1 border-none focus:ring-0 bg-neutral-bg rounded-full px-4 py-2 text-sm"
          placeholder="질문을 입력하세요..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
        />
        <Button
          variant="primary"
          className="rounded-full w-10 h-10 p-0 flex items-center justify-center"
          onClick={handleSend}
          disabled={!input.trim() || isTyping}
        >
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};
