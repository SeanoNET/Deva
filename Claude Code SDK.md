<img src="https://r2cdn.perplexity.ai/pplx-full-logo-primary-dark%402x.png" style="height:64px;margin-right:32px"/>

# Can you do it for their typescript sdk

Below is a full-featured `README.md` tailored for implementing **Claude Code agents using the Anthropic TypeScript SDK**. It covers installation, agent setup, configuration, permissions, multi-agent workflows, and extensibility for developer and business use cases.[^1]

***

# Claude Code TypeScript SDK Agents

Easily build production-ready AI agents for your coding, SRE, security, legal, business, or creative needs using the Claude Code TypeScript SDK.

## Prerequisites

- **Node.js** v18+ required for all features.[^1]
- Anthropic Claude API key: set `ANTHROPIC_API_KEY` in your environment.


## Installation

```sh
npm install -g @anthropic-ai/claude-code
```


## Quickstart: Run a Coding Agent

Create a performance engineering agent using the streaming query API:

```typescript
import { query } from "@anthropic-ai/claude-code";

for await (const message of query({
  prompt: "Analyze system performance",
  options: {
    maxTurns: 5,
    systemPrompt: "You are a performance engineer.",
    allowedTools: ["Bash", "Read", "WebSearch"]
  }
})) {
  if (message.type === "result") {
    console.log(message.result);
  }
}
```


## Configuration Options

Key options for agent configuration:

- `maxTurns`: Maximum number of conversation turns.
- `systemPrompt`: Defines agent’s behavior and expertise.
- `allowedTools`/`disallowedTools`: Whitelist or blacklist available tools for the agent.
- `permissionMode`: `default`, `acceptEdits`, `plan`, or `bypassPermissions`.
- `mcpServers`/`mcpConfig`: Add custom tool integrations using the Model Context Protocol.
- `resume`: Continue a previous session using its ID.[^1]


## Multi-Turn Conversations

Continue agent sessions or use streaming input for complex, multi-step dialogue:

```typescript
for await (const message of query({
  prompt: "Now refactor this for better performance.",
  options: { continue: true }
})) {
  if (message.type === "result") console.log(message.result);
}
```


## Streaming Input and Images

Send asynchronous messages or images:

```typescript
import { readFileSync } from "fs";

async function* messagesWithImage() {
  yield {
    type: "user",
    message: {
      role: "user",
      content: [
        { type: "text", text: "Analyze this screenshot" },
        { type: "image", source: {
          type: "base64",
          media_type: "image/png",
          data: readFileSync("screenshot.png", "base64") }
        }
      ]
    }
  };
}

// Use streaming input
for await (const message of query({ prompt: messagesWithImage() })) {
  if (message.type === "result") console.log(message.result);
}
```


## Custom Tools and MCP Integration

Extend your agent with custom, type-safe tools using MCP (Model Context Protocol):

```typescript
import { tool, createSdkMcpServer, query } from "@anthropic-ai/claude-code";
import { z } from "zod";

// Define custom calculation tool
const server = createSdkMcpServer({
  name: "finance-tools",
  version: "1.0.0",
  tools: [
    tool(
      "calculate_compound_interest",
      "Calculate investment compound interest.",
      {
        principal: z.number(),
        rate: z.number(),
        time: z.number(),
        n: z.number().default(12)
      },
      async (args) => {
        const amount = args.principal * Math.pow(1 + args.rate / args.n, args.n * args.time);
        return { content: [{ type: "text", text: `Final Amount: $${amount}` }] };
      }
    )
  ]
});

for await (const message of query({
  prompt: "Calculate for $10,000 at 5% for 10 years.",
  options: {
    mcpServers: { "finance-tools": server },
    maxTurns: 3
  }
})) {
  if (message.type === "result") console.log(message.result);
}
```


## Permission Control

Define rules for tool access via `canUseTool`:

```typescript
for await (const message of query({
  prompt: "Run analytics tool",
  options: {
    canUseTool: async (toolName, input) => {
      // Allow only tools with "analytics" prefix
      return toolName.startsWith("mcp__analytics__")
        ? { behavior: "allow", updatedInput: input }
        : { behavior: "deny", message: "Permission denied" };
    }
  }
})) {
  if (message.type === "result") console.log(message.result);
}
```


## Example Workflows

### SRE Incident Response Agent

```typescript
for await (const message of query({
  prompt: "API is down, investigate.",
  options: {
    systemPrompt: "You are an SRE. Diagnose and provide action items.",
    maxTurns: 6,
    allowedTools: ["Bash", "Read", "WebSearch", "mcp__datadog"],
    mcpConfig: "monitoring-tools.json"
  }
})) {
  if (message.type === "result") console.log(message.result);
}
```


### Automated Security Review

```typescript
for await (const message of query({
  prompt: "Audit PR diff for vulnerabilities.",
  options: {
    systemPrompt: "You are a security engineer.",
    maxTurns: 3,
    allowedTools: ["Read", "Grep", "WebSearch"]
  }
})) {
  if (message.type === "result") console.log(message.result);
}
```


## Output Formats

- **Default**: Text results via streaming iterator.[^1]
- **JSON**: Capture messages and introspect metadata, session, cost, and error data.


## Advanced Features

- **Streaming input** mode for images and long-form conversations.
- **Type safety** for custom tools via Zod schemas.
- **Extensible permission and tool logic** for robust, production agents.


## References

- Full [TypeScript SDK documentation][^1]
- Agentic coding best practices and common workflows

***

This README provides a robust blueprint for AI agent implementation using Anthropic's TypeScript SDK, supporting versatile application needs in development and operations.[^1]
<span style="display:none">[^10][^11][^12][^13][^14][^15][^16][^17][^18][^19][^2][^3][^4][^5][^6][^7][^8][^9]</span>

<div style="text-align: center">⁂</div>

[^1]: https://docs.anthropic.com/en/docs/claude-code/sdk/sdk-typescript

[^2]: https://docs.anthropic.com/en/docs/claude-code/sdk/sdk-overview

[^3]: https://github.com/hesreallyhim/awesome-claude-code-agents

[^4]: https://www.youtube.com/watch?v=Z-LOmUtJGZ0

[^5]: https://docs.anthropic.com/en/api/client-sdks

[^6]: https://www.infoq.com/news/2025/06/claude-code-sdk/

[^7]: https://docs.anthropic.com/en/docs/claude-code/overview

[^8]: https://www.linkedin.com/pulse/anthropic-tool-api-typescript-dominik-fretz-mgbxe

[^9]: https://www.reddit.com/r/ClaudeAI/comments/1lhpiej/typescript_sdk_for_claude_code_use_your_claude/

[^10]: https://github.com/instantlyeasy/claude-code-sdk-ts

[^11]: https://docs.anthropic.com/en/docs/get-started

[^12]: https://apidog.com/blog/a-comprehensive-guide-to-the-claude-code-sdk/

[^13]: https://www.jsdelivr.com/package/npm/claude-code-sdk

[^14]: https://github.com/anthropics/anthropic-sdk-typescript

[^15]: https://liona.ai/docs/connecting/anthropic-sdk

[^16]: https://www.claude-hub.com/resource/github-cli-hasangilak-anthropics-claude-code-sdk-typescript-examples-anthropics-claude-code-sdk-typescript-examples

[^17]: https://www.reddit.com/r/ClaudeAI/comments/1lbalxb/anthropic_released_an_official_python_sdk_for/

[^18]: https://www.npmjs.com/package/@botanicastudios/claude-code-sdk-ts

[^19]: https://ai-sdk.dev/cookbook/guides/claude-4

