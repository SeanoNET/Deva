'use client';

import { useState } from 'react';
import { useWorkspaceStore } from '../store/workspaceStore';

export default function AgentPanel() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [selectedContext, setSelectedContext] = useState<string>('');
  
  const { 
    agents, 
    activeAgent, 
    agentSuggestions, 
    selectedNodes,
    nodes,
    setActiveAgent, 
    clearAISuggestions,
    showAgentPanel,
    toggleAgentPanel
  } = useWorkspaceStore();

  if (!showAgentPanel) return null;

  const selectedNodesData = nodes.filter(node => selectedNodes.includes(node.id));
  const activeAgentData = agents.find(agent => agent.id === activeAgent);

  const handleAgentSelect = (agentId: string) => {
    setActiveAgent(agentId === activeAgent ? null : agentId);
    if (agentId !== activeAgent) {
      clearAISuggestions();
      setSelectedContext('');
    }
  };

  const getContextualPrompt = () => {
    if (!activeAgentData || selectedNodes.length === 0) return '';
    
    switch (activeAgentData.type) {
      case 'story-architect':
        return selectedNodes.length === 1 
          ? 'Break down this feature into detailed user stories'
          : 'Analyze these items and suggest story relationships';
          
      case 'bug-detective':
        return selectedNodes.length === 1
          ? 'Analyze this issue and suggest root cause investigation'
          : 'Look for patterns across these bugs';
          
      case 'tech-spec-writer':
        return 'Generate technical specifications for implementation';
        
      case 'dependency-mapper':
        return 'Identify dependencies and relationships between these items';
        
      case 'sprint-planner':
        return 'Optimize these items for sprint planning';
        
      default:
        return 'Analyze the selected items';
    }
  };

  return (
    <div className={`bg-gray-800 border-l border-gray-700 transition-all ${isCollapsed ? 'w-12' : 'w-80'}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-700">
        {!isCollapsed && (
          <>
            <h2 className="font-semibold text-white">AI Agents</h2>
            <div className="flex gap-1">
              <button
                onClick={() => setIsCollapsed(true)}
                className="p-1 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors"
                title="Collapse panel"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                </svg>
              </button>
              <button
                onClick={toggleAgentPanel}
                className="p-1 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors"
                title="Close panel"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </>
        )}
        {isCollapsed && (
          <button
            onClick={() => setIsCollapsed(false)}
            className="p-1 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors mx-auto"
            title="Expand panel"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
        )}
      </div>

      {!isCollapsed && (
        <div className="flex flex-col h-full">
          {/* Context Information */}
          {selectedNodes.length > 0 && (
            <div className="p-4 border-b border-gray-700 bg-gray-700">
              <div className="text-sm text-gray-400 mb-2">
                Selected: {selectedNodes.length} item{selectedNodes.length > 1 ? 's' : ''}
              </div>
              <div className="space-y-1">
                {selectedNodesData.slice(0, 3).map(node => (
                  <div key={node.id} className="text-xs text-gray-300 truncate flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${
                      node.data.workType === 'bug' ? 'bg-red-500' :
                      node.data.workType === 'feature' ? 'bg-green-500' :
                      node.data.workType === 'docs' ? 'bg-purple-500' :
                      node.data.workType === 'test' ? 'bg-yellow-500' :
                      node.data.workType === 'infrastructure' ? 'bg-indigo-500' :
                      'bg-pink-500'
                    }`} />
                    {node.data.title}
                  </div>
                ))}
                {selectedNodesData.length > 3 && (
                  <div className="text-xs text-gray-500">
                    +{selectedNodesData.length - 3} more
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Agent Selection */}
          <div className="p-4 border-b border-gray-700">
            <div className="space-y-2">
              {agents.map(agent => (
                <button
                  key={agent.id}
                  onClick={() => handleAgentSelect(agent.id)}
                  className={`
                    w-full p-3 rounded-lg text-left transition-all border
                    ${activeAgent === agent.id 
                      ? 'bg-blue-600 border-blue-500 text-white' 
                      : 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600 hover:border-gray-500'
                    }
                  `}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                      activeAgent === agent.id ? 'bg-blue-700' : 'bg-gray-600'
                    }`}>
                      {agent.type === 'story-architect' && '📋'}
                      {agent.type === 'bug-detective' && '🔍'}
                      {agent.type === 'tech-spec-writer' && '📝'}
                      {agent.type === 'dependency-mapper' && '🔗'}
                      {agent.type === 'sprint-planner' && '📅'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm">{agent.name}</div>
                      <div className={`text-xs ${activeAgent === agent.id ? 'text-blue-200' : 'text-gray-500'}`}>
                        {agent.description}
                      </div>
                    </div>
                    {activeAgent === agent.id && (
                      <div className="w-2 h-2 bg-green-400 rounded-full" />
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Active Agent Interface */}
          {activeAgent && (
            <div className="flex-1 flex flex-col">
              {/* Contextual Input */}
              <div className="p-4 border-b border-gray-700">
                <div className="mb-3">
                  <label className="text-sm text-gray-400 block mb-2">
                    {activeAgentData?.name} Analysis
                  </label>
                  {selectedNodes.length > 0 ? (
                    <div className="text-xs text-green-400 bg-green-900/30 px-2 py-1 rounded mb-2">
                      Context: {selectedNodes.length} selected item{selectedNodes.length > 1 ? 's' : ''}
                    </div>
                  ) : (
                    <div className="text-xs text-yellow-400 bg-yellow-900/30 px-2 py-1 rounded mb-2">
                      Select items on canvas for contextual analysis
                    </div>
                  )}
                </div>
                
                <textarea
                  value={selectedContext}
                  onChange={(e) => setSelectedContext(e.target.value)}
                  placeholder={getContextualPrompt()}
                  className="w-full h-20 p-2 text-sm border border-gray-600 bg-gray-700 text-white rounded placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                />
                
                <button
                  className="w-full mt-2 py-2 px-3 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 transition-colors disabled:opacity-50"
                  disabled={!selectedContext.trim() && selectedNodes.length === 0}
                  onClick={async () => {
                    // This would trigger the AI agent analysis
                    const prompt = selectedContext || getContextualPrompt();
                    console.log(`${activeAgentData?.name} analyzing:`, { prompt, selectedNodes });
                    // TODO: Implement AI agent API call
                  }}
                >
                  Analyze with {activeAgentData?.name}
                </button>
              </div>

              {/* Suggestions/Results */}
              <div className="flex-1 p-4">
                {agentSuggestions.length > 0 ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-medium text-white">Suggestions</h3>
                      <button
                        onClick={clearAISuggestions}
                        className="text-xs text-gray-400 hover:text-white"
                      >
                        Clear
                      </button>
                    </div>
                    {agentSuggestions.map((suggestion, index) => (
                      <div key={index} className="bg-gray-700 rounded p-3">
                        <div className="text-sm text-white">{suggestion.title}</div>
                        <div className="text-xs text-gray-400 mt-1">{suggestion.description}</div>
                        {suggestion.actions && (
                          <div className="flex gap-2 mt-2">
                            {suggestion.actions.map((action: any, actionIndex: number) => (
                              <button
                                key={actionIndex}
                                onClick={action.handler}
                                className="px-2 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                              >
                                {action.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : activeAgent ? (
                  <div className="text-center text-gray-500 py-8">
                    <div className="w-12 h-12 bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-3">
                      {activeAgentData?.type === 'story-architect' && '📋'}
                      {activeAgentData?.type === 'bug-detective' && '🔍'}
                      {activeAgentData?.type === 'tech-spec-writer' && '📝'}
                      {activeAgentData?.type === 'dependency-mapper' && '🔗'}
                      {activeAgentData?.type === 'sprint-planner' && '📅'}
                    </div>
                    <p className="text-sm">{activeAgentData?.name} is ready</p>
                    <p className="text-xs text-gray-600 mt-1">
                      Select items and provide context for analysis
                    </p>
                  </div>
                ) : null}
              </div>
            </div>
          )}

          {/* Empty State */}
          {!activeAgent && (
            <div className="flex-1 flex items-center justify-center p-8">
              <div className="text-center text-gray-500">
                <div className="w-16 h-16 bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
                <p className="text-sm">Choose an AI agent to get started</p>
                <p className="text-xs text-gray-600 mt-1">
                  Each agent specializes in different aspects of issue management
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
