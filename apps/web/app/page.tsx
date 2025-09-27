'use client';

import { useEffect, useState } from 'react';
import WorkspaceCanvas from '../components/WorkspaceCanvas';
import AgentPanel from '../components/AgentPanel';
import TemplateLibrary from '../components/TemplateLibrary';
import { useWorkspaceStore } from '../store/workspaceStore';

export default function Home() {
  const [isLinearConnected, setIsLinearConnected] = useState(false);
  const [aiAvailable, setAiAvailable] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { initializeWorkspace } = useWorkspaceStore();
  
  useEffect(() => {
    // Check for existing session
    const checkSession = async () => {
      try {
        const response = await fetch('/api/auth/session');
        const data = await response.json();
        
        if (data.authenticated) {
          setIsLinearConnected(true);
          initializeWorkspace();
        }
      } catch (err) {
        console.error('Error checking session:', err);
      }
    };
    
    // Check for Linear auth status from URL params
    const params = new URLSearchParams(window.location.search);
    if (params.get('auth') === 'success') {
      setIsLinearConnected(true);
      initializeWorkspace();
      // Clean up URL
      window.history.replaceState({}, '', '/');
    } else {
      // Check for existing session
      checkSession();
    }
    
    // Check AI provider health (Claude CLI)
    const checkAI = async () => {
      try {
        const res = await fetch('/api/ai/health');
        if (!res.ok) throw new Error('health failed');
        const json = await res.json();
        setAiAvailable(!!json.available);
      } catch (e) {
        setAiAvailable(false);
      }
    };
    checkAI();

    // Check for errors
    const errorParam = params.get('error');
    if (errorParam) {
      if (errorParam === 'oauth_not_configured') {
        setError('Please configure your Linear OAuth credentials in .env.local');
      } else {
        setError('Authentication failed. Please try again.');
      }
      // Clean up URL after showing error
      setTimeout(() => {
        window.history.replaceState({}, '', '/');
        setError(null);
      }, 5000);
    }
  }, [initializeWorkspace]);

  const connectLinear = () => {
    window.location.href = '/api/auth/linear';
  };

  const handleLogout = async () => {
    try {
      const response = await fetch('/api/auth/session', {
        method: 'DELETE',
      });
      
      if (response.ok) {
        setIsLinearConnected(false);
        // Reset workspace state
        useWorkspaceStore.getState().reset();
        window.location.reload();
      }
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  if (!isLinearConnected) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-900">
        <div className="max-w-md w-full p-8 bg-gray-800 rounded-lg shadow-lg border border-gray-700">
          <h1 className="text-3xl font-bold text-center mb-2 text-white">Welcome to Deva</h1>
          <p className="text-gray-300 text-center mb-8">
            Your intelligent development assistant for Linear
          </p>
          
          <div className="space-y-4">
            {error && (
              <div className="p-3 bg-red-900/50 border border-red-700 rounded-lg">
                <p className="text-sm text-red-200">{error}</p>
              </div>
            )}
            
            <p className="text-sm text-gray-300">
              Connect your Linear account to get started. Deva will help you transform
              natural language into structured work items.
            </p>
            
            <button
              onClick={connectLinear}
              className="w-full py-3 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
              disabled={!!error}
            >
              Connect Linear Account
            </button>
            
            <p className="text-xs text-gray-400 text-center">
              You&apos;ll be redirected to Linear to authorize Deva
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-gray-900">
      <header className="bg-gray-800 border-b border-gray-700 px-6 py-4 z-50">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-white">Deva</h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-300">
              Connected to Linear
            </span>
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            {aiAvailable !== null && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-300">
                  {aiAvailable ? 'Claude Connected' : 'Claude Not Connected'}
                </span>
                <div className={`w-2 h-2 rounded-full ${aiAvailable ? 'bg-green-500' : 'bg-yellow-400'}`}></div>
              </div>
            )}
            <button
              onClick={handleLogout}
              className="px-3 py-1 text-sm bg-gray-700 text-gray-300 rounded hover:bg-gray-600 transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </header>
      {!aiAvailable && aiAvailable !== null && (
        <div className="bg-yellow-800 border-b border-yellow-700 px-6 py-2">
          <div className="text-sm text-yellow-100">
            AI fallback active. Install and login to Claude CLI for best results:
            <code className="ml-2 bg-yellow-700 px-2 py-0.5 rounded">npm i -g @anthropic-ai/claude-code</code>
            <code className="ml-2 bg-yellow-700 px-2 py-0.5 rounded">claude login</code>
          </div>
        </div>
      )}
      
      <main className="flex-1 flex">
        {/* Template Library - Left Sidebar */}
        <TemplateLibrary />
        
        {/* Main Workspace Canvas */}
        <div className="flex-1 relative">
          <WorkspaceCanvas />
        </div>
        
        {/* AI Agent Panel - Right Sidebar */}
        <AgentPanel />
      </main>
    </div>
  );
}
