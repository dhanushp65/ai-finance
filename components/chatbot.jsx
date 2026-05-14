"use client";

import React, { useState, useRef, useEffect } from "react";
import { sendChatMessage } from "@/actions/chat";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { MessageCircle, X, Send, Bot, User, Loader2, Minimize2, Maximize2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/context/language-context";

const WELCOME_MESSAGE = "Hi! I'm Welth AI, your personal finance assistant. Ask me anything about your accounts, transactions, budgets, or spending patterns!";

export function Chatbot() {
  const { language, t } = useLanguage();
  const tf = (key, fallback) => {
    const translated = t(key);
    return translated === key ? fallback : translated;
  };
  const [isOpen, setIsOpen] = useState(false);
  const [chatSize, setChatSize] = useState("md");
  const [messages, setMessages] = useState([
    { role: "assistant", content: WELCOME_MESSAGE },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);
    setIsLoading(true);

    try {
      const allMessages = [
        ...messages,
        { role: "user", content: userMessage },
      ];

      const response = await sendChatMessage(allMessages, language);

      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: response?.message || tf("chat_no_response", "Sorry, I couldn't get a response.") },
      ]);
    } catch (err) {
      console.error("Chat error:", err);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: tf("chat_error", "Sorry, I couldn't process your request. Please try again."),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!isOpen) {
    return (
      <Button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg transition-all hover:scale-110 z-50"
        size="icon"
      >
        <MessageCircle className="h-6 w-6" />
      </Button>
    );
  }

  const sizeClasses = {
    sm: "w-80 h-[420px]",
    md: "w-96 h-[500px]",
    lg: "w-[32rem] h-[640px]",
  };

  const cycleSize = () => {
    setChatSize((prev) => (prev === "sm" ? "md" : prev === "md" ? "lg" : "sm"));
  };

  return (
    <div className={cn("fixed bottom-6 right-6 max-w-[calc(100vw-3rem)] z-50 transition-all", sizeClasses[chatSize])}>
      <Card className="h-full flex flex-col shadow-2xl border-2">
        <div className="flex items-center justify-between p-4 border-b bg-primary/5 rounded-t-lg">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center">
              <Bot className="h-4 w-4 text-primary-foreground" />
            </div>
            <div>
              <p className="font-semibold text-sm">Welth AI</p>
              <p className="text-xs text-muted-foreground">{tf("finance_assistant", "Finance Assistant")}</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={cycleSize}
              title={tf("chat_resize", "Resize chat")}
              aria-label={tf("chat_resize", "Resize chat")}
            >
              {chatSize === "lg" ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </Button>
            <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((message, index) => (
            <div
              key={index}
              className={cn(
                "flex items-start gap-2",
                message.role === "user" && "flex-row-reverse"
              )}
            >
              <div className={cn(
                "h-6 w-6 rounded-full flex items-center justify-center shrink-0",
                message.role === "user" ? "bg-secondary" : "bg-primary"
              )}>
                {message.role === "user" ? (
                  <User className="h-3 w-3" />
                ) : (
                  <Bot className="h-3 w-3 text-primary-foreground" />
                )}
              </div>
              <div
                className={cn(
                  "rounded-lg p-3 text-sm max-w-[80%]",
                  message.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted"
                )}
              >
                {message.content}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span className="text-sm">{tf("thinking", "Thinking...")}</span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <CardContent className="p-3 border-t">
          <div className="flex gap-2">
            <Input
              placeholder={tf("chat_placeholder", "Ask about your finances...")}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isLoading}
            />
            <Button onClick={handleSend} disabled={isLoading || !input.trim()} size="icon">
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
