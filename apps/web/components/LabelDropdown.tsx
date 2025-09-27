'use client';

import { useState, useRef, useEffect } from 'react';

export interface LabelOption {
  id: string;
  name: string;
  color?: string;
}

interface LabelDropdownProps {
  selectedLabels: string[];
  availableLabels: LabelOption[];
  onLabelsChange: (labels: string[]) => void;
  onCreateLabel?: (name: string) => Promise<void>;
  isLoading?: boolean;
  className?: string;
  placeholder?: string;
}

export default function LabelDropdown({
  selectedLabels,
  availableLabels,
  onLabelsChange,
  onCreateLabel,
  isLoading = false,
  className = '',
  placeholder = 'Add labels...'
}: LabelDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter labels based on search term
  const filteredLabels = availableLabels.filter(label =>
    label.name.toLowerCase().includes(searchTerm.toLowerCase()) &&
    !selectedLabels.includes(label.name)
  );

  // Check if we can create a new label
  const canCreateNew = searchTerm.trim() &&
    !availableLabels.some(label => label.name.toLowerCase() === searchTerm.trim().toLowerCase()) &&
    !selectedLabels.includes(searchTerm.trim()) &&
    onCreateLabel;

  const handleLabelSelect = (label: LabelOption) => {
    const newLabels = [...selectedLabels, label.name];
    onLabelsChange(newLabels);
    setSearchTerm('');
    inputRef.current?.focus();
  };

  const handleCreateLabel = async () => {
    if (!canCreateNew || !onCreateLabel) return;
    
    setIsCreating(true);
    try {
      await onCreateLabel(searchTerm.trim());
      const newLabels = [...selectedLabels, searchTerm.trim()];
      onLabelsChange(newLabels);
      setSearchTerm('');
      inputRef.current?.focus();
    } catch (error) {
      console.error('Failed to create label:', error);
    } finally {
      setIsCreating(false);
    }
  };

  const handleRemoveLabel = (labelToRemove: string) => {
    const newLabels = selectedLabels.filter(label => label !== labelToRemove);
    onLabelsChange(newLabels);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && canCreateNew) {
      e.preventDefault();
      handleCreateLabel();
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setSearchTerm('');
    }
  };

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {/* Selected Labels */}
      {selectedLabels.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {selectedLabels.map((label) => {
            const labelOption = availableLabels.find(l => l.name === label);
            return (
              <span
                key={label}
                className="inline-flex items-center gap-1 text-xs bg-blue-600 text-white px-2 py-1 rounded"
                style={labelOption?.color ? { backgroundColor: labelOption.color } : {}}
              >
                {label}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemoveLabel(label);
                  }}
                  className="hover:bg-black/20 rounded-full p-0.5 transition-colors"
                  title="Remove label"
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </span>
            );
          })}
        </div>
      )}

      {/* Input */}
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full px-3 py-2 text-sm bg-gray-700 border border-gray-600 rounded text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          disabled={isLoading}
        />

        {/* Dropdown */}
        {isOpen && (
          <div className="absolute top-full left-0 right-0 mt-1 bg-gray-800 border border-gray-700 rounded-lg shadow-lg max-h-60 overflow-y-auto z-50">
            {isLoading ? (
              <div className="p-3 text-center text-gray-400 text-sm">
                Loading labels...
              </div>
            ) : (
              <>
                {/* Existing Labels */}
                {filteredLabels.length > 0 && (
                  <div className="py-1">
                    {filteredLabels.map((label) => (
                      <button
                        key={label.id}
                        onClick={() => handleLabelSelect(label)}
                        className="w-full px-3 py-2 text-left text-sm text-white hover:bg-gray-700 flex items-center gap-2 transition-colors"
                      >
                        {label.color && (
                          <div 
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: label.color }}
                          />
                        )}
                        {label.name}
                      </button>
                    ))}
                  </div>
                )}

                {/* Create New Label */}
                {canCreateNew && (
                  <>
                    {filteredLabels.length > 0 && (
                      <div className="border-t border-gray-700" />
                    )}
                    <button
                      onClick={handleCreateLabel}
                      disabled={isCreating}
                      className="w-full px-3 py-2 text-left text-sm text-blue-400 hover:bg-gray-700 flex items-center gap-2 transition-colors disabled:opacity-50"
                    >
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                      </svg>
                      {isCreating ? 'Creating...' : `Create "${searchTerm.trim()}"`}
                    </button>
                  </>
                )}

                {/* No Results */}
                {filteredLabels.length === 0 && !canCreateNew && searchTerm && (
                  <div className="p-3 text-center text-gray-400 text-sm">
                    No matching labels found
                  </div>
                )}

                {/* Empty State */}
                {filteredLabels.length === 0 && !searchTerm && availableLabels.length === 0 && (
                  <div className="p-3 text-center text-gray-400 text-sm">
                    No labels available
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}