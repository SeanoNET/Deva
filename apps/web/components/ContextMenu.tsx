'use client';

import { useState, useEffect } from 'react';
import { useWorkspaceStore } from '../store/workspaceStore';

interface ContextMenuProps {}

export default function ContextMenu({}: ContextMenuProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [targetNodeId, setTargetNodeId] = useState<string | null>(null);
  
  const { 
    selectedNodes, 
    nodes,
    deleteNode, 
    duplicateNode, 
    updateNode,
    organizeByWorkType,
    organizeByPriority,
    syncToLinear 
  } = useWorkspaceStore();

  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      // Check if right-clicking on a node
      const target = e.target as HTMLElement;
      const nodeElement = target.closest('[data-id]');
      
      if (nodeElement) {
        e.preventDefault();
        const nodeId = nodeElement.getAttribute('data-id');
        setTargetNodeId(nodeId);
        setPosition({ x: e.clientX, y: e.clientY });
        setIsVisible(true);
      }
    };

    const handleClick = () => {
      setIsVisible(false);
      setTargetNodeId(null);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsVisible(false);
        setTargetNodeId(null);
      }
    };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('click', handleClick);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('click', handleClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  if (!isVisible) return null;

  const targetNode = targetNodeId ? nodes.find(n => n.id === targetNodeId) : null;
  const hasSelection = selectedNodes.length > 0;
  const isTargetSelected = targetNodeId ? selectedNodes.includes(targetNodeId) : false;

  const menuItems = [
    // Single node actions
    ...(targetNode && !hasSelection ? [
      {
        label: 'Edit Title',
        icon: '✏️',
        action: () => {
          // Trigger edit mode - this would need to be handled by the IssueCard component
          console.log('Edit node:', targetNodeId);
        }
      },
      {
        label: 'Duplicate',
        icon: '📋',
        action: () => targetNodeId && duplicateNode(targetNodeId)
      },
      {
        label: 'Delete',
        icon: '🗑️',
        action: () => targetNodeId && deleteNode(targetNodeId),
        destructive: true
      },
      { type: 'separator' },
      {
        label: 'Mark as Ready',
        icon: '✅',
        action: () => targetNodeId && updateNode(targetNodeId, { status: 'ready' }),
        disabled: targetNode.data.status === 'ready'
      },
      {
        label: 'Mark as Draft',
        icon: '📝',
        action: () => targetNodeId && updateNode(targetNodeId, { status: 'draft' }),
        disabled: targetNode.data.status === 'draft'
      },
      { type: 'separator' },
    ] : []),
    
    // Multi-selection actions
    ...(hasSelection ? [
      {
        label: `Delete ${selectedNodes.length} items`,
        icon: '🗑️',
        action: () => {
          selectedNodes.forEach(nodeId => deleteNode(nodeId));
        },
        destructive: true
      },
      {
        label: `Duplicate ${selectedNodes.length} items`, 
        icon: '📋',
        action: () => {
          selectedNodes.forEach(nodeId => duplicateNode(nodeId));
        }
      },
      {
        label: 'Sync to Linear',
        icon: '🔄',
        action: () => syncToLinear(selectedNodes)
      },
      { type: 'separator' },
      {
        label: 'Mark all as Ready',
        icon: '✅',
        action: () => {
          selectedNodes.forEach(nodeId => 
            updateNode(nodeId, { status: 'ready' })
          );
        }
      },
      {
        label: 'Mark all as Draft',
        icon: '📝', 
        action: () => {
          selectedNodes.forEach(nodeId => 
            updateNode(nodeId, { status: 'draft' })
          );
        }
      },
      { type: 'separator' },
    ] : []),
    
    // Organization actions (always available)
    {
      label: 'Organize by Work Type',
      icon: '🏷️',
      action: organizeByWorkType
    },
    {
      label: 'Organize by Priority',
      icon: '📊',
      action: organizeByPriority
    },
    
    // Priority actions (for single node or selection)
    ...(targetNode || hasSelection ? [
      { type: 'separator' },
      {
        label: 'Set Priority',
        icon: '🚨',
        submenu: [
          {
            label: 'Critical',
            action: () => {
              const nodesToUpdate = hasSelection ? selectedNodes : targetNodeId ? [targetNodeId] : [];
              nodesToUpdate.forEach(nodeId => updateNode(nodeId, { priority: 'critical' }));
            }
          },
          {
            label: 'High',
            action: () => {
              const nodesToUpdate = hasSelection ? selectedNodes : targetNodeId ? [targetNodeId] : [];
              nodesToUpdate.forEach(nodeId => updateNode(nodeId, { priority: 'high' }));
            }
          },
          {
            label: 'Medium',
            action: () => {
              const nodesToUpdate = hasSelection ? selectedNodes : targetNodeId ? [targetNodeId] : [];
              nodesToUpdate.forEach(nodeId => updateNode(nodeId, { priority: 'medium' }));
            }
          },
          {
            label: 'Low',
            action: () => {
              const nodesToUpdate = hasSelection ? selectedNodes : targetNodeId ? [targetNodeId] : [];
              nodesToUpdate.forEach(nodeId => updateNode(nodeId, { priority: 'low' }));
            }
          }
        ]
      }
    ] : [])
  ];

  return (
    <div
      className="fixed z-50 bg-gray-800 border border-gray-700 rounded-lg shadow-lg py-2 min-w-[12rem]"
      style={{ 
        left: position.x, 
        top: position.y,
        transform: 'translate(0, 0)' 
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {menuItems.map((item, index) => {
        if (item.type === 'separator') {
          return <div key={index} className="my-1 border-t border-gray-700" />;
        }

        if (item.submenu) {
          return (
            <div key={index} className="relative group">
              <button
                className="w-full px-4 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center justify-between transition-colors"
                disabled={item.disabled}
              >
                <span className="flex items-center gap-2">
                  <span>{item.icon}</span>
                  <span>{item.label}</span>
                </span>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                </svg>
              </button>
              
              {/* Submenu */}
              <div className="absolute left-full top-0 ml-1 bg-gray-800 border border-gray-700 rounded-lg shadow-lg py-2 min-w-[8rem] opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
                {item.submenu.map((subItem, subIndex) => (
                  <button
                    key={subIndex}
                    onClick={() => {
                      if (subItem.action) {
                        subItem.action();
                      }
                      setIsVisible(false);
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-white hover:bg-gray-700 transition-colors"
                  >
                    {subItem.label}
                  </button>
                ))}
              </div>
            </div>
          );
        }

        return (
          <button
            key={index}
            onClick={() => {
              if (item.action) {
                item.action();
              }
              setIsVisible(false);
            }}
            disabled={item.disabled}
            className={`
              w-full px-4 py-2 text-left text-sm transition-colors flex items-center gap-2
              ${item.destructive 
                ? 'text-red-400 hover:bg-red-900/50' 
                : 'text-white hover:bg-gray-700'
              }
              ${item.disabled ? 'opacity-50 cursor-not-allowed' : ''}
            `}
          >
            <span>{item.icon}</span>
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}
