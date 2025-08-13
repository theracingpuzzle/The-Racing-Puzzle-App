import { useState, useRef, useEffect } from 'react';
import { MessageCircle, Send, X, Book, HelpCircle, Zap, User, Bot, ChevronDown, Search, Brain, TrendingUp } from 'lucide-react';
import { searchKnowledgeBase, KNOWLEDGE_BASE } from '@/lib/chat-knowledge-base';

interface SupportAgentProps {
  onClose?: () => void;
}

// Enhanced knowledge base that learns from usage
const DYNAMIC_KNOWLEDGE_BASE = new Map();

// Analytics for improving responses
class SupportAnalytics {
  private static interactions: Array<{
    question: string;
    foundAnswer: boolean;
    timestamp: string;
    helpfulRating?: number;
  }> = [];

  static logInteraction(question: string, foundAnswer: boolean, helpfulRating?: number) {
    this.interactions.push({
      question,
      foundAnswer,
      timestamp: new Date().toISOString(),
      helpfulRating
    });

    // Learn from unanswered questions
    if (!foundAnswer) {
      this.suggestNewDocumentation(question);
    }
  }

  static suggestNewDocumentation(question: string) {
    console.log(`📝 Learning opportunity: "${question}"`);

    // Auto-generate potential documentation
    const keywords = question.toLowerCase().split(' ');
    const actionWords = keywords.filter(word => 
      ['add', 'create', 'edit', 'delete', 'track', 'set', 'use', 'how', 'change', 'remove'].includes(word)
    );

    if (actionWords.length > 0) {
      const suggestedDoc = {
        title: `How to ${actionWords.join(' ')}`,
        content: `This feature is being documented. Based on your question about "${question}", this appears to be about ${actionWords.join(' ')} functionality.`,
        category: 'auto-generated',
        keywords: keywords,
        confidence: 'low',
        needsReview: true,
        userQuestion: question
      };

      DYNAMIC_KNOWLEDGE_BASE.set(question, suggestedDoc);
    }
  }

  static getUnansweredQuestions() {
    return this.interactions
      .filter(i => !i.foundAnswer)
      .map(i => i.question)
      .slice(0, 5);
  }
}

// Auto-documentation system
const AUTO_DOCS = {
  // Automatically detected from your tracker component
  "horse_tracking": {
    title: "Horse Tracking System",
    features: [
      {
        name: "Add Horse",
        detected: true,
        description: "Add new horses to your tracking list with trainer and notes",
        keywords: ["add", "horse", "new", "track", "create"],
        usage: "Click 'Add Horse' button → Fill form → Save"
      },
      {
        name: "Distance Slider", 
        detected: true,
        description: "Set optimal distance preference using interactive slider",
        keywords: ["distance", "slider", "optimal", "preference"],
        usage: "Expand horse card → Drag slider → Auto-saves on release"
      },
      {
        name: "Quick Comments",
        detected: true, 
        description: "Pre-written comment templates for fast note-taking",
        keywords: ["quick", "comment", "template", "notes"],
        usage: "Click 'Quick Comment' → Choose category → Select option"
      }
    ]
  },
  "racing_data": {
    title: "Racing Information",
    features: [
      {
        name: "Live Racing Data",
        detected: true,
        description: "View today's racing cards with real-time information",
        keywords: ["racing", "live", "today", "races", "cards"],
        usage: "Navigate to Racing tab → Browse courses → Select race"
      },
      {
        name: "Horse Details",
        detected: true,
        description: "Detailed horse information including form, trainer, and odds",
        keywords: ["horse", "details", "form", "trainer", "odds", "information"],
        usage: "Click on any horse name → View detailed statistics"
      }
    ]
  },
  "betting": {
    title: "Bet Tracking",
    features: [
      {
        name: "Record Bets",
        detected: true,
        description: "Track your betting history and performance",
        keywords: ["bet", "record", "track", "history", "performance"],
        usage: "Go to Record tab → Add new bet → Track results"
      },
      {
        name: "Statistics",
        detected: true,
        description: "View detailed stats on your betting performance",
        keywords: ["stats", "statistics", "performance", "analysis"],
        usage: "Navigate to Stats tab → View charts and metrics"
      }
    ]
  },
  "navigation": {
    title: "App Navigation",
    features: [
      {
        name: "Bottom Navigation",
        detected: true,
        description: "Main app navigation with Racing, Tracker, Stats, Leagues, and Record",
        keywords: ["navigation", "menu", "tabs", "bottom", "racing", "tracker", "stats", "leagues", "record"],
        usage: "Tap icons at bottom of screen to navigate between sections"
      },
      {
        name: "AI Chat Access",
        detected: true,
        description: "Access AI assistant from user menu",
        keywords: ["ai", "chat", "assistant", "help", "support"],
        usage: "Click user avatar → Select 'AI Chat' from dropdown menu"
      }
    ]
  }
};

