'use client';

import { useState, useRef } from 'react';

interface NaturalLanguageInputProps {
  onSubmit: (input: string) => Promise<void>;
}

export default function NaturalLanguageInput({ onSubmit }: NaturalLanguageInputProps) {
  const [input, setInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isProcessing) return;

    const userInput = input.trim();
    setInput('');
    setIsProcessing(true);

    try {
      await onSubmit(userInput);
    } catch (error) {
      console.error('Error processing input:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  const suggestions = [
    "Add user authentication flow",
    "Fix mobile app crash on startup", 
    "Document the payment API",
    "Create user profile page",
    "Add dark mode toggle",
    "Implement real-time notifications"
  ];

  return (
    <div className="bg-gray-800 border border-gray-700 rounded-lg shadow-lg p-4 min-w-[24rem] max-w-2xl">
      <form onSubmit={handleSubmit} className="flex gap-3">
        <div className="flex-1">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Describe what you want to build..."
            className="w-full p-3 text-sm border border-gray-600 bg-gray-700 text-white rounded-lg placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            disabled={isProcessing}
          />
        </div>
        
        <button
          type="submit"
          disabled={!input.trim() || isProcessing}
          className="px-4 py-3 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
        >
          {isProcessing ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>Creating...</span>
            </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/>
              </svg>
              <span>Create</span>
            </>
          )}
        </button>
      </form>
      
      {/* Quick Suggestions */}
      {!input && (
        <div className="mt-3 pt-3 border-t border-gray-700">
          <p className="text-xs text-gray-400 mb-2">Try these examples:</p>
          <div className="flex flex-wrap gap-2">
            {suggestions.slice(0, 3).map((suggestion, index) => (
              <button
                key={index}
                onClick={() => setInput(suggestion)}
                className="text-xs bg-gray-700 text-gray-300 px-3 py-1 rounded hover:bg-gray-600 transition-colors"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      )}
      
      {/* Keyboard Shortcuts */}
      <div className="mt-2 text-xs text-gray-500 text-center">
        Press <kbd className="bg-gray-700 px-1 rounded">Enter</kbd> to create • 
        <kbd className="bg-gray-700 px-1 rounded ml-1">O</kbd> organize by type • 
        <kbd className="bg-gray-700 px-1 rounded ml-1">P</kbd> organize by priority
      </div>
    </div>
  );
}
