'use client';

import { useState } from 'react';
import { useWorkspaceStore, WorkspaceTemplate } from '../store/workspaceStore';

export default function TemplateLibrary() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState('');
  const [newTemplateDescription, setNewTemplateDescription] = useState('');
  const [newTemplateCategory, setNewTemplateCategory] = useState<WorkspaceTemplate['category']>('custom');
  
  const { 
    templates, 
    showTemplateLibrary, 
    toggleTemplateLibrary, 
    loadTemplate,
    saveAsTemplate,
    selectedNodes 
  } = useWorkspaceStore();

  if (!showTemplateLibrary) return null;

  const categories = [
    { id: 'all', name: 'All Templates', icon: '📋' },
    { id: 'crud', name: 'CRUD Operations', icon: '🔄' },
    { id: 'auth', name: 'Authentication', icon: '🔐' },
    { id: 'api', name: 'API Design', icon: '🌐' },
    { id: 'ui', name: 'UI Components', icon: '🎨' },
    { id: 'testing', name: 'Testing', icon: '🧪' },
    { id: 'deployment', name: 'Deployment', icon: '🚀' },
    { id: 'custom', name: 'Custom', icon: '⚙️' },
  ];

  const filteredTemplates = templates.filter(template => {
    const matchesCategory = selectedCategory === 'all' || template.category === selectedCategory;
    const matchesSearch = template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         template.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleLoadTemplate = (templateId: string) => {
    loadTemplate(templateId);
  };

  const handleSaveTemplate = () => {
    if (newTemplateName.trim() && selectedNodes.length > 0) {
      saveAsTemplate(newTemplateName.trim(), newTemplateDescription.trim(), newTemplateCategory);
      setShowSaveDialog(false);
      setNewTemplateName('');
      setNewTemplateDescription('');
      setNewTemplateCategory('custom');
    }
  };

  return (
    <>
      <div className={`bg-gray-800 border-r border-gray-700 transition-all ${isCollapsed ? 'w-12' : 'w-80'}`}>
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          {!isCollapsed && (
            <>
              <h2 className="font-semibold text-white">Templates</h2>
              <div className="flex gap-1">
                <button
                  onClick={() => setIsCollapsed(true)}
                  className="p-1 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors"
                  title="Collapse panel"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <button
                  onClick={toggleTemplateLibrary}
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
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          )}
        </div>

        {!isCollapsed && (
          <div className="flex flex-col h-full">
            {/* Search */}
            <div className="p-4 border-b border-gray-700">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search templates..."
                className="w-full p-2 text-sm border border-gray-600 bg-gray-700 text-white rounded placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Categories */}
            <div className="border-b border-gray-700">
              <div className="p-2 space-y-1">
                {categories.map(category => (
                  <button
                    key={category.id}
                    onClick={() => setSelectedCategory(category.id)}
                    className={`
                      w-full flex items-center gap-3 p-2 rounded text-left transition-colors text-sm
                      ${selectedCategory === category.id 
                        ? 'bg-blue-600 text-white' 
                        : 'text-gray-300 hover:bg-gray-700'
                      }
                    `}
                  >
                    <span>{category.icon}</span>
                    <span>{category.name}</span>
                    <span className="ml-auto text-xs opacity-75">
                      {category.id === 'all' 
                        ? templates.length 
                        : templates.filter(t => t.category === category.id).length
                      }
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Save Template Button */}
            {selectedNodes.length > 0 && (
              <div className="p-4 border-b border-gray-700">
                <button
                  onClick={() => setShowSaveDialog(true)}
                  className="w-full py-2 px-3 bg-green-600 text-white rounded text-sm hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                  Save as Template ({selectedNodes.length})
                </button>
              </div>
            )}

            {/* Template List */}
            <div className="flex-1 overflow-y-auto">
              {filteredTemplates.length > 0 ? (
                <div className="p-4 space-y-3">
                  {filteredTemplates.map(template => (
                    <div key={template.id} className="bg-gray-700 rounded-lg p-3 hover:bg-gray-600 transition-colors">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1 min-w-0">
                          <h3 className="font-medium text-white text-sm truncate">{template.name}</h3>
                          <p className="text-xs text-gray-400 mt-1 line-clamp-2">{template.description}</p>
                        </div>
                        <div className="ml-2 flex-shrink-0 text-xs text-gray-500">
                          {categories.find(c => c.id === template.category)?.icon}
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-gray-500">
                            {template.nodes.length} item{template.nodes.length > 1 ? 's' : ''}
                          </span>
                          {template.edges.length > 0 && (
                            <span className="text-xs text-gray-500">
                              • {template.edges.length} connection{template.edges.length > 1 ? 's' : ''}
                            </span>
                          )}
                        </div>
                        
                        <button
                          onClick={() => handleLoadTemplate(template.id)}
                          className="px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 transition-colors"
                        >
                          Use
                        </button>
                      </div>
                      
                      {/* Preview of template nodes */}
                      <div className="mt-2 flex flex-wrap gap-1">
                        {template.nodes.slice(0, 3).map((node, index) => (
                          <span
                            key={index}
                            className="text-xs bg-gray-800 text-gray-300 px-2 py-1 rounded flex items-center gap-1"
                          >
                            <div className={`w-2 h-2 rounded-full ${
                              node.data.workType === 'bug' ? 'bg-red-500' :
                              node.data.workType === 'feature' ? 'bg-green-500' :
                              node.data.workType === 'docs' ? 'bg-purple-500' :
                              node.data.workType === 'test' ? 'bg-yellow-500' :
                              node.data.workType === 'infrastructure' ? 'bg-indigo-500' :
                              'bg-pink-500'
                            }`} />
                            {node.data.title.length > 12 ? node.data.title.slice(0, 12) + '...' : node.data.title}
                          </span>
                        ))}
                        {template.nodes.length > 3 && (
                          <span className="text-xs text-gray-500">+{template.nodes.length - 3}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex-1 flex items-center justify-center p-8">
                  <div className="text-center text-gray-500">
                    <div className="w-16 h-16 bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <p className="text-sm">
                      {searchQuery ? 'No templates match your search' : 'No templates in this category'}
                    </p>
                    <p className="text-xs text-gray-600 mt-1">
                      Create issues and save them as templates for reuse
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Save Template Dialog */}
      {showSaveDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-gray-800 border border-gray-700 rounded-lg p-6 max-w-md w-full mx-4">
            <h2 className="text-lg font-semibold text-white mb-4">Save as Template</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-2">Template Name</label>
                <input
                  type="text"
                  value={newTemplateName}
                  onChange={(e) => setNewTemplateName(e.target.value)}
                  placeholder="e.g., User Authentication Flow"
                  className="w-full p-2 text-sm border border-gray-600 bg-gray-700 text-white rounded placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              
              <div>
                <label className="block text-sm text-gray-400 mb-2">Description</label>
                <textarea
                  value={newTemplateDescription}
                  onChange={(e) => setNewTemplateDescription(e.target.value)}
                  placeholder="Describe what this template does..."
                  className="w-full p-2 text-sm border border-gray-600 bg-gray-700 text-white rounded placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 h-20 resize-none"
                />
              </div>
              
              <div>
                <label className="block text-sm text-gray-400 mb-2">Category</label>
                <select
                  value={newTemplateCategory}
                  onChange={(e) => setNewTemplateCategory(e.target.value as WorkspaceTemplate['category'])}
                  className="w-full p-2 text-sm border border-gray-600 bg-gray-700 text-white rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {categories.slice(1).map(category => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="text-xs text-gray-500 bg-gray-700 p-2 rounded">
                This will save {selectedNodes.length} selected item{selectedNodes.length > 1 ? 's' : ''} as a reusable template.
              </div>
            </div>
            
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowSaveDialog(false)}
                className="flex-1 py-2 px-4 bg-gray-700 text-gray-300 rounded hover:bg-gray-600 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveTemplate}
                disabled={!newTemplateName.trim()}
                className="flex-1 py-2 px-4 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Save Template
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
