import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { Node, Edge, Connection, addEdge, NodeChange, EdgeChange, applyNodeChanges, applyEdgeChanges } from 'reactflow';

export interface IssueNode extends Node {
  data: {
    id: string;
    title: string;
    description?: string;
    workType: 'bug' | 'feature' | 'docs' | 'test' | 'infrastructure' | 'research';
    priority: 'low' | 'medium' | 'high' | 'critical';
    status: 'draft' | 'ready' | 'in_progress' | 'completed';
    assignee?: string;
    teamId?: string;
    labels: string[];
    linkedIssues?: string[];
    confidence?: number;
    aiGenerated?: boolean;
    isTemplate?: boolean;
    estimatedPoints?: number;
    dependencies?: string[];
  };
}

export interface WorkspaceTemplate {
  id: string;
  name: string;
  description: string;
  category: 'crud' | 'auth' | 'api' | 'ui' | 'testing' | 'deployment' | 'custom';
  nodes: IssueNode[];
  edges: Edge[];
  defaultPosition?: { x: number; y: number };
}

export interface AIAgent {
  id: string;
  name: string;
  type: 'story-architect' | 'bug-detective' | 'tech-spec-writer' | 'dependency-mapper' | 'sprint-planner';
  description: string;
  active: boolean;
  context?: any;
}

interface WorkspaceState {
  // Canvas state
  nodes: IssueNode[];
  edges: Edge[];
  selectedNodes: string[];
  
  // UI state
  viewportFocused: { x: number; y: number; zoom: number } | null;
  showTemplateLibrary: boolean;
  showAgentPanel: boolean;
  
  // AI agents
  agents: AIAgent[];
  activeAgent: string | null;
  agentSuggestions: any[];
  
  // Templates
  templates: WorkspaceTemplate[];
  
  // Labels state
  availableLabels: { id: string; name: string; color?: string; }[];
  labelsLoading: boolean;
  
  // Interaction state
  isMultiSelecting: boolean;
  draggedNode: string | null;
  
  // Actions
  initializeWorkspace: () => void;
  reset: () => void;
  
  // Node management
  addNode: (node: Omit<IssueNode, 'id'>) => void;
  updateNode: (nodeId: string, updates: Partial<IssueNode['data']>) => void;
  deleteNode: (nodeId: string) => void;
  duplicateNode: (nodeId: string) => void;
  
  // Selection
  setSelectedNodes: (nodeIds: string[]) => void;
  toggleNodeSelection: (nodeId: string) => void;
  clearSelection: () => void;
  
  // React Flow integration
  onNodesChange: (changes: NodeChange[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;
  onConnect: (connection: Connection) => void;
  
  // Template operations
  loadTemplate: (templateId: string) => void;
  saveAsTemplate: (name: string, description: string, category: WorkspaceTemplate['category']) => void;
  
  // AI agent management
  setActiveAgent: (agentId: string | null) => void;
  addAISuggestion: (suggestion: any) => void;
  clearAISuggestions: () => void;
  
  // UI actions
  toggleTemplateLibrary: () => void;
  toggleAgentPanel: () => void;
  
  // Batch operations
  createIssueCluster: (centerNode: IssueNode, relatedNodes: IssueNode[]) => void;
  organizeByWorkType: () => void;
  organizeByPriority: () => void;
  
  // Linear sync
  syncToLinear: (nodeIds: string[]) => Promise<void>;
  
  // Natural language processing
  processNaturalLanguage: (input: string) => Promise<void>;
  
  // Label management
  fetchLabels: () => Promise<void>;
  createLabel: (name: string) => Promise<void>;
}

// Default templates
const defaultTemplates: WorkspaceTemplate[] = [
  {
    id: 'crud-api',
    name: 'CRUD API',
    description: 'Complete CRUD operations with testing and documentation',
    category: 'crud',
    nodes: [
      {
        id: 'crud-create',
        position: { x: 100, y: 100 },
        data: {
          id: 'crud-create',
          title: 'Create API endpoint',
          workType: 'feature',
          priority: 'high',
          status: 'draft',
          labels: ['backend', 'api'],
          isTemplate: true,
        },
        type: 'issueCard',
      },
      {
        id: 'crud-read',
        position: { x: 300, y: 100 },
        data: {
          id: 'crud-read',
          title: 'Read/List API endpoints',
          workType: 'feature',
          priority: 'high',
          status: 'draft',
          labels: ['backend', 'api'],
          isTemplate: true,
        },
        type: 'issueCard',
      },
      // Add more CRUD template nodes...
    ],
    edges: [],
  },
  {
    id: 'auth-flow',
    name: 'Authentication Flow',
    description: 'Complete authentication system with security best practices',
    category: 'auth',
    nodes: [
      {
        id: 'auth-login',
        position: { x: 100, y: 100 },
        data: {
          id: 'auth-login',
          title: 'User login implementation',
          workType: 'feature',
          priority: 'critical',
          status: 'draft',
          labels: ['auth', 'security'],
          isTemplate: true,
        },
        type: 'issueCard',
      },
      // Add more auth template nodes...
    ],
    edges: [],
  },
];

// Default AI agents
const defaultAgents: AIAgent[] = [
  {
    id: 'story-architect',
    name: 'Story Architect',
    type: 'story-architect',
    description: 'Breaks down features into detailed user stories',
    active: false,
  },
  {
    id: 'bug-detective',
    name: 'Bug Detective',
    type: 'bug-detective',
    description: 'Analyzes error patterns and creates categorized bug tickets',
    active: false,
  },
  {
    id: 'tech-spec-writer',
    name: 'Tech Spec Writer',
    type: 'tech-spec-writer',
    description: 'Generates detailed technical specifications',
    active: false,
  },
  {
    id: 'dependency-mapper',
    name: 'Dependency Mapper',
    type: 'dependency-mapper',
    description: 'Identifies and maps relationships between issues',
    active: false,
  },
  {
    id: 'sprint-planner',
    name: 'Sprint Planner',
    type: 'sprint-planner',
    description: 'Optimizes issue distribution across sprints',
    active: false,
  },
];

export const useWorkspaceStore = create<WorkspaceState>()(
  devtools(
    (set, get) => ({
      // Initial state
      nodes: [],
      edges: [],
      selectedNodes: [],
      viewportFocused: null,
      showTemplateLibrary: true,
      showAgentPanel: true,
      agents: defaultAgents,
      activeAgent: null,
      agentSuggestions: [],
      templates: defaultTemplates,
      availableLabels: [],
      labelsLoading: false,
      isMultiSelecting: false,
      draggedNode: null,
      
      // Actions
      initializeWorkspace: () => {
        set({
          nodes: [],
          edges: [],
          selectedNodes: [],
          viewportFocused: null,
        });
      },
      
      reset: () => {
        set({
          nodes: [],
          edges: [],
          selectedNodes: [],
          viewportFocused: null,
          activeAgent: null,
          agentSuggestions: [],
          isMultiSelecting: false,
          draggedNode: null,
        });
      },
      
      // Node management
      addNode: (nodeData) => {
        const newNode: IssueNode = {
          ...nodeData,
          id: `issue-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          data: {
            ...nodeData.data,
            id: nodeData.data.id || `issue-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          },
        };
        set((state) => ({
          nodes: [...state.nodes, newNode],
        }));
      },
      
      updateNode: (nodeId, updates) => {
        set((state) => ({
          nodes: state.nodes.map((node) =>
            node.id === nodeId
              ? { ...node, data: { ...node.data, ...updates } }
              : node
          ),
        }));
      },
      
      deleteNode: (nodeId) => {
        set((state) => ({
          nodes: state.nodes.filter((node) => node.id !== nodeId),
          edges: state.edges.filter(
            (edge) => edge.source !== nodeId && edge.target !== nodeId
          ),
          selectedNodes: state.selectedNodes.filter((id) => id !== nodeId),
        }));
      },
      
      duplicateNode: (nodeId) => {
        const state = get();
        const originalNode = state.nodes.find((node) => node.id === nodeId);
        if (originalNode) {
          const newNode: IssueNode = {
            ...originalNode,
            id: `issue-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            position: {
              x: originalNode.position.x + 50,
              y: originalNode.position.y + 50,
            },
            data: {
              ...originalNode.data,
              id: `issue-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
              title: `${originalNode.data.title} (Copy)`,
              status: 'draft',
            },
          };
          set((state) => ({
            nodes: [...state.nodes, newNode],
          }));
        }
      },
      
      // Selection
      setSelectedNodes: (nodeIds) => {
        set({ selectedNodes: nodeIds });
      },
      
      toggleNodeSelection: (nodeId) => {
        set((state) => {
          const isSelected = state.selectedNodes.includes(nodeId);
          return {
            selectedNodes: isSelected
              ? state.selectedNodes.filter((id) => id !== nodeId)
              : [...state.selectedNodes, nodeId],
          };
        });
      },
      
      clearSelection: () => {
        set({ selectedNodes: [] });
      },
      
      // React Flow integration
      onNodesChange: (changes) => {
        set((state) => ({
          nodes: applyNodeChanges(changes, state.nodes),
        }));
      },
      
      onEdgesChange: (changes) => {
        set((state) => ({
          edges: applyEdgeChanges(changes, state.edges),
        }));
      },
      
      onConnect: (connection) => {
        set((state) => ({
          edges: addEdge(connection, state.edges),
        }));
      },
      
      // Template operations
      loadTemplate: (templateId) => {
        const state = get();
        const template = state.templates.find((t) => t.id === templateId);
        if (template) {
          const offsetX = 100;
          const offsetY = 100;
          
          const newNodes = template.nodes.map((node, index) => ({
            ...node,
            id: `issue-${Date.now()}-${index}`,
            position: {
              x: node.position.x + offsetX,
              y: node.position.y + offsetY,
            },
            data: {
              ...node.data,
              id: `issue-${Date.now()}-${index}`,
              isTemplate: false,
              status: 'draft' as const,
            },
          }));
          
          set((state) => ({
            nodes: [...state.nodes, ...newNodes],
          }));
        }
      },
      
      saveAsTemplate: (name, description, category) => {
        const state = get();
        const selectedNodes = state.nodes.filter((node) =>
          state.selectedNodes.includes(node.id)
        );
        
        if (selectedNodes.length > 0) {
          const newTemplate: WorkspaceTemplate = {
            id: `template-${Date.now()}`,
            name,
            description,
            category,
            nodes: selectedNodes.map((node) => ({
              ...node,
              data: { ...node.data, isTemplate: true },
            })),
            edges: state.edges.filter((edge) =>
              selectedNodes.some((node) => node.id === edge.source) &&
              selectedNodes.some((node) => node.id === edge.target)
            ),
          };
          
          set((state) => ({
            templates: [...state.templates, newTemplate],
          }));
        }
      },
      
      // AI agent management
      setActiveAgent: (agentId) => {
        set({ activeAgent: agentId });
      },
      
      addAISuggestion: (suggestion) => {
        set((state) => ({
          agentSuggestions: [...state.agentSuggestions, suggestion],
        }));
      },
      
      clearAISuggestions: () => {
        set({ agentSuggestions: [] });
      },
      
      // UI actions
      toggleTemplateLibrary: () => {
        set((state) => ({ showTemplateLibrary: !state.showTemplateLibrary }));
      },
      
      toggleAgentPanel: () => {
        set((state) => ({ showAgentPanel: !state.showAgentPanel }));
      },
      
      // Batch operations
      createIssueCluster: (centerNode, relatedNodes) => {
        const clusterId = `cluster-${Date.now()}`;
        const centerPosition = centerNode.position;
        
        // Position related nodes in a circle around the center
        const relatedNodesWithPositions = relatedNodes.map((node, index) => {
          const angle = (index / relatedNodes.length) * 2 * Math.PI;
          const radius = 150;
          return {
            ...node,
            position: {
              x: centerPosition.x + Math.cos(angle) * radius,
              y: centerPosition.y + Math.sin(angle) * radius,
            },
            data: {
              ...node.data,
              clusterId,
            },
          };
        });
        
        const centerWithCluster = {
          ...centerNode,
          data: { ...centerNode.data, clusterId },
        };
        
        set((state) => ({
          nodes: [...state.nodes, centerWithCluster, ...relatedNodesWithPositions],
        }));
      },
      
      organizeByWorkType: () => {
        const state = get();
        const workTypes = ['bug', 'feature', 'docs', 'test', 'infrastructure', 'research'];
        const organized = state.nodes.map((node, index) => {
          const typeIndex = workTypes.indexOf(node.data.workType);
          return {
            ...node,
            position: {
              x: typeIndex * 300 + 100,
              y: Math.floor(index / workTypes.length) * 200 + 100,
            },
          };
        });
        
        set({ nodes: organized });
      },
      
      organizeByPriority: () => {
        const state = get();
        const priorities = ['critical', 'high', 'medium', 'low'];
        const organized = state.nodes.map((node, index) => {
          const priorityIndex = priorities.indexOf(node.data.priority);
          return {
            ...node,
            position: {
              x: Math.floor(index / priorities.length) * 300 + 100,
              y: priorityIndex * 200 + 100,
            },
          };
        });
        
        set({ nodes: organized });
      },
      
      // Linear sync
      syncToLinear: async (nodeIds) => {
        const state = get();
        const nodesToSync = state.nodes.filter((node) =>
          nodeIds.includes(node.id) && node.data.status === 'ready'
        );
        
        try {
          for (const node of nodesToSync) {
            const response = await fetch('/api/linear/create', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                issueData: {
                  title: node.data.title,
                  description: node.data.description || '',
                  workType: node.data.workType,
                  priority: node.data.priority,
                  labels: node.data.labels,
                },
                teamId: node.data.teamId,
              }),
            });
            
            if (response.ok) {
              const result = await response.json();
              // Update node with Linear issue ID
              get().updateNode(node.id, {
                status: 'completed',
                linkedIssues: [result.issue.identifier],
              });
            }
          }
        } catch (error) {
          console.error('Failed to sync to Linear:', error);
        }
      },
      
