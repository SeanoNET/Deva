'use client';

import { useCallback, useRef, useEffect, useMemo } from 'react';
import ReactFlow, {
  ReactFlowProvider,
  Background,
  Controls,
  MiniMap,
  useReactFlow,
  NodeTypes,
  ConnectionMode,
  Panel,
} from 'reactflow';
import 'reactflow/dist/style.css';

import { useWorkspaceStore } from '../store/workspaceStore';
import IssueCard from './IssueCard';
import ContextMenu from './ContextMenu';
import NaturalLanguageInput from './NaturalLanguageInput';

// Define custom node types
const nodeTypes: NodeTypes = {
  issueCard: IssueCard,
};

function WorkspaceCanvasInner() {
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const {
    nodes,
    edges,
    selectedNodes,
    onNodesChange,
    onEdgesChange,
    onConnect,
    setSelectedNodes,
    clearSelection,
    processNaturalLanguage,
  } = useWorkspaceStore();
  
  // Sync ReactFlow selection with store selection
  const nodesWithSelection = useMemo(() => 
    nodes.map(node => ({
      ...node,
      selected: selectedNodes.includes(node.id)
    })), [nodes, selectedNodes]
  );
  
  const { project, setViewport } = useReactFlow();

  // Handle node selection
  const onSelectionChange = useCallback(
    ({ nodes }: { nodes: any[] }) => {
      const selectedIds = nodes.map((node) => node.id);
      setSelectedNodes(selectedIds);
    },
    [setSelectedNodes]
  );

  // Handle pane click (clear selection)
  const onPaneClick = useCallback(() => {
    clearSelection();
  }, [clearSelection]);

  // Handle natural language input
  const handleNaturalLanguageInput = useCallback(
    async (input: string) => {
      await processNaturalLanguage(input);
    },
    [processNaturalLanguage]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Check if user is typing in an input field
      const target = event.target as HTMLElement;
      const isTypingInField = target.tagName === 'INPUT' || 
                             target.tagName === 'TEXTAREA' || 
                             target.contentEditable === 'true' ||
                             target.isContentEditable ||
                             // Also check for any element with an input role
                             target.getAttribute('role') === 'textbox' ||
                             // Check if it's a search input or any input-like class
                             target.className.includes('input') ||
                             // Check if parent is a form element
                             target.closest('form') !== null;
      
      // If typing in a field, don't trigger shortcuts
      if (isTypingInField) {
        return; // Let all browser shortcuts work natively in input fields
      }
      
      // Delete selected nodes
      if ((event.key === 'Delete' || event.key === 'Backspace') && selectedNodes.length > 0) {
        selectedNodes.forEach((nodeId) => {
          useWorkspaceStore.getState().deleteNode(nodeId);
        });
        event.preventDefault();
      }
      
      // Duplicate selected nodes (Cmd/Ctrl + D)
      if ((event.metaKey || event.ctrlKey) && event.key === 'd' && selectedNodes.length > 0) {
        selectedNodes.forEach((nodeId) => {
          useWorkspaceStore.getState().duplicateNode(nodeId);
        });
        event.preventDefault();
      }
      
      // Select all (Cmd/Ctrl + A) - only when not in input field
      if ((event.metaKey || event.ctrlKey) && event.key === 'a') {
        setSelectedNodes(nodes.map((node) => node.id));
        event.preventDefault();
      }
      
      // Organize by work type (O)
      if (event.key === 'o' && !event.metaKey && !event.ctrlKey) {
        useWorkspaceStore.getState().organizeByWorkType();
        event.preventDefault();
      }
      
      // Organize by priority (P)
      if (event.key === 'p' && !event.metaKey && !event.ctrlKey) {
        useWorkspaceStore.getState().organizeByPriority();
        event.preventDefault();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedNodes, nodes, setSelectedNodes]);

  return (
    <div className="h-full w-full" ref={reactFlowWrapper}>
      <ReactFlow
        nodes={nodesWithSelection}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onSelectionChange={onSelectionChange}
        onPaneClick={onPaneClick}
        nodeTypes={nodeTypes}
        connectionMode={ConnectionMode.Loose}
        fitView
        snapToGrid
        snapGrid={[16, 16]}
        defaultEdgeOptions={{
          style: { strokeWidth: 2, stroke: '#374151' },
          type: 'smoothstep',
        }}
        className="bg-gray-900"
      >
        <Background 
          color="#374151" 
          gap={16} 
          size={1}
        />
        
        <Controls 
          className="bg-gray-800 border border-gray-700 text-white [&>button]:bg-gray-800 [&>button]:border-gray-700 [&>button]:text-white [&>button:hover]:bg-gray-700"
        />
        
        <MiniMap 
          className="bg-gray-800 border border-gray-700"
          nodeColor={(node) => {
            switch (node.data?.workType) {
              case 'bug': return '#EF4444';
              case 'feature': return '#10B981';
              case 'docs': return '#8B5CF6';
              case 'test': return '#F59E0B';
              case 'infrastructure': return '#6366F1';
              case 'research': return '#EC4899';
              default: return '#6B7280';
            }
          }}
          maskColor="rgba(0, 0, 0, 0.7)"
        />
        
        {/* Natural Language Input Panel */}
        <Panel position="bottom-center">
          <NaturalLanguageInput onSubmit={handleNaturalLanguageInput} />
        </Panel>
        
        {/* Selection Info Panel */}
        {selectedNodes.length > 0 && (
          <Panel position="top-right">
            <div className="bg-gray-800 border border-gray-700 rounded-lg p-3 text-white text-sm">
              <div className="flex items-center justify-between gap-3">
                <span>{selectedNodes.length} selected</span>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      const store = useWorkspaceStore.getState();
                      store.syncToLinear(selectedNodes);
                    }}
                    className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors text-xs"
                  >
                    Sync to Linear
                  </button>
                  <button
                    onClick={() => {
                      selectedNodes.forEach((nodeId) => {
                        useWorkspaceStore.getState().deleteNode(nodeId);
                      });
                    }}
                    className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 transition-colors text-xs"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          </Panel>
        )}
        
        {/* Empty State */}
        {nodes.length === 0 && (
          <Panel position="top-center">
            <div className="text-center max-w-md p-8 bg-gray-800 border border-gray-700 rounded-lg">
              <div className="w-16 h-16 bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"/>
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Start Creating Issues</h3>
              <p className="text-gray-400 mb-4 text-sm">
                Use natural language to describe what you want to build, or choose a template from the sidebar.
              </p>
              <div className="space-y-2 text-xs text-gray-500">
                <p>💡 Try: &ldquo;Add user authentication&rdquo;</p>
                <p>🐛 Try: &ldquo;Fix mobile login crash&rdquo;</p>
                <p>📚 Try: &ldquo;Document the API endpoints&rdquo;</p>
              </div>
            </div>
          </Panel>
        )}
      </ReactFlow>
      
      <ContextMenu />
    </div>
  );
}

export default function WorkspaceCanvas() {
  return (
    <ReactFlowProvider>
      <WorkspaceCanvasInner />
    </ReactFlowProvider>
  );
}