// Smart response generator that learns
class SmartResponseGenerator {
  static findBestMatch(question: string) {
    const lowerQuestion = question.toLowerCase();

    // 1. Search comprehensive knowledge base first
    const knowledgeResults = searchKnowledgeBase(question);
    if (knowledgeResults.length > 0) {
      const bestMatch = knowledgeResults[0];
      return {
        title: bestMatch.title,
        content: bestMatch.content,
        source: 'knowledge-base',
        category: bestMatch.category,
        suggestions: knowledgeResults.slice(1, 3).map(item => item.title)
      };
    }

    // 2. Check dynamic knowledge base (learned content)
    for (const [key, doc] of DYNAMIC_KNOWLEDGE_BASE.entries()) {
      if (lowerQuestion.includes(key.toLowerCase()) || 
          doc.keywords?.some(k => lowerQuestion.includes(k))) {
        return { ...doc, source: 'learned' };
      }
    }

    // 3. Check auto-detected features
    for (const [category, data] of Object.entries(AUTO_DOCS)) {
      for (const feature of data.features) {
        if (feature.keywords.some(keyword => lowerQuestion.includes(keyword))) {
          return {
            title: feature.name,
            content: `${feature.description}\n\n**How to use:** ${feature.usage}`,
            source: 'auto-detected',
            category: category
          };
        }
      }
    }

    // 4. Try to generate helpful response from context
    return this.generateContextualResponse(question);
  }

  static generateContextualResponse(question: string) {
    const lowerQuestion = question.toLowerCase();

    // Pattern matching for common question types
    if (lowerQuestion.includes('how') && lowerQuestion.includes('add')) {
      return {
        title: "Adding Items",
        content: "To add items in the Racing Puzzle app, look for buttons with '+' icons or 'Add' text. Most features have an add button in the top-right area.",
        source: 'contextual',
        suggestions: ["How do I add a horse?", "How do I add notes?"]
      };
    }

    if (lowerQuestion.includes('where') || lowerQuestion.includes('find')) {
      return {
        title: "Finding Features",
        content: "Use the bottom navigation to access main sections: Racing, Tracker, Stats, Leagues, and Record. Most actions are available within each section.",
        source: 'contextual',
        suggestions: ["Where is the tracker?", "Where do I add horses?"]
      };
    }

    if (lowerQuestion.includes('delete') || lowerQuestion.includes('remove')) {
      return {
        title: "Removing Items", 
        content: "Look for trash can icons (🗑️) to remove items. Most delete actions require confirmation to prevent accidents.",
        source: 'contextual',
        suggestions: ["How do I remove a horse?", "How do I delete notes?"]
      };
    }

    return {
      title: "Learning from your question",
      content: `I'm learning about "${question}". This appears to be a new area. I'll remember this for future improvements!`,
      source: 'learning',
      confidence: 'low'
    };
  }
}

