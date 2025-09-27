import { exec } from 'child_process';
import { promisify } from 'util';
import type { 
  WorkType, 
  IssueData, 
  UXPattern, 
  Message, 
  AIReasoningData, 
  ConfidenceMetrics, 
  EditableIssueData, 
  CreationMode 
} from '@deva/types';

const execAsync = promisify(exec);

export class AIEngine {
  constructor() {
    // Claude Code SDK will use CLI authentication
  }

  private async ensureClaudeCliAvailable(): Promise<void> {
    try {
      const { stdout } = await execAsync('claude --help', { timeout: 5000 });
      if (!stdout) throw new Error('No output from claude');
    } catch (e) {
      const err = new Error('CLAUDE_CLI_NOT_FOUND: Claude CLI is not available in PATH. Install with `npm i -g @anthropic-ai/claude-code` and authenticate.');
      // Re-throw a stable error message for callers to detect
      throw err;
    }
  }

  async processInput(input: string, context?: Message[]): Promise<{
    workType: WorkType;
    pattern: UXPattern;
    issueData: Partial<IssueData>;
    confidence: number;
    suggestedLabels?: string[];
    questions?: string[];
    reasoning?: AIReasoningData;
    metrics?: ConfidenceMetrics;
    editableIssue?: EditableIssueData;
    creationMode?: CreationMode;
  }> {
    try {
      // Try Claude Code SDK first
      return await this.analyzeWithClaudeCode(input, context);
    } catch (error) {
      console.warn('Claude Code SDK analysis failed, falling back to pattern matching:', error);
      return this.simulateAIAnalysis(input, context);
    }
  }

  // New workspace methods
  async processNaturalLanguageForWorkspace(input: string, options: {
    agentType?: string;
    selectedNodes?: any[];
    linearToken: string;
  }): Promise<{
    issues: any[];
    suggestions: any[];
    agentResponse: string;
    confidence: number;
    relationships: any[];
    suggestedTemplates: any[];
    provider: 'claude' | 'fallback';
  }> {
    try {
      // Use Claude Code SDK for workspace processing
      return await this.analyzeForWorkspace(input, options);
    } catch (error) {
      console.warn('Claude Code SDK workspace analysis failed:', error);
      return this.simulateWorkspaceAnalysis(input, options);
    }
  }

  async processAgentAnalysis(agentType: string, input: string, selectedNodes: any[], options: {
    linearToken: string;
  }): Promise<{
    analysis: string;
    suggestions: any[];
    recommendations: any[];
    newIssues: any[];
    relationships: any[];
    confidence: number;
  }> {
    try {
      // Use Claude Code SDK for agent-specific analysis
      return await this.analyzeWithAgent(agentType, input, selectedNodes, options);
    } catch (error) {
      console.warn('Agent analysis failed:', error);
      return this.simulateAgentAnalysis(agentType, input, selectedNodes);
    }
  }