      // Natural language processing
      processNaturalLanguage: async (input) => {
        try {
          const state = get();
          const selectedNodesPayload = state.selectedNodes
            .map((id) => state.nodes.find((n) => n.id === id))
            .filter(Boolean)
            .map((node) => ({
              id: (node as IssueNode).id,
              title: (node as IssueNode).data.title,
              description: (node as IssueNode).data.description,
              workType: (node as IssueNode).data.workType,
              priority: (node as IssueNode).data.priority,
              labels: (node as IssueNode).data.labels,
            }));
          const response = await fetch('/api/process', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              message: input,
              context: 'workspace',
              agentType: state.activeAgent || undefined,
              selectedNodes: selectedNodesPayload,
            }),
          });
          
          const data = await response.json();
          if (data.provider === 'fallback') {
            console.warn('[Deva AI] Claude CLI not available or failed; using fallback heuristics. Install and login with the Claude CLI for best results.');
          }
          
          if (data.issues) {
            // Add AI-generated issues to workspace
            data.issues.forEach((issueData: any) => {
              get().addNode({
                position: { x: Math.random() * 400 + 100, y: Math.random() * 400 + 100 },
                type: 'issueCard',
                data: {
                  ...issueData,
                  aiGenerated: true,
                  confidence: data.confidence || 0.8,
                  status: issueData.status || 'ready',
                },
              });
            });
          }
          
          if (data.suggestions) {
            get().addAISuggestion(data.suggestions);
          }
        } catch (error) {
          console.error('Failed to process natural language input:', error);
        }
      },
      
      // Label management
      fetchLabels: async () => {
        set({ labelsLoading: true });
        try {
          const response = await fetch('/api/linear/labels');
          if (response.ok) {
            const labels = await response.json();
            set({ 
              availableLabels: labels,
              labelsLoading: false 
            });
          } else {
            throw new Error('Failed to fetch labels');
          }
        } catch (error) {
          console.error('Failed to fetch labels:', error);
          set({ labelsLoading: false });
        }
      },
      
      createLabel: async (name: string) => {
        try {
          const response = await fetch('/api/linear/labels', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name }),
          });
          
          if (response.ok) {
            const newLabel = await response.json();
            set((state) => ({
              availableLabels: [...state.availableLabels, newLabel],
            }));
          } else {
            throw new Error('Failed to create label');
          }
        } catch (error) {
          console.error('Failed to create label:', error);
          throw error;
        }
      },
    }),
    {
      name: 'deva-workspace',
    }
  )
);