export default function EnhancedSupportAgent({ onClose }: SupportAgentProps = {}) {
  const [isOpen, setIsOpen] = useState(true); // Always open when component is mounted
  const [messages, setMessages] = useState([
    {
      id: 1,
      type: 'bot',
      content: "Hi! I'm your AI assistant for Racing Puzzle. I learn from our conversations to provide better help. What would you like to know?",
      timestamp: new Date()
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [learningMode, setLearningMode] = useState(true);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const generateResponse = (question: string) => {
    const response = SmartResponseGenerator.findBestMatch(question);

    // Log interaction for learning
    SupportAnalytics.logInteraction(question, !!response, undefined);

    return response;
  };

  const sendMessage = async (message = inputMessage) => {
    if (!message.trim()) return;

    const userMessage = {
      id: Date.now(),
      type: 'user',
      content: message,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsTyping(true);
    setShowSuggestions(false);

    setTimeout(() => {
      const response = generateResponse(message);

      const botMessage = {
        id: Date.now() + 1,
        type: 'bot',
        content: response.content,
        title: response.title,
        source: response.source,
        confidence: response.confidence,
        suggestions: response.suggestions,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, botMessage]);
      setIsTyping(false);
    }, 800 + Math.random() * 800);
  };

  const rateMesage = (messageId: number, helpful: boolean) => {
    setMessages(prev => prev.map(msg => 
      msg.id === messageId 
        ? { ...msg, userRating: helpful }
        : msg
    ));

    // Learn from feedback
    const message = messages.find(m => m.id === messageId);
    if (message && message.type === 'user') {
      const previousUserMessage = messages[messages.indexOf(message) - 1];
      if (previousUserMessage) {
        SupportAnalytics.logInteraction(
          previousUserMessage.content, 
          helpful, 
          helpful ? 5 : 1
        );
      }
    }
  };

  // Dynamic suggestions based on recent unanswered questions
  const getDynamicSuggestions = () => {
    const unanswered = SupportAnalytics.getUnansweredQuestions();
    const base = [
      "How do I track a new horse?",
      "What is the distance slider for?",
      "How do I use quick comments?",
      "What is demo mode?"
    ];

    return [...base, ...unanswered.slice(0, 2)];
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 pb-20 sm:pb-4">
      {/* Enhanced Support Chat Window */}
      <div className="w-full max-w-md h-[70vh] sm:h-[80vh] max-h-[600px] bg-white dark:bg-gray-800 rounded-lg shadow-2xl border border-gray-200 dark:border-gray-700 flex flex-col">
        {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700 bg-blue-600 text-white rounded-t-lg">
            <div className="flex items-center space-x-2">
              <div className="relative">
                <Bot className="h-5 w-5" />
                {learningMode && (
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
                )}
              </div>
              <div>
                <h3 className="font-semibold">AI Racing Assistant</h3>
                <p className="text-xs text-blue-100">
                  {learningMode ? "Learning & improving" : "Ready to help"}
                </p>
              </div>
            </div>
            <button
              onClick={() => onClose?.()}
              className="text-blue-100 hover:text-white transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`flex items-start space-x-2 max-w-[85%] ${message.type === 'user' ? 'flex-row-reverse space-x-reverse' : ''}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    message.type === 'user' ? 'bg-blue-600' : 'bg-gray-200 dark:bg-gray-600'
                  }`}>
                    {message.type === 'user' ? (
                      <User className="h-4 w-4 text-white" />
                    ) : (
                      <Bot className="h-4 w-4 text-gray-600 dark:text-gray-300" />
                    )}
                  </div>
                  <div className={`rounded-lg p-3 ${
                    message.type === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-gray-100'
                  }`}>
                    {message.title && (
                      <div className="font-semibold mb-1 flex items-center">
                        <Book className="h-4 w-4 mr-1" />
                        {message.title}
                        {message.source && (
                          <span className={`ml-2 px-2 py-0.5 text-xs rounded-full ${
                            message.source === 'learned' ? 'bg-green-200 text-green-800' :
                            message.source === 'auto-detected' ? 'bg-blue-200 text-blue-800' :
                            'bg-yellow-200 text-yellow-800'
                          }`}>
                            {message.source}
                          </span>
                        )}
                      </div>
                    )}
                    <div className="text-sm whitespace-pre-line">{message.content}</div>

                    {message.suggestions && (
                      <div className="mt-2 space-y-1">
                        <div className="text-xs opacity-75">Related questions:</div>
                        {message.suggestions.map((suggestion, i) => (
                          <button
                            key={i}
                            onClick={() => sendMessage(suggestion)}
                            className="block text-xs underline hover:no-underline"
                          >
                            {suggestion}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Rating buttons for bot messages */}
                    {message.type === 'bot' && !message.userRating && (
                      <div className="flex items-center space-x-2 mt-2 pt-2 border-t border-gray-200 dark:border-gray-600">
                        <span className="text-xs opacity-75">Helpful?</span>
                        <button
                          onClick={() => rateMesage(message.id, true)}
                          className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200"
                        >
                          👍 Yes
                        </button>
                        <button
                          onClick={() => rateMesage(message.id, false)}
                          className="text-xs px-2 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200"
                        >
                          👎 No
                        </button>
                      </div>
                    )}

                    <div className={`text-xs mt-1 ${
                      message.type === 'user' ? 'text-blue-100' : 'text-gray-500 dark:text-gray-400'
                    }`}>
                      {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {/* Typing indicator */}
            {isTyping && (
              <div className="flex justify-start">
                <div className="flex items-start space-x-2 max-w-[80%]">
                  <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-600 flex items-center justify-center">
                    <Bot className="h-4 w-4 text-gray-600 dark:text-gray-300" />
                  </div>
                  <div className="rounded-lg p-3 bg-gray-100 dark:bg-gray-700">
                    <div className="flex space-x-1 items-center">
                      <Brain className="h-3 w-3 text-blue-500 animate-pulse" />
                      <span className="text-xs text-gray-500">Learning and thinking...</span>
                      <div className="flex space-x-1">
                        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></div>
                        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Dynamic Quick Questions */}
            {showSuggestions && (
              <div className="border-t border-gray-200 dark:border-gray-600 pt-4">
                <div className="text-xs text-gray-500 dark:text-gray-400 mb-2 flex items-center">
                  <Zap className="h-3 w-3 mr-1" />
                  Suggested questions:
                </div>
                <div className="space-y-2">
                  {getDynamicSuggestions().map((question, index) => (
                    <button
                      key={index}
                      onClick={() => sendMessage(question)}
                      className="w-full text-left text-xs p-2 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 rounded hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors"
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input - Fixed at bottom with safe area padding */}
          <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 rounded-b-lg">
            <div className="flex space-x-2">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                placeholder="Ask about features, how-to guides, or anything..."
                className="flex-1 px-3 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-sm min-h-[44px]"
              />
              <button
                onClick={() => sendMessage()}
                disabled={!inputMessage.trim() || isTyping}
                className="px-3 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
            {/* Safe area spacing for mobile devices */}
            <div className="h-safe-area-inset-bottom" />
        </div>
      </div>
    </div>
  );
}