  private async analyzeWithClaudeCode(
    input: string,
    context?: Message[]
  ): Promise<{
    workType: WorkType;
    pattern: UXPattern;
    issueData: Partial<IssueData>;
    confidence: number;
    suggestedLabels?: string[];
    questions?: string[];
    reasoning?: AIReasoningData;
    metrics?: ConfidenceMetrics;
    editableIssue?: EditableIssueData;
    creationMode?: CreationMode;
  }> {
    await this.ensureClaudeCliAvailable();
    const contextString = context ? 
      `Previous conversation context:\n${context.map(m => `${m.role}: ${m.content}`).join('\n')}\n\n` : 
      '';

    const systemPrompt = `You are Deva, an intelligent development assistant that transforms natural language into structured Linear work items. You analyze user input and provide detailed analysis for issue creation.

Your task is to analyze the following input and return a JSON response with the following structure:

{
  "workType": "bug" | "feature" | "documentation" | "testing" | "infrastructure" | "research",
  "priority": "critical" | "high" | "medium" | "low",
  "title": "Clear, concise title for the issue",
  "description": "Enhanced description with appropriate structure for the work type",
  "confidence": number (30-95),
  "labels": ["array", "of", "relevant", "labels"],
  "questions": ["clarifying", "questions", "if", "needed"],
  "reasoning": {
    "workTypeReasoning": {
      "detected": "workType",
      "confidence": number,
      "reasoning": "explanation",
      "alternatives": [{"type": "alternative", "confidence": number}]
    },
    "priorityReasoning": {
      "detected": "priority",
      "confidence": number,
      "reasoning": "explanation",
      "factors": ["factor1", "factor2"]
    },
    "labelReasoning": {
      "suggested": ["labels"],
      "confidence": number,
      "reasoning": "explanation",
      "sources": ["source1", "source2"]
    },
    "questionsReasoning": {
      "questions": ["questions"],
      "reasoning": "explanation",
      "confidenceImpact": number
    }
  }
}

Guidelines:
- Be precise in work type detection
- Generate clear, actionable titles
- Add appropriate structure to descriptions (e.g., steps to reproduce for bugs, acceptance criteria for features)
- Suggest relevant technical labels
- Ask clarifying questions only when necessary
- Provide detailed reasoning for transparency`;

    try {
      // Use the Claude CLI directly for server compatibility
      const prompt = `${systemPrompt}\n\n${contextString}User input: ${input}\n\nProvide your response as a valid JSON object only, with no additional text or markdown formatting.`;
      
      // Write prompt to a temporary file to avoid shell escaping issues
      const fs = await import('fs/promises');
      const path = await import('path');
      const os = await import('os');
      const tmpDir = os.tmpdir();
      const tmpFile = path.join(tmpDir, `claude-prompt-${Date.now()}.txt`);
      
      await fs.writeFile(tmpFile, prompt, 'utf-8');
      
      console.log('Calling Claude CLI...');
      let responseText = '';
      
      try {
        const { stdout, stderr } = await execAsync(
          `claude -p < "${tmpFile}"`,
          {
            maxBuffer: 1024 * 1024 * 10, // 10MB buffer
            timeout: 30000 // 30 second timeout
          }
        );
        
        if (stderr) {
          console.error('Claude CLI stderr:', stderr);
        }
        
        responseText = stdout;
      } finally {
        // Clean up temp file
        try {
          await fs.unlink(tmpFile);
        } catch (e) {
          // Ignore cleanup errors
        }
      }
      
      let claudeResponse: any = null;
      
      if (responseText) {
        // Try to extract JSON from the response
        const jsonMatch = responseText.match(/\`\`\`json\n([\s\S]*?)\n\`\`\`/) || 
                         responseText.match(/\`\`\`\n([\s\S]*?)\n\`\`\`/) ||
                         responseText.match(/\{[\s\S]*\}/);
        
        if (jsonMatch) {
          const jsonString = jsonMatch[1] || jsonMatch[0];
          claudeResponse = JSON.parse(jsonString);
        } else {
          // Try parsing the entire response as JSON
          try {
            claudeResponse = JSON.parse(responseText);
          } catch (e) {
            console.error('Failed to parse Claude response as JSON:', e);
          }
        }
      }
      
      if (claudeResponse) {
        // Transform Claude response to our format
        const workType = claudeResponse.workType as WorkType;
        const pattern = this.determinePattern(workType, claudeResponse.confidence);
        
        const reasoning: AIReasoningData = claudeResponse.reasoning;
        const metrics = this.generateMetrics(
          claudeResponse.confidence,
          input,
          workType,
          claudeResponse.priority
        );
        const editableIssue = this.createEditableIssue(
          claudeResponse.title,
          claudeResponse.description,
          workType,
          claudeResponse.priority,
          claudeResponse.labels,
          claudeResponse.confidence,
          reasoning,
          metrics
        );
        const creationMode = this.determineCreationMode(claudeResponse.confidence, claudeResponse.questions.length);

        return {
          workType,
          pattern,
          issueData: {
            title: claudeResponse.title,
            description: claudeResponse.description,
            priority: claudeResponse.priority,
            labels: claudeResponse.labels,
          },
          confidence: claudeResponse.confidence,
          suggestedLabels: claudeResponse.labels,
          questions: claudeResponse.questions,
          reasoning,
          metrics,
          editableIssue,
          creationMode,
        };
      } else {
        throw new Error('No valid response from Claude Code SDK');
      }
    } catch (error) {
      console.error('Claude Code SDK error:', error);
      
      // Try alternative approach using CLI directly
      try {
        const cliPrompt = `${systemPrompt}\n\n${contextString}User input: ${input}\n\nProvide your response as a valid JSON object only.`;
        const escapedPrompt = cliPrompt.replace(/"/g, '\\"').replace(/\n/g, '\\n');
        
        const { stdout } = await execAsync(`echo "${escapedPrompt}" | claude -p`, {
          maxBuffer: 1024 * 1024 * 10 // 10MB buffer
        });
        
        if (stdout) {
          const jsonMatch = stdout.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const claudeResponse = JSON.parse(jsonMatch[0]);
            return this.transformClaudeResponse(claudeResponse, input);
          }
        }
      } catch (cliError) {
        console.error('Claude CLI fallback also failed:', cliError);
      }
      
      throw error;
    }
  }

  private transformClaudeResponse(claudeResponse: any, input: string) {
    const workType = claudeResponse.workType as WorkType;
    const pattern = this.determinePattern(workType, claudeResponse.confidence);
    
    const reasoning: AIReasoningData = claudeResponse.reasoning;
    const metrics = this.generateMetrics(
      claudeResponse.confidence,
      input,
      workType,
      claudeResponse.priority
    );
    const editableIssue = this.createEditableIssue(
      claudeResponse.title,
      claudeResponse.description,
      workType,
      claudeResponse.priority,
      claudeResponse.labels,
      claudeResponse.confidence,
      reasoning,
      metrics
    );
    const creationMode = this.determineCreationMode(claudeResponse.confidence, claudeResponse.questions.length);

    return {
      workType,
      pattern,
      issueData: {
        title: claudeResponse.title,
        description: claudeResponse.description,
        priority: claudeResponse.priority,
        labels: claudeResponse.labels,
      },
      confidence: claudeResponse.confidence,
      suggestedLabels: claudeResponse.labels,
      questions: claudeResponse.questions,
      reasoning,
      metrics,
      editableIssue,
      creationMode,
    };
  }

  private async simulateAIAnalysis(input: string, _context?: Message[]): Promise<{
    workType: WorkType;
    pattern: UXPattern;
    issueData: Partial<IssueData>;
    confidence: number;
    suggestedLabels?: string[];
    questions?: string[];
    reasoning?: AIReasoningData;
    metrics?: ConfidenceMetrics;
    editableIssue?: EditableIssueData;
    creationMode?: CreationMode;
  }> {
    // Enhanced AI-style analysis that goes beyond pattern matching
    // Note: _context parameter is reserved for future use with conversational analysis
    let workType: WorkType = 'feature';
    let priority: IssueData['priority'] = 'medium';
    let confidence = 75;
    let title = '';
    let description = input;
    const labels: string[] = [];
    const questions: string[] = [];

    // Advanced work type detection with context awareness
    const lowerInput = input.toLowerCase();
    
    if (lowerInput.includes('error') || lowerInput.includes('crash') || lowerInput.includes('broken') || 
        lowerInput.includes('not work') || lowerInput.includes('bug') || lowerInput.includes('fix')) {
      workType = 'bug';
      confidence += 10;
      
      title = input.replace(/^(bug|fix|error|issue):\s*/i, '').replace(/\s+/g, ' ').trim();
      title = title.charAt(0).toUpperCase() + title.slice(1);
      
      if (!lowerInput.includes('steps') && !lowerInput.includes('reproduce')) {
        questions.push('What are the steps to reproduce this issue?');
        confidence -= 15;
      }
      if (!lowerInput.includes('expected')) {
        questions.push('What was the expected behavior?');
        confidence -= 10;
      }
      
      description = `${input}\n\n**Steps to Reproduce:**\n${lowerInput.includes('steps') ? '' : '[Please provide steps]'}\n\n**Expected Behavior:**\n[To be specified]\n\n**Actual Behavior:**\n[To be specified]`;
    } 
    else if (lowerInput.includes('doc') || lowerInput.includes('readme') || lowerInput.includes('guide') || 
             lowerInput.includes('manual') || lowerInput.includes('wiki')) {
      workType = 'documentation';
      confidence += 15;
      
      title = input.replace(/^(doc|docs|document|readme):\s*/i, '').replace(/\s+/g, ' ').trim();
      title = title.charAt(0).toUpperCase() + title.slice(1);
      
      if (!lowerInput.includes('audience') && !lowerInput.includes('user')) {
        questions.push('Who is the target audience for this documentation?');
        confidence -= 10;
      }
    }
    else if (lowerInput.includes('test') || lowerInput.includes('spec') || lowerInput.includes('coverage') || 
             lowerInput.includes('e2e') || lowerInput.includes('unit')) {
      workType = 'testing';
      confidence += 15;
      
      title = input.replace(/^(test|testing|spec):\s*/i, '').replace(/\s+/g, ' ').trim();
      title = title.charAt(0).toUpperCase() + title.slice(1);
      
      if (!lowerInput.includes('type') && !lowerInput.includes('unit') && !lowerInput.includes('integration')) {
        questions.push('What type of testing is needed (unit, integration, E2E)?');
        confidence -= 10;
      }
    }
    else if (lowerInput.includes('deploy') || lowerInput.includes('ci') || lowerInput.includes('cd') || 
             lowerInput.includes('docker') || lowerInput.includes('kubernetes') || lowerInput.includes('infra')) {
      workType = 'infrastructure';
      confidence += 10;
      
      title = input.replace(/^(deploy|infra|infrastructure):\s*/i, '').replace(/\s+/g, ' ').trim();
      title = title.charAt(0).toUpperCase() + title.slice(1);
      
      if (!lowerInput.includes('environment')) {
        questions.push('Which environments will this affect?');
        confidence -= 10;
      }
    }
    else if (lowerInput.includes('research') || lowerInput.includes('investigate') || lowerInput.includes('explore') || 
             lowerInput.includes('analyze') || lowerInput.includes('study')) {
      workType = 'research';
      confidence += 10;
      
      title = input.replace(/^(research|investigate|explore):\s*/i, '').replace(/\s+/g, ' ').trim();
      title = title.charAt(0).toUpperCase() + title.slice(1);
      
      if (!lowerInput.includes('goal') && !lowerInput.includes('outcome')) {
        questions.push('What is the expected outcome or goal of this research?');
        confidence -= 15;
      }
    }
    else {
      // Feature by default
      workType = 'feature';
      title = input.replace(/^(add|create|implement|feature):\s*/i, '').replace(/\s+/g, ' ').trim();
      title = title.charAt(0).toUpperCase() + title.slice(1);
      
      if (!lowerInput.includes('user') && !lowerInput.includes('customer')) {
        questions.push('Who are the primary users of this feature?');
        confidence -= 10;
      }
      if (!lowerInput.includes('problem') && !lowerInput.includes('solve')) {
        questions.push('What problem does this feature solve?');
        confidence -= 10;
      }
      
      description = `${input}\n\n**Acceptance Criteria:**\n- [ ] [To be specified]\n- [ ] [To be specified]`;
    }

    // Enhanced priority detection
    if (lowerInput.includes('critical') || lowerInput.includes('urgent') || lowerInput.includes('asap') || 
        lowerInput.includes('immediately') || lowerInput.includes('emergency') || lowerInput.includes('crash')) {
      priority = 'critical';
      confidence += 5;
    } else if (lowerInput.includes('high') || lowerInput.includes('important') || lowerInput.includes('soon') || 
               lowerInput.includes('quickly') || lowerInput.includes('priority')) {
      priority = 'high';
      confidence += 5;
    } else if (lowerInput.includes('low') || lowerInput.includes('minor') || lowerInput.includes('nice') || 
               lowerInput.includes('eventually') || lowerInput.includes('later')) {
      priority = 'low';
    }

    // Enhanced label detection
    labels.push(workType);
    
    if (lowerInput.includes('frontend') || lowerInput.includes('ui') || lowerInput.includes('ux') || 
        lowerInput.includes('component') || lowerInput.includes('css') || lowerInput.includes('react')) {
      labels.push('frontend');
    }
    if (lowerInput.includes('backend') || lowerInput.includes('api') || lowerInput.includes('database') || 
        lowerInput.includes('server') || lowerInput.includes('endpoint')) {
      labels.push('backend');
    }
    if (lowerInput.includes('performance') || lowerInput.includes('slow') || lowerInput.includes('optimize') || 
        lowerInput.includes('speed') || lowerInput.includes('fast')) {
      labels.push('performance');
    }
    if (lowerInput.includes('security') || lowerInput.includes('auth') || lowerInput.includes('permission') || 
        lowerInput.includes('vulnerability') || lowerInput.includes('encrypt')) {
      labels.push('security');
    }
    if (lowerInput.includes('mobile') || lowerInput.includes('ios') || lowerInput.includes('android') || 
        lowerInput.includes('responsive')) {
      labels.push('mobile');
    }

    // Adjust confidence based on input quality
    if (input.length > 100) confidence += 10;
    if (input.length < 20) confidence -= 20;
    if (lowerInput.includes('when') || lowerInput.includes('where') || lowerInput.includes('what') || 
        lowerInput.includes('how') || lowerInput.includes('why')) confidence += 5;

    confidence = Math.max(30, Math.min(95, confidence));

    const pattern = this.determinePattern(workType, confidence);

    // Generate reasoning and metrics for enhanced UX
    const reasoning = this.generateReasoning(workType, priority, labels, questions, input, confidence);
    const metrics = this.generateMetrics(confidence, input, workType, priority);
    const editableIssue = this.createEditableIssue(title, description, workType, priority, labels, confidence, reasoning, metrics);
    const creationMode = this.determineCreationMode(confidence, questions.length);

    return {
      workType,
      pattern,
      issueData: {
        title: title || 'New Issue',
        description,
        priority,
        labels: [...new Set(labels)],
      },
      confidence,
      suggestedLabels: [...new Set(labels)],
      questions: questions.slice(0, 3), // Max 3 questions
      reasoning,
      metrics,
      editableIssue,
      creationMode,
    };
  }
  
  private detectPriority(input: string): IssueData['priority'] {
    // Detect priority based on keywords
    if (/critical|urgent|asap|immediately|emergency/i.test(input)) {
      return 'critical';
    }
    if (/high|important|soon|quickly/i.test(input)) {
      return 'high';
    }
    if (/low|minor|nice.to.have|eventually/i.test(input)) {
      return 'low';
    }
    return 'medium';
  }

  async refineIssue(
    issueData: Partial<IssueData>,
    refinement: string,
    context?: Message[]
  ): Promise<IssueData> {
    // Try Claude Code SDK refinement if available
    try {
      const refined = await this.refineWithClaudeCode(issueData, refinement, context);
      return refined;
    } catch (error) {
      console.warn('Claude Code SDK refinement failed:', error);
    }

    // Fallback refinement logic
    return this.refineWithFallback(issueData, refinement);
  }

  private async refineWithClaudeCode(
    issueData: Partial<IssueData>,
    refinement: string,
    context?: Message[]
  ): Promise<IssueData> {
    const contextString = context ? 
      `Previous conversation context:\n${context.map(m => `${m.role}: ${m.content}`).join('\n')}\n\n` : 
      '';

    const systemPrompt = `You are Deva, an intelligent development assistant. You need to refine an existing issue based on user feedback.

Current issue data:
${JSON.stringify(issueData, null, 2)}

User refinement request: ${refinement}

Please return a refined version of the issue in JSON format with the same structure as the original, but updated based on the user's refinement. Make intelligent decisions about what to update, add, or modify.

Ensure the response is a valid JSON object with these required fields:
- title: string
- description: string  
- workType: "bug" | "feature" | "documentation" | "testing" | "infrastructure" | "research"
- priority: "critical" | "high" | "medium" | "low"
- labels: string[]
- linkedIssues: string[]
- confidence: number (30-95)`;

    try {
      let refinedIssue: any = null;
      
      const prompt = `${systemPrompt}\n\n${contextString}Please refine the issue based on: ${refinement}\n\nProvide your response as a valid JSON object only.`;
      
      // Write prompt to a temporary file to avoid shell escaping issues
      const fs = await import('fs/promises');
      const path = await import('path');
      const os = await import('os');
      const tmpDir = os.tmpdir();
      const tmpFile = path.join(tmpDir, `claude-refine-${Date.now()}.txt`);
      
      await fs.writeFile(tmpFile, prompt, 'utf-8');
      
      try {
        const { stdout } = await execAsync(
          `claude -p < "${tmpFile}"`,
          {
            maxBuffer: 1024 * 1024 * 10,
            timeout: 30000
          }
        );
        
        if (stdout) {
          const jsonMatch = stdout.match(/```json\n([\s\S]*?)\n```/) || 
                           stdout.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const jsonString = jsonMatch[1] || jsonMatch[0];
            refinedIssue = JSON.parse(jsonString);
          }
        }
      } finally {
        // Clean up temp file
        try {
          await fs.unlink(tmpFile);
        } catch (e) {
          // Ignore cleanup errors
        }
      }
      
      if (refinedIssue) {
        return refinedIssue as IssueData;
      }
    } catch (error) {
      console.error('Claude Code SDK refinement error:', error);
      throw error;
    }

    throw new Error('Unexpected response format from Claude API');
  }

  private refineWithFallback(
    issueData: Partial<IssueData>,
    refinement: string
  ): IssueData {
    const updatedIssue = { ...issueData };
    
    // Update based on refinement keywords
    if (/priority|urgent|critical|high|medium|low/i.test(refinement)) {
      updatedIssue.priority = this.detectPriority(refinement);
    }
    
    if (/title|rename|called/i.test(refinement)) {
      const titleMatch = refinement.match(/(?:title|rename|called)\s*[:=]?\s*(.+)/i);
      if (titleMatch) {
        updatedIssue.title = titleMatch[1].trim();
      }
    }
    
    if (/label|tag/i.test(refinement)) {
      const labelMatch = refinement.match(/(?:label|tag)\s*[:=]?\s*(.+)/i);
      if (labelMatch) {
        const newLabels = labelMatch[1].split(/[,;]/).map(l => l.trim());
        updatedIssue.labels = [...(updatedIssue.labels || []), ...newLabels];
      }
    }
    
    // Add refinement to description if it contains additional context
    if (!/(priority|title|rename|called|label|tag)/i.test(refinement)) {
      updatedIssue.description = `${issueData.description || ''}\n\nAdditional details:\n${refinement}`;
    }
    
    return {
      ...updatedIssue,
      workType: updatedIssue.workType || 'feature',
      priority: updatedIssue.priority || 'medium',
      labels: updatedIssue.labels || [],
      linkedIssues: updatedIssue.linkedIssues || [],
      confidence: updatedIssue.confidence || 85,
      title: updatedIssue.title || 'New Issue',
      description: updatedIssue.description || '',
    } as IssueData;
  }

  async generateQuestions(workType: WorkType, context: string): Promise<string[]> {
    // Generate contextual follow-up questions
    const questions: string[] = [];
    
    switch (workType) {
      case 'bug':
        questions.push(
          'What steps can reproduce this issue?',
          'What was the expected behavior?',
          'Which environment or version is affected?'
        );
        break;
      case 'feature':
        questions.push(
          'Who are the primary users of this feature?',
          'What problem does this solve?',
          'Are there any technical constraints to consider?'
        );
        break;
      case 'documentation':
        questions.push(
          'Which sections need to be documented?',
          'Who is the target audience?',
          'Are there any examples or code snippets to include?'
        );
        break;
      case 'testing':
        questions.push(
          'What type of testing is needed (unit, integration, E2E)?',
          'What are the critical paths to test?',
          'What is the expected coverage target?'
        );
        break;
      case 'infrastructure':
        questions.push(
          'What environments will this affect?',
          'Are there any security considerations?',
          'What is the rollback plan?'
        );
        break;
      case 'research':
        questions.push(
          'What is the success criteria for this research?',
          'What is the timeline for this investigation?',
          'Who are the stakeholders for the findings?'
        );
        break;
    }
    
    // Filter questions based on context already provided
    return questions.filter(q => {
      const keywords = q.toLowerCase().match(/\b\w+\b/g) || [];
      return !keywords.some(keyword => context.toLowerCase().includes(keyword));
    }).slice(0, 3);
  }

  detectWorkType(input: string): WorkType {
    const patterns = {
      bug: /bug|crash|error|broken|fix|issue/i,
      documentation: /doc|readme|guide|manual|document/i,
      testing: /test|spec|coverage|e2e|unit/i,
      feature: /feature|add|new|implement|create/i,
      infrastructure: /deploy|ci|cd|docker|kubernetes|infrastructure/i,
      research: /research|investigate|explore|analyze|study/i,
    };

    for (const [type, pattern] of Object.entries(patterns)) {
      if (pattern.test(input)) {
        return type as WorkType;
      }
    }

    return 'feature'; // default
  }

  determinePattern(workType: WorkType, confidence: number): UXPattern {
    const quickCreateTypes: WorkType[] = ['bug', 'documentation', 'testing'];
    
    if (quickCreateTypes.includes(workType) && confidence > 70) {
      return 'quick-create';
    }
    
    return 'conversational';
  }


  // Method to learn from user corrections
  async learnFromCorrection(
    original: IssueData,
    corrected: IssueData,
    userId: string
  ): Promise<void> {
    // Store correction patterns for future improvement
    // This would typically be stored in a database for pattern learning
    console.log(`Learning from correction for user ${userId}:`, {
      original,
      corrected,
      corrections: this.identifyCorrections(original, corrected),
    });
  }

  private identifyCorrections(original: IssueData, corrected: IssueData): Record<string, any> {
    const corrections: Record<string, any> = {};
    
    Object.keys(original).forEach(key => {
      const k = key as keyof IssueData;
      if (JSON.stringify(original[k]) !== JSON.stringify(corrected[k])) {
        corrections[key] = {
          from: original[k],
          to: corrected[k],
        };
      }
    });
    
    return corrections;
  }

  // Enhanced UX Helper Methods

  private generateReasoning(
    workType: WorkType,
    priority: IssueData['priority'],
    labels: string[],
    questions: string[],
    input: string,
    confidence: number
  ): AIReasoningData {
    // Generate comprehensive reasoning for AI decisions
    const lowerInput = input.toLowerCase();
    const workTypeReasons = this.getWorkTypeReasoning(workType, lowerInput, confidence);
    const priorityReasons = this.getPriorityReasoning(priority, lowerInput, confidence);
    const labelReasons = this.getLabelReasoning(labels, lowerInput, confidence);
    const questionReasons = this.getQuestionReasoning(questions, confidence);

    return {
      workTypeReasoning: workTypeReasons,
      priorityReasoning: priorityReasons,
      labelReasoning: labelReasons,
      questionsReasoning: questionReasons,
    };
  }

  private generateMetrics(
    overallConfidence: number,
    input: string,
    workType: WorkType,
    priority: IssueData['priority']
  ): ConfidenceMetrics {
    // Calculate detailed confidence breakdown
    const lowerInput = input.toLowerCase();
    
    const workTypeConfidence = this.calculateWorkTypeConfidence(workType, lowerInput);
    const priorityConfidence = this.calculatePriorityConfidence(priority, lowerInput);
    const titleConfidence = input.trim().length > 0 ? Math.min(95, input.trim().length * 2) : 30;
    const descriptionConfidence = input.length > 20 ? 85 : Math.max(40, input.length * 2);
    const labelsConfidence = this.calculateLabelsConfidence(lowerInput);

    const positiveFactors: string[] = [];
    const negativeFactors: string[] = [];
    const improvementSuggestions: string[] = [];

    // Analyze positive factors
    if (overallConfidence >= 80) positiveFactors.push('Clear and specific request');
    if (lowerInput.includes('user') || lowerInput.includes('customer')) positiveFactors.push('User-focused language detected');
    if (workTypeConfidence >= 85) positiveFactors.push('Strong work type indicators');

    // Analyze negative factors
    if (overallConfidence < 70) negativeFactors.push('Request could be more specific');
    if (input.length < 20) negativeFactors.push('Very brief description provided');
    if (priorityConfidence < 60) negativeFactors.push('Priority indicators unclear');

    // Generate improvement suggestions
    if (titleConfidence < 70) improvementSuggestions.push('Consider providing a clearer title or main objective');
    if (descriptionConfidence < 70) improvementSuggestions.push('Add more details about the requirements or context');
    if (labelsConfidence < 60) improvementSuggestions.push('Include technical context or component names');

    return {
      overall: overallConfidence,
      breakdown: {
        workType: workTypeConfidence,
        priority: priorityConfidence,
        title: titleConfidence,
        description: descriptionConfidence,
        labels: labelsConfidence,
      },
      factors: {
        positive: positiveFactors,
        negative: negativeFactors,
      },
      improvementSuggestions,
    };
  }

  private createEditableIssue(
    title: string,
    description: string,
    workType: WorkType,
    priority: IssueData['priority'],
    labels: string[],
    confidence: number,
    reasoning: AIReasoningData,
    metrics: ConfidenceMetrics
  ): EditableIssueData {
    return {
      title: {
        value: title || 'New Issue',
        isEditing: false,
        hasChanges: false,
        originalValue: title || 'New Issue',
      },
      description: {
        value: description,
        isEditing: false,
        hasChanges: false,
        originalValue: description,
      },
      workType: {
        value: workType,
        isEditing: false,
        hasChanges: false,
        originalValue: workType,
      },
      priority: {
        value: priority,
        isEditing: false,
        hasChanges: false,
        originalValue: priority,
      },
      labels: {
        value: labels,
        isEditing: false,
        hasChanges: false,
        originalValue: labels,
      },
      confidence,
      reasoning,
      metrics,
    };
  }

  private determineCreationMode(confidence: number, questionsCount: number): CreationMode {
    if (confidence >= 85 && questionsCount <= 1) {
      return 'quick-fix';
    } else if (confidence >= 60 && questionsCount <= 2) {
      return 'collaborative';
    }
    return 'power-user';
  }

  // Helper methods for reasoning generation

  private getWorkTypeReasoning(workType: WorkType, input: string, confidence: number) {
    const alternatives: { type: WorkType; confidence: number }[] = [];
    let reasoning = '';

    switch (workType) {
      case 'bug':
        reasoning = 'Detected error-related keywords like "crash", "broken", "not working", or "fix"';
        if (input.includes('feature')) alternatives.push({ type: 'feature', confidence: 65 });
        break;
      case 'feature':
        reasoning = 'Default classification for new functionality or enhancements';
        if (input.includes('fix')) alternatives.push({ type: 'bug', confidence: 60 });
        if (input.includes('test')) alternatives.push({ type: 'testing', confidence: 55 });
        break;
      case 'documentation':
        reasoning = 'Detected documentation keywords like "doc", "guide", "readme", or "wiki"';
        break;
      case 'testing':
        reasoning = 'Detected testing keywords like "test", "spec", "coverage", or "e2e"';
        break;
      case 'infrastructure':
        reasoning = 'Detected infrastructure keywords like "deploy", "docker", "ci/cd", or "kubernetes"';
        break;
      case 'research':
        reasoning = 'Detected research keywords like "investigate", "explore", "analyze", or "study"';
        break;
    }

    return {
      detected: workType,
      confidence,
      reasoning,
      alternatives,
    };
  }

  private getPriorityReasoning(priority: IssueData['priority'], input: string, confidence: number) {
    let reasoning = '';
    const factors: string[] = [];

    switch (priority) {
      case 'critical':
        reasoning = 'High-impact keywords detected suggesting urgent action required';
        factors.push('Contains critical impact indicators');
        break;
      case 'high':
        reasoning = 'Important functionality affected or user-facing impact detected';
        factors.push('Affects user experience or core functionality');
        break;
      case 'medium':
        reasoning = 'Standard priority based on general importance indicators';
        factors.push('Balanced importance without urgency indicators');
        break;
      case 'low':
        reasoning = 'Lower priority based on enhancement or nice-to-have nature';
        factors.push('Enhancement or non-critical improvement');
        break;
    }

    if (input.includes('urgent') || input.includes('critical')) {
      factors.push('Explicit urgency indicators in description');
    }

    return {
      detected: priority,
      confidence,
      reasoning,
      factors,
    };
  }

  private getLabelReasoning(labels: string[], input: string, confidence: number) {
    const sources: string[] = [];
    let reasoning = '';

    if (labels.length > 0) {
      reasoning = `Generated ${labels.length} labels based on technical and contextual indicators`;
      
      if (input.includes('frontend') || input.includes('ui') || input.includes('component')) {
        sources.push('Frontend/UI terminology detected');
      }
      if (input.includes('backend') || input.includes('api') || input.includes('server')) {
        sources.push('Backend/API terminology detected');
      }
      if (input.includes('mobile') || input.includes('responsive')) {
        sources.push('Mobile/responsive indicators found');
      }
    } else {
      reasoning = 'No specific technical labels could be confidently determined';
      sources.push('Generic request without clear technical context');
    }

    return {
      suggested: labels,
      confidence,
      reasoning,
      sources,
    };
  }

  private getQuestionReasoning(questions: string[], _confidence: number) {
    let reasoning = '';
    let confidenceImpact = 0;

    if (questions.length > 0) {
      reasoning = `Generated ${questions.length} clarifying questions to improve accuracy and completeness`;
      confidenceImpact = Math.min(25, questions.length * 8);
    } else {
      reasoning = 'Request is sufficiently detailed, no additional questions needed';
      confidenceImpact = 5;
    }

    return {
      questions,
      reasoning,
      confidenceImpact,
    };
  }

  private calculateWorkTypeConfidence(workType: WorkType, input: string): number {
    const indicators = {
      bug: ['error', 'crash', 'broken', 'not work', 'bug', 'fix', 'issue'],
      feature: ['add', 'create', 'implement', 'new', 'feature'],
      documentation: ['doc', 'readme', 'guide', 'manual', 'wiki'],
      testing: ['test', 'spec', 'coverage', 'e2e', 'unit'],
      infrastructure: ['deploy', 'ci', 'cd', 'docker', 'kubernetes', 'infra'],
      research: ['research', 'investigate', 'explore', 'analyze', 'study'],
    };

    const relevantIndicators = indicators[workType] || [];
    const matchCount = relevantIndicators.filter(indicator => input.includes(indicator)).length;
    
    return Math.min(95, 60 + (matchCount * 15));
  }

  private calculatePriorityConfidence(priority: IssueData['priority'], input: string): number {
    const urgencyIndicators = ['urgent', 'critical', 'asap', 'immediately', 'blocking'];
    const impactIndicators = ['user', 'customer', 'production', 'core', 'main'];
    
    let confidence = 65; // Base confidence
    
    if (urgencyIndicators.some(indicator => input.includes(indicator))) {
      confidence += (priority === 'critical' || priority === 'high') ? 20 : -10;
    }
    
    if (impactIndicators.some(indicator => input.includes(indicator))) {
      confidence += (priority === 'high' || priority === 'medium') ? 15 : -5;
    }
    
    return Math.min(95, Math.max(30, confidence));
  }

  private calculateLabelsConfidence(input: string): number {
    const technicalTerms = ['frontend', 'backend', 'ui', 'api', 'database', 'mobile', 'web', 'component'];
    const matchCount = technicalTerms.filter(term => input.includes(term)).length;
    
    return Math.min(90, 40 + (matchCount * 15));
  }


  private async analyzeForWorkspace(input: string, options: {
    agentType?: string;
    selectedNodes?: any[];
    linearToken: string;
  }) {
    await this.ensureClaudeCliAvailable();
    console.log('Analyzing workspace input with Linear context:', input);
    
    // Fetch Linear context data for rich AI prompting
    const linearContext = await this.fetchLinearContext(options.linearToken);
    
    // Build selected nodes context
    const selectedContext = options.selectedNodes?.length ? 
      `Selected nodes context: ${JSON.stringify(options.selectedNodes.map(n => ({ 
        id: n.id, 
        title: n.title, 
        workType: n.workType, 
        priority: n.priority,
        labels: n.labels 
      })))}\n\n` : '';

    const systemPrompt = `You are Deva, an intelligent development assistant for Linear workspace issue management. You transform natural language into rich, detailed issue cards using the user's existing Linear workspace context.

## Linear Workspace Context
${linearContext}

## Your Task
Analyze the user's natural language input and create structured issue cards with:
1. **Rich Titles**: Clear, actionable titles following Linear best practices
2. **Detailed Descriptions**: Use templates with acceptance criteria, steps to reproduce, etc.
3. **Smart Labels**: Use existing workspace labels or suggest relevant ones
4. **Proper Priority**: Based on workspace patterns and urgency indicators
5. **Work Type Detection**: Accurate classification using workspace context
6. **Relationships**: Identify dependencies and relationships between issues

## Output Format
Return a JSON response with this exact structure:

{
  "issues": [
    {
      "title": "Clear, actionable title following workspace conventions",
      "description": "Detailed description using appropriate templates:\\n\\nFor bugs: Steps to reproduce, expected/actual behavior\\nFor features: User stories, acceptance criteria\\nFor tasks: Clear deliverables and success criteria",
      "workType": "bug|feature|docs|test|infrastructure|research",
      "priority": "low|medium|high|critical", 
      "labels": ["existing-workspace-labels", "or-suggested-new-ones"],
      "estimatedPoints": 1-8,
      "teamId": "suggested-team-id-from-context",
      "position": {"x": number, "y": number}
    }
  ],
  "suggestions": [
    {
      "type": "template|relationship|organization|workflow",
      "title": "Actionable suggestion title",
      "description": "What this suggestion accomplishes",
      "confidence": 0.0-1.0
    }
  ],
  "agentResponse": "Natural language explanation of what was created and why, referencing workspace context",
  "confidence": 0.0-1.0,
  "relationships": [
    {
      "from": "issue-id-or-title",
      "to": "issue-id-or-title", 
      "type": "depends_on|blocks|relates_to",
      "reasoning": "Why this relationship exists"
    }
  ],
  "suggestedTemplates": ["template-ids-or-names"]
}

## Guidelines
- **Use Workspace Context**: Reference existing issues, labels, and patterns
- **Rich Descriptions**: Don't just echo input - expand with templates, criteria, context
- **Smart Labeling**: Prioritize existing workspace labels, suggest new ones thoughtfully
- **Team Assignment**: Suggest appropriate teams based on work type and context
- **Spatial Positioning**: Position related issues near each other
- **Template Recommendations**: Suggest relevant issue templates based on work type
- **Natural Response**: Explain what was created in conversational language

Remember: Your goal is to transform simple user input into comprehensive, actionable Linear issues that fit naturally into their existing workspace.`;

    const prompt = `${systemPrompt}\n\n${selectedContext}User input: "${input}"\n\nAnalyze this input and create rich, detailed issue cards using the Linear workspace context provided. Respond with valid JSON only.`;
    
    // Use Claude Code CLI with enhanced context
    const fs = await import('fs/promises');
    const path = await import('path');
    const os = await import('os');
    const tmpDir = os.tmpdir();
    const tmpFile = path.join(tmpDir, `deva-workspace-${Date.now()}.txt`);
    
    await fs.writeFile(tmpFile, prompt, 'utf-8');
    
    try {
      console.log('Calling Claude Code CLI with Linear context...');
      const { stdout, stderr } = await execAsync(`claude -p < "${tmpFile}"`, {
        maxBuffer: 1024 * 1024 * 10,
        timeout: 45000 // Increased timeout for complex analysis
      });
      
      if (stderr) {
        console.error('Claude CLI stderr:', stderr);
      }
      
      if (stdout) {
        console.log('Claude response received, parsing...');
        
        // Enhanced JSON extraction
        let jsonResponse = null;
        
        // Try multiple JSON extraction patterns
        const patterns = [
          /```json\n([\s\S]*?)\n```/,
          /```\n([\s\S]*?)\n```/,
          /\{[\s\S]*\}/
        ];
        
        for (const pattern of patterns) {
          const match = stdout.match(pattern);
          if (match) {
            try {
              const jsonString = match[1] || match[0];
              jsonResponse = JSON.parse(jsonString);
              console.log('Successfully parsed JSON response');
              break;
            } catch (parseError) {
              console.warn('Failed to parse JSON with pattern:', pattern);
              continue;
            }
          }
        }
        
        if (jsonResponse) {
          // Enhance the response with additional context
          const enhanced = this.enhanceWorkspaceResponse(jsonResponse, linearContext);
          return { ...enhanced, provider: 'claude' as const };
        } else {
          console.error('No valid JSON found in Claude response:', stdout);
        }
      }
    } catch (error) {
      console.error('Claude Code CLI execution failed:', error);
      throw new Error(`Claude Code analysis failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      try {
        await fs.unlink(tmpFile);
      } catch (e) {
        // Ignore cleanup errors
      }
    }

    throw new Error('Failed to get valid response from Claude Code SDK');
  }

  private async fetchLinearContext(linearToken: string): Promise<string> {
    try {
      console.log('Fetching Linear workspace context...');
      
      // Import LinearService dynamically to avoid circular deps
      const { LinearService } = await import('@deva/linear');
      const linear = new LinearService();
      linear.initWithOAuth(linearToken);
      
      // Fetch workspace data in parallel
      const [workspace, teams, labels, recentIssues] = await Promise.all([
        linear.getWorkspace().catch(() => null),
        linear.getTeams().catch(() => ({ nodes: [] })),
        linear.getLabels().catch(() => []),
        this.fetchRecentIssues(linear).catch(() => [])
      ]);
      
      // Build context string
      let context = `### Linear Workspace Context\n\n`;
      
      if (workspace) {
        context += `**Organization**: ${workspace.name}\n`;
      }
      
      // Teams context
      if (teams.nodes.length > 0) {
        context += `**Teams** (${teams.nodes.length}):\n`;
        teams.nodes.forEach((team: any) => {
          context += `- ${team.name} (${team.key}) - ${team.description || 'No description'}\n`;
        });
        context += '\n';
      }
      
      // Labels context
      if (labels.length > 0) {
        context += `**Existing Labels** (${labels.length}):\n`;
        const labelGroups = this.groupLabelsByType(labels);
        Object.entries(labelGroups).forEach(([type, groupLabels]) => {
          context += `- ${type}: ${groupLabels.map((l: any) => l.name).join(', ')}\n`;
        });
        context += '\n';
      }
      
      // Recent issues patterns
      if (recentIssues.length > 0) {
        context += `**Recent Issues Patterns** (last 10):\n`;
        const patterns = this.analyzeIssuePatterns(recentIssues);
        context += `- Common work types: ${patterns.workTypes.join(', ')}\n`;
        context += `- Typical priorities: ${patterns.priorities.join(', ')}\n`;
        context += `- Frequent labels: ${patterns.frequentLabels.join(', ')}\n`;
        
        context += `\n**Example Recent Issues**:\n`;
        recentIssues.slice(0, 3).forEach((issue: any) => {
          context += `- "${issue.title}" (${issue.state?.name || 'Unknown'}) - Labels: ${(issue.labels?.nodes || []).map((l: any) => l.name).join(', ') || 'None'}\n`;
        });
        context += '\n';
      }
      
      // Issue templates based on patterns
      context += `**Suggested Issue Templates**:\n`;
      context += `- **Bug Report**: Steps to reproduce, expected vs actual behavior, environment details\n`;
      context += `- **Feature Request**: User story, acceptance criteria, mockups/requirements\n`;
      context += `- **Task**: Clear deliverables, definition of done, dependencies\n`;
      context += `- **Documentation**: Scope, audience, format, maintenance requirements\n\n`;
      
      console.log('Linear context fetched successfully');
      return context;
      
    } catch (error) {
      console.error('Failed to fetch Linear context:', error);
      return `### Linear Workspace Context\n\n*Note: Could not fetch workspace context. Using default templates.*\n\n**Default Issue Templates**:\n- Bug: Include steps to reproduce, expected behavior, actual behavior\n- Feature: Include user story, acceptance criteria, requirements\n- Task: Include deliverables, definition of done\n\n`;
    }
  }
  
  private async fetchRecentIssues(linear: any): Promise<any[]> {
    try {
      // Get recent issues across all teams
      const issues = await linear.searchIssues('', { limit: 10 });
      return issues.nodes || [];
    } catch (error) {
      console.error('Failed to fetch recent issues:', error);
      return [];
    }
  }
  
  private groupLabelsByType(labels: any[]): Record<string, any[]> {
    const groups: Record<string, any[]> = {
      'Work Types': [],
      'Priorities': [], 
      'Components': [],
      'Teams': [],
      'Other': []
    };
    
    labels.forEach(label => {
      const name = label.name.toLowerCase();
      if (['bug', 'feature', 'task', 'docs', 'test', 'infrastructure'].some(type => name.includes(type))) {
        groups['Work Types'].push(label);
      } else if (['critical', 'high', 'medium', 'low', 'urgent'].some(priority => name.includes(priority))) {
        groups['Priorities'].push(label);
      } else if (['frontend', 'backend', 'api', 'ui', 'database'].some(component => name.includes(component))) {
        groups['Components'].push(label);
      } else if (['team', 'squad', 'group'].some(team => name.includes(team))) {
        groups['Teams'].push(label);
      } else {
        groups['Other'].push(label);
      }
    });
    
    // Remove empty groups
    Object.keys(groups).forEach(key => {
      if (groups[key].length === 0) {
        delete groups[key];
      }
    });
    
    return groups;
  }
  
  private analyzeIssuePatterns(issues: any[]): {
    workTypes: string[];
    priorities: string[];
    frequentLabels: string[];
  } {
    const workTypes = new Map<string, number>();
    const priorities = new Map<string, number>();
    const labels = new Map<string, number>();
    
    issues.forEach(issue => {
      // Analyze labels for work type patterns
      const issueLabels = issue.labels?.nodes || [];
      issueLabels.forEach((label: any) => {
        const name = label.name;
        labels.set(name, (labels.get(name) || 0) + 1);
        
        // Categorize work types from labels
        const lowerName = name.toLowerCase();
        if (lowerName.includes('bug') || lowerName.includes('error')) {
          workTypes.set('bug', (workTypes.get('bug') || 0) + 1);
        } else if (lowerName.includes('feature') || lowerName.includes('enhancement')) {
          workTypes.set('feature', (workTypes.get('feature') || 0) + 1);
        } else if (lowerName.includes('doc') || lowerName.includes('documentation')) {
          workTypes.set('docs', (workTypes.get('docs') || 0) + 1);
        }
      });
      
      // Analyze priorities from issue priority
      const priority = issue.priority;
      if (priority !== null && priority !== undefined) {
        const priorityNames = ['critical', 'high', 'medium', 'low'];
        const priorityName = priorityNames[priority] || 'medium';
        priorities.set(priorityName, (priorities.get(priorityName) || 0) + 1);
      }
    });
    
    // Get top items
    const topWorkTypes = Array.from(workTypes.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([type]) => type);
      
    const topPriorities = Array.from(priorities.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([priority]) => priority);
      
    const topLabels = Array.from(labels.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([label]) => label);
    
    return {
      workTypes: topWorkTypes,
      priorities: topPriorities,
      frequentLabels: topLabels
    };
  }
  
  private enhanceWorkspaceResponse(response: any, linearContext: string): any {
    // Enhance the response with additional Linear context validation
    if (response.issues) {
      response.issues = response.issues.map((issue: any) => {
        // Ensure all required fields are present
        return {
          ...issue,
          id: issue.id || `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          aiGenerated: true,
          confidence: response.confidence || 0.8,
          // Add timestamp for tracking
          createdAt: new Date().toISOString()
        };
      });
    }
    
    // Enhance agent response with context reference
    if (response.agentResponse && linearContext.includes('Organization:')) {
      const orgMatch = linearContext.match(/\*\*Organization\*\*: (.+)/);
      if (orgMatch) {
        response.agentResponse += ` (Based on your ${orgMatch[1]} workspace context)`;
      }
    }
    
    return response;
  }

  private async analyzeWithAgent(agentType: string, input: string, selectedNodes: any[], options: {
    linearToken: string;
  }) {
    // Using options parameter for future Linear API integration
    console.log('Linear token available for agent:', !!options.linearToken);
    const selectedContext = selectedNodes.length > 0 ?
      `Selected issues context:\n${JSON.stringify(selectedNodes.map(n => ({ 
        id: n.id, 
        title: n.title, 
        workType: n.workType,
        priority: n.priority,
        description: n.description 
      })), null, 2)}\n\n` : '';

    const agentPrompts = {
      'story-architect': 'You are the Story Architect agent. Break down features into detailed user stories with clear acceptance criteria.',
      'bug-detective': 'You are the Bug Detective agent. Analyze error patterns, suggest root causes, and create systematic investigation plans.',
      'tech-spec-writer': 'You are the Tech Spec Writer agent. Generate detailed technical specifications and implementation plans.',
      'dependency-mapper': 'You are the Dependency Mapper agent. Identify relationships, dependencies, and integration points between issues.',
      'sprint-planner': 'You are the Sprint Planner agent. Optimize issue organization for sprint planning and team velocity.'
    };

    const systemPrompt = `${agentPrompts[agentType as keyof typeof agentPrompts] || agentPrompts['story-architect']}

Provide analysis in this JSON format:
{
  "analysis": "Detailed analysis of the selected issues and user request",
  "suggestions": [
    {
      "title": "Suggestion title",
      "description": "What to do",
      "priority": "high|medium|low",
      "actionType": "create|modify|organize|link"
    }
  ],
  "recommendations": [
    "Specific actionable recommendations"
  ],
  "newIssues": [
    {
      "title": "New issue title",
      "description": "Description",
      "workType": "bug|feature|docs|test|infrastructure|research",
      "priority": "low|medium|high|critical",
      "labels": ["labels"],
      "reasoning": "Why this issue is needed"
    }
  ],
  "relationships": [
    {
      "from": "issue-id",
      "to": "issue-id",
      "type": "depends_on|blocks|relates_to",
      "reasoning": "Why this relationship exists"
    }
  ],
  "confidence": 0.0-1.0
}`;

    const prompt = `${systemPrompt}\n\n${selectedContext}User request: ${input}\n\nProvide your specialized analysis.`;
    
    // Use Claude for agent analysis
    const fs = await import('fs/promises');
    const path = await import('path');
    const os = await import('os');
    const tmpDir = os.tmpdir();
    const tmpFile = path.join(tmpDir, `claude-agent-${Date.now()}.txt`);
    
    await fs.writeFile(tmpFile, prompt, 'utf-8');
    
    try {
      const { stdout } = await execAsync(`claude -p < "${tmpFile}"`, {
        maxBuffer: 1024 * 1024 * 10,
        timeout: 30000
      });
      
      if (stdout) {
        const jsonMatch = stdout.match(/```json\n([\s\S]*?)\n```/) || 
                         stdout.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const jsonString = jsonMatch[1] || jsonMatch[0];
          const result = JSON.parse(jsonString);
          return result;
        }
      }
    } finally {
      try {
        await fs.unlink(tmpFile);
      } catch (e) {
        // Ignore cleanup errors
      }
    }

    throw new Error('Failed to get valid response from agent analysis');
  }

  private async simulateWorkspaceAnalysis(input: string, options: {
    agentType?: string;
    selectedNodes?: any[];
    linearToken: string;
  }) {
    // Using options parameter for context
    console.log('Simulating workspace analysis with agent type:', options.agentType);

    // Fallback analysis for workspace, enriched with Linear labels if available
    const workType = this.detectWorkType(input);
    const priority = this.detectPriority(input);
    const title = this.generateTitle(input, workType);
    const description = this.generateDescription(input, workType);

    // Attempt to fetch existing labels from Linear to prefer real workspace labels
    let existingLabels: string[] = [];
    try {
      const { LinearService } = await import('@deva/linear');
      const linear = new LinearService();
      linear.initWithOAuth(options.linearToken);
      const labels = await linear.getLabels();
      existingLabels = labels.map((l: any) => (l.name as string));
    } catch (e) {
      console.warn('Could not fetch Linear labels in fallback path:', e);
    }

    const suggested = this.suggestLabelsFromInput(input, workType, existingLabels);

    const issue = {
      title,
      description,
      workType,
      priority,
      labels: suggested,
      estimatedPoints: this.estimatePoints(workType, input),
      dependencies: [],
      position: { x: Math.random() * 400 + 100, y: Math.random() * 400 + 100 }
    };

    const templates = issue.workType === 'feature' ? ['crud-api', 'auth-flow'] : [];

    return {
      issues: [issue],
      suggestions: [
        {
          type: 'organization',
          title: 'Organize by work type',
          description: 'Group similar issues together for better visual organization',
          confidence: 0.8
        }
      ],
      agentResponse: `I've created a ${issue.workType} issue: "${title}". Labels and priority reflect your workspace patterns.`,
      confidence: 0.75,
      relationships: [],
      suggestedTemplates: templates,
      provider: 'fallback' as const
    };
  }

  private suggestLabelsFromInput(input: string, workType: WorkType, existingLabels: string[]): string[] {
    const lower = input.toLowerCase();
    const base = new Set<string>();
    base.add(workType);

    const keywordToLabel = [
      { kws: ['frontend', 'ui', 'ux', 'component', 'css', 'react'], label: 'frontend' },
      { kws: ['backend', 'api', 'server', 'database', 'db', 'endpoint'], label: 'backend' },
      { kws: ['mobile', 'ios', 'android', 'responsive'], label: 'mobile' },
      { kws: ['security', 'auth', 'oauth', 'permission'], label: 'security' },
      { kws: ['performance', 'slow', 'optimize', 'speed'], label: 'performance' },
      { kws: ['docs', 'documentation', 'readme'], label: 'docs' },
      { kws: ['test', 'jest', 'playwright', 'e2e'], label: 'test' },
    ];

    for (const entry of keywordToLabel) {
      if (entry.kws.some((k) => lower.includes(k))) base.add(entry.label);
    }

    // Prefer existing labels if available by case-insensitive match
    if (existingLabels.length) {
      const final: string[] = [];
      for (const lbl of Array.from(base)) {
        const match = existingLabels.find((e) => e.toLowerCase() === lbl.toLowerCase());
        final.push(match || lbl);
      }
      return Array.from(new Set(final));
    }

    return Array.from(base);
  }

  private simulateAgentAnalysis(agentType: string, input: string, selectedNodes: any[]) {
    // Fallback agent analysis based on agent type
    let analysis = `As the ${agentType}, I've analyzed ${selectedNodes.length} selected items and your request: "${input}"`;
    
    // Customize analysis based on agent type
    switch (agentType) {
      case 'story-architect':
        analysis += '. I recommend breaking down features into user stories with clear acceptance criteria.';
        break;
      case 'bug-detective':
        analysis += '. I suggest investigating error patterns and creating systematic debugging plans.';
        break;
      case 'tech-spec-writer':
        analysis += '. I can help generate detailed technical specifications for implementation.';
        break;
      case 'dependency-mapper':
        analysis += '. I see opportunities to map relationships and dependencies between these items.';
        break;
      case 'sprint-planner':
        analysis += '. I can optimize these items for better sprint organization and team velocity.';
        break;
    }
    
    const suggestions = [
      {
        title: 'Break down into smaller tasks',
        description: 'Consider splitting complex items into more manageable pieces',
        priority: 'medium' as const,
        actionType: 'create' as const
      }
    ];

    const recommendations = [
      'Review each selected issue for completeness',
      'Consider adding acceptance criteria',
      'Ensure proper priority alignment'
    ];

    return {
      analysis,
      suggestions,
      recommendations,
      newIssues: [],
      relationships: [],
      confidence: 0.7
    };
  }

  private generateTitle(input: string, workType: WorkType): string {
    let title = input.replace(/^(add|create|implement|fix|bug|feature):\s*/i, '').trim();
    title = title.charAt(0).toUpperCase() + title.slice(1);
    
    // Add work type context to title if not already present
    if (!title.toLowerCase().includes(workType)) {
      return title || `New ${workType}`;
    }
    
    return title || 'New Issue';
  }

  private generateDescription(input: string, workType: WorkType): string {
    let description = input;
    
    if (workType === 'bug') {
      description += '\n\n**Steps to Reproduce:**\n1. [Step 1]\n2. [Step 2]\n\n**Expected Behavior:**\n[Expected outcome]\n\n**Actual Behavior:**\n[What actually happens]';
    } else if (workType === 'feature') {
      description += '\n\n**Acceptance Criteria:**\n- [ ] [Criteria 1]\n- [ ] [Criteria 2]';
    }
    
    return description;
  }

  private estimatePoints(workType: WorkType, input: string): number {
    const basePoints: Record<WorkType, number> = {
      bug: 2,
      feature: 3,
      documentation: 1,
      testing: 2,
      infrastructure: 5,
      research: 3
    };
    
    let points = basePoints[workType] || 3;
    
    // Adjust based on complexity indicators
    if (input.includes('complex') || input.includes('large')) points += 2;
    if (input.includes('simple') || input.includes('quick')) points = Math.max(1, points - 1);
    
    return Math.min(8, points);
  }
}
