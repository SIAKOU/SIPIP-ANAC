import { useState, useRef, useEffect, FormEvent } from 'react';
import { Input } from '@/shared/components/ui/input';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Send, Bot, User } from 'lucide-react';
import { useApiMutation } from '@/shared/hooks/useApi';
import { apiService } from '@/shared/services/api.service'; // Assuming apiService has an AI chat endpoint
import { useNotificationStore } from '@/shared/stores/notification.store';
import ReactMarkdown from 'react-markdown'; // Assuming react-markdown is installed
import remarkGfm from 'remark-gfm'; // For GitHub Flavored Markdown

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: Date;
}

const ChatAIPage = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { addNotification } = useNotificationStore();

  const chatMutation = useApiMutation<string, Error, { userMessage: string; messageHistory: { role: 'user' | 'ai'; content: string }[] }>(
    ({ userMessage, messageHistory }) =>
      apiService.postAIAssistantChat(userMessage, messageHistory).then((res) => res.response),
    {
      onSuccess: (aiResponse) => {
        setMessages((prevMessages) => [
          ...prevMessages,
          { id: Date.now().toString() + '-ai', sender: 'ai', text: aiResponse, timestamp: new Date() },
        ]);
      },
      onError: (err) => {
        addNotification({
          type: 'error',
          message: 'AI Chat Error',
          description: err.message || 'Failed to get a response from the AI.',
          duration: 5000,
        });
        setMessages((prevMessages) => [
          ...prevMessages,
          {
            id: Date.now().toString() + '-error',
            sender: 'ai',
            text: 'Error: Could not get a response. Please try again.',
            timestamp: new Date(),
          },
        ]);
      },
    },
  );

  const handleSendMessage = (e: FormEvent) => {
    e.preventDefault();
    if (inputMessage.trim() === '') return;

    const newUserMessage: ChatMessage = {
      id: Date.now().toString() + '-user',
      sender: 'user',
      text: inputMessage,
      timestamp: new Date(),
    };

    // Extract last N messages for context (e.g., last 10 messages)
    const history = messages.slice(-10).map(msg => ({
      role: msg.sender,
      content: msg.text,
    }));

    setMessages((prevMessages) => [...prevMessages, newUserMessage]);
    chatMutation.mutate({ userMessage: inputMessage, messageHistory: history });
    setInputMessage('');
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="p-6 flex flex-col h-full max-h-[calc(100vh-120px)]">
      <h1 className="text-3xl font-bold mb-6">Gemini AI Chat</h1>

      <Card className="flex-1 flex flex-col">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bot className="h-6 w-6" /> Chat with AI Assistant
          </CardTitle>
        </CardHeader>
        <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 && (
            <div className="text-center text-muted-foreground py-10">
              <p>Start a conversation with the AI assistant.</p>
              <p>Ask about incidents, cameras, or system status.</p>
            </div>
          )}
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex items-start gap-3 ${
                message.sender === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              {message.sender === 'ai' && (
                <Bot className="h-6 w-6 flex-shrink-0 text-primary" />
              )}
              <div
                className={`max-w-[70%] p-3 rounded-lg ${
                  message.sender === 'user'
                    ? 'bg-primary-foreground text-primary-content'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {message.text}
                </ReactMarkdown>
                <span className="block text-xs text-right opacity-70 mt-1">
                  {message.timestamp.toLocaleTimeString()}
                </span>
              </div>
              {message.sender === 'user' && (
                <User className="h-6 w-6 flex-shrink-0 text-blue-500" />
              )}
            </div>
          ))}
          {chatMutation.isPending && (
            <div className="flex items-start gap-3 justify-start">
              <Bot className="h-6 w-6 flex-shrink-0 text-primary" />
              <div className="max-w-[70%] p-3 rounded-lg bg-muted text-muted-foreground animate-pulse">
                AI is typing...
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </CardContent>
        <CardFooter className="p-4 border-t">
          <form onSubmit={handleSendMessage} className="flex w-full space-x-2">
            <Input
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder="Type your message..."
              className="flex-1"
              disabled={chatMutation.isPending}
            />
            <Button type="submit" disabled={chatMutation.isPending}>
              <Send className="h-5 w-5" />
              <span className="sr-only">Send</span>
            </Button>
          </form>
        </CardFooter>
      </Card>
    </div>
  );
};

export default ChatAIPage;
