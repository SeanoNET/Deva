'use client';

import { memo, useState, useEffect } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import { IssueNode, useWorkspaceStore } from '../store/workspaceStore';
import LabelDropdown from './LabelDropdown';

// Work type colors
const workTypeColors = {
  bug: 'bg-red-500',
  feature: 'bg-green-500', 
  docs: 'bg-purple-500',
  test: 'bg-yellow-500',
  infrastructure: 'bg-indigo-500',
  research: 'bg-pink-500',
};

// Priority colors
const priorityColors = {
  low: 'border-gray-500',
  medium: 'border-blue-500',
  high: 'border-orange-500',
  critical: 'border-red-500',
};

// Status colors
const statusColors = {
  draft: 'bg-gray-600',
  ready: 'bg-blue-600',
  in_progress: 'bg-yellow-600',
  completed: 'bg-green-600',
};

interface IssueCardProps extends NodeProps<IssueNode['data']> {
  data: IssueNode['data'];
}

function IssueCard({ data, selected }: IssueCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(data.title);
  const [showLabelDropdown, setShowLabelDropdown] = useState(false);
  const { 
    updateNode, 
    toggleNodeSelection, 
    availableLabels, 
    labelsLoading, 
    fetchLabels, 
    createLabel 
  } = useWorkspaceStore();

  // Fetch labels on mount
  useEffect(() => {
    if (availableLabels.length === 0 && !labelsLoading) {
      fetchLabels();
    }
  }, [availableLabels.length, labelsLoading, fetchLabels]);

  const handleTitleSubmit = () => {
    if (editTitle.trim()) {
      updateNode(data.id, { title: editTitle.trim() });
    }
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleTitleSubmit();
    } else if (e.key === 'Escape') {
      setEditTitle(data.title);
      setIsEditing(false);
    }
  };

  const handleDoubleClick = () => {
    setIsEditing(true);
  };

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleNodeSelection(data.id);
  };

  const handleLabelsChange = (newLabels: string[]) => {
    updateNode(data.id, { labels: newLabels });
    setShowLabelDropdown(false);
  };

  const handleCreateLabel = async (name: string) => {
    await createLabel(name);
  };

  const handleToggleLabelDropdown = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowLabelDropdown(!showLabelDropdown);
  };

  // Close dropdown when clicking elsewhere on the card
  useEffect(() => {
    if (showLabelDropdown) {
      const handleCardClick = () => {
        setShowLabelDropdown(false);
      };
      
      // Close when card loses focus
      const timeoutId = setTimeout(() => {
        document.addEventListener('click', handleCardClick);
      }, 100);

      return () => {
        clearTimeout(timeoutId);
        document.removeEventListener('click', handleCardClick);
      };
    }
  }, [showLabelDropdown]);

  const workTypeColor = workTypeColors[data.workType] || 'bg-gray-500';
  const priorityColor = priorityColors[data.priority] || 'border-gray-500';
  const statusColor = statusColors[data.status] || 'bg-gray-600';

  return (
    <div
      className={`
        relative bg-gray-800 border-2 rounded-lg shadow-lg min-w-[16rem] max-w-[20rem]
        ${selected ? 'border-blue-400 shadow-blue-400/20' : priorityColor}
        ${data.aiGenerated ? 'ring-2 ring-purple-400/50' : ''}
        hover:shadow-lg transition-all cursor-pointer
      `}
      onClick={handleClick}
    >
      {/* Connection Handles */}
      <Handle
        type="target"
        position={Position.Top}
        className="w-3 h-3 bg-gray-600 border-2 border-gray-400"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        className="w-3 h-3 bg-gray-600 border-2 border-gray-400"
      />
      
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-gray-700">
        <div className="flex items-center gap-2">
          <div className={`w-3 h-3 rounded-full ${workTypeColor}`} title={data.workType} />
          <span className="text-xs text-gray-400 uppercase font-medium">
            {data.workType}
          </span>
          {data.estimatedPoints && (
            <span className="text-xs bg-gray-700 text-gray-300 px-2 py-1 rounded">
              {data.estimatedPoints}pt
            </span>
          )}
        </div>
        
        <div className="flex items-center gap-2">
          {data.aiGenerated && (
            <div className="w-2 h-2 bg-purple-400 rounded-full" title="AI Generated" />
          )}
          <div className={`w-2 h-2 rounded-full ${statusColor}`} title={data.status} />
        </div>
      </div>
      
      {/* Content */}
      <div className="p-3">
        {/* Title */}
        {isEditing ? (
          <input
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            onBlur={handleTitleSubmit}
            onKeyDown={handleKeyDown}
            className="w-full bg-transparent text-white font-medium text-sm border border-gray-600 rounded px-2 py-1 focus:outline-none focus:border-blue-400"
            autoFocus
          />
        ) : (
          <h3
            className="font-medium text-white text-sm leading-5 cursor-text"
            onDoubleClick={handleDoubleClick}
          >
            {data.title}
          </h3>
        )}
        
        {/* Description */}
        {data.description && (
          <p className="text-xs text-gray-400 mt-2 line-clamp-2">
            {data.description}
          </p>
        )}
        
        {/* Assignee */}
        {data.assignee && (
          <div className="flex items-center gap-2 mt-2">
            <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center text-xs text-white font-medium">
              {data.assignee.charAt(0).toUpperCase()}
            </div>
            <span className="text-xs text-gray-400">{data.assignee}</span>
          </div>
        )}
        
        {/* Labels */}
        <div className="mt-2 relative">
          {showLabelDropdown ? (
            <LabelDropdown
              selectedLabels={data.labels || []}
              availableLabels={availableLabels}
              onLabelsChange={handleLabelsChange}
              onCreateLabel={handleCreateLabel}
              isLoading={labelsLoading}
              placeholder="Add labels..."
            />
          ) : (
            <div className="flex flex-wrap items-center gap-1">
              {data.labels && data.labels.length > 0 && (
                <>
                  {data.labels.slice(0, 3).map((label, index) => {
                    const labelOption = availableLabels.find(l => l.name === label);
                    return (
                      <span
                        key={index}
                        className="text-xs bg-gray-700 text-gray-300 px-2 py-1 rounded"
                        style={labelOption?.color ? { backgroundColor: labelOption.color } : {}}
                      >
                        {label}
                      </span>
                    );
                  })}
                  {data.labels.length > 3 && (
                    <span className="text-xs text-gray-500">+{data.labels.length - 3}</span>
                  )}
                </>
              )}
              <button
                onClick={handleToggleLabelDropdown}
                className="text-xs text-gray-400 hover:text-white px-2 py-1 rounded hover:bg-gray-700 transition-colors"
                title="Manage labels"
              >
                {data.labels && data.labels.length > 0 ? '✏️' : '🏷️'}
              </button>
            </div>
          )}
        </div>
        
        {/* AI Confidence */}
        {data.confidence !== undefined && data.aiGenerated && (
          <div className="flex items-center gap-2 mt-2">
            <span className="text-xs text-gray-500">Confidence:</span>
            <div className="flex-1 bg-gray-700 rounded-full h-1">
              <div
                className="bg-purple-400 h-1 rounded-full transition-all"
                style={{ width: `${data.confidence * 100}%` }}
              />
            </div>
            <span className="text-xs text-gray-400">{Math.round(data.confidence * 100)}%</span>
          </div>
        )}
      </div>
      
      {/* Quick Actions */}
      <div className="flex items-center justify-between p-2 border-t border-gray-700 bg-gray-700">
        <div className="flex items-center gap-1">
          <button
            className="p-1 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors"
            title="Edit"
            onClick={(e) => {
              e.stopPropagation();
              setIsEditing(true);
            }}
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </button>
          
          <button
            className="p-1 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors"
            title="Duplicate"
            onClick={(e) => {
              e.stopPropagation();
              useWorkspaceStore.getState().duplicateNode(data.id);
            }}
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          </button>
        </div>
        
        <div className="flex items-center gap-1">
          <button
            className={`px-2 py-1 text-xs rounded transition-colors ${
              data.status === 'ready' 
                ? 'bg-green-600 text-white' 
                : 'bg-gray-600 text-gray-300 hover:bg-gray-500'
            }`}
            onClick={(e) => {
              e.stopPropagation();
              const newStatus = data.status === 'ready' ? 'draft' : 'ready';
              updateNode(data.id, { status: newStatus });
            }}
          >
            {data.status === 'ready' ? 'Ready' : 'Draft'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default memo(IssueCard);
