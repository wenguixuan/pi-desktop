/**
 * Unit tests for agent IPC handlers.
 *
 * Tests verify that the IPC handler registration delegates to AgentManager
 * correctly. We mock electron's ipcMain and use a mock AgentManager.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

const mockHandle = vi.hoisted(() => vi.fn());
vi.mock("electron", () => ({
  ipcMain: { handle: mockHandle },
}));

// Import after mocks are set up
import { registerAgentIpc } from "../ipc/agent.ipc";

describe("Agent IPC handlers", () => {
  let mockAgentManager: Partial<import("../agent/agent-manager").AgentManager>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockAgentManager = {
      createSession: vi.fn().mockResolvedValue("session-abc"),
      prompt: vi.fn().mockResolvedValue(undefined),
      steer: vi.fn().mockResolvedValue(undefined),
      followUp: vi.fn().mockResolvedValue(undefined),
      abort: vi.fn().mockResolvedValue(undefined),
      getAllModels: vi.fn().mockReturnValue([]),
      setModel: vi.fn().mockResolvedValue(undefined),
      setThinkingLevel: vi.fn().mockResolvedValue(undefined),
      setApiKey: vi.fn(),
      dispose: vi.fn(),
      getBaseCwd: vi.fn().mockReturnValue("/test/cwd"),
    };
  });

  it("registers all expected IPC channels", () => {
    registerAgentIpc(mockAgentManager as import("../agent/agent-manager").AgentManager);

    const channels = mockHandle.mock.calls.map((call: unknown[]) => (call as [string])[0]);
    expect(channels).toContain("agent:createSession");
    expect(channels).toContain("agent:prompt");
    expect(channels).toContain("agent:steer");
    expect(channels).toContain("agent:followUp");
    expect(channels).toContain("agent:abort");
    expect(channels).toContain("agent:getModels");
    expect(channels).toContain("agent:setModel");
    expect(channels).toContain("agent:setThinkingLevel");
    expect(channels).toContain("agent:setApiKey");
    expect(channels).toContain("agent:dispose");
    expect(channels).toContain("agent:getBaseCwd");
    expect(channels).toHaveLength(11);
  });

  describe("createSession handler", () => {
    it("calls agentManager.createSession and returns ok with sessionId", async () => {
      registerAgentIpc(mockAgentManager as import("../agent/agent-manager").AgentManager);

      const handler = mockHandle.mock.calls.find(
        (call: unknown[]) => (call as [string])[0] === "agent:createSession",
      )?.[1];

      const result = await handler!({}, { cwd: "/test" });

      expect(mockAgentManager.createSession).toHaveBeenCalledWith({ cwd: "/test" });
      expect(result).toEqual({ ok: true, sessionId: "session-abc" });
    });

    it("returns error result when AgentManager throws", async () => {
      (mockAgentManager.createSession as ReturnType<typeof vi.fn>).mockRejectedValue(
        new Error("SDK initialization failed"),
      );

      registerAgentIpc(mockAgentManager as import("../agent/agent-manager").AgentManager);
      const handler = mockHandle.mock.calls.find(
        (call: unknown[]) => (call as [string])[0] === "agent:createSession",
      )?.[1];

      const result = await handler!({}, { cwd: "/test" });

      expect(result).toEqual({ ok: false, error: "Error: SDK initialization failed" });
    });
  });

  describe("prompt handler", () => {
    it("calls agentManager.prompt with correct args", async () => {
      registerAgentIpc(mockAgentManager as import("../agent/agent-manager").AgentManager);
      const handler = mockHandle.mock.calls.find(
        (call: unknown[]) => (call as [string])[0] === "agent:prompt",
      )?.[1];

      const result = await handler!({}, "session-abc", "Hello");

      expect(mockAgentManager.prompt).toHaveBeenCalledWith("session-abc", "Hello", undefined);
      expect(result).toEqual({ ok: true });
    });

    it("passes image options to agentManager.prompt", async () => {
      registerAgentIpc(mockAgentManager as import("../agent/agent-manager").AgentManager);
      const handler = mockHandle.mock.calls.find(
        (call: unknown[]) => (call as [string])[0] === "agent:prompt",
      )?.[1];

      const options = { images: ["/path/to/image.png"] };
      const result = await handler!({}, "session-abc", "Hello", options);

      expect(mockAgentManager.prompt).toHaveBeenCalledWith("session-abc", "Hello", options);
      expect(result).toEqual({ ok: true });
    });

    it("returns error result on failure", async () => {
      (mockAgentManager.prompt as ReturnType<typeof vi.fn>).mockRejectedValue(
        new Error("Session not found"),
      );

      registerAgentIpc(mockAgentManager as import("../agent/agent-manager").AgentManager);
      const handler = mockHandle.mock.calls.find(
        (call: unknown[]) => (call as [string])[0] === "agent:prompt",
      )?.[1];

      const result = await handler!({}, "bad-session", "Hello");

      expect(mockAgentManager.prompt).toHaveBeenCalledWith("bad-session", "Hello", undefined);
      expect(result).toEqual({ ok: false, error: "Error: Session not found" });
    });
  });

  describe("getModels handler", () => {
    it("returns model list from agentManager", async () => {
      const mockModels = [
        { id: "anthropic:claude-sonnet-4", name: "Claude Sonnet 4", provider: "anthropic", fullId: "anthropic:claude-sonnet-4" },
      ];
      (mockAgentManager.getAllModels as ReturnType<typeof vi.fn>).mockReturnValue(mockModels);

      registerAgentIpc(mockAgentManager as import("../agent/agent-manager").AgentManager);
      const handler = mockHandle.mock.calls.find(
        (call: unknown[]) => (call as [string])[0] === "agent:getModels",
      )?.[1];

      const result = await handler!({});

      expect(result).toEqual({ ok: true, models: mockModels });
    });

    it("returns error result on failure", async () => {
      (mockAgentManager.getAllModels as ReturnType<typeof vi.fn>).mockImplementation(() => {
        throw new Error("Registry error");
      });

      registerAgentIpc(mockAgentManager as import("../agent/agent-manager").AgentManager);
      const handler = mockHandle.mock.calls.find(
        (call: unknown[]) => (call as [string])[0] === "agent:getModels",
      )?.[1];

      const result = await handler!({});

      expect(result).toEqual({ ok: false, error: "Error: Registry error" });
    });
  });

  describe("dispose handler", () => {
    it("calls agentManager.dispose and returns ok", async () => {
      registerAgentIpc(mockAgentManager as import("../agent/agent-manager").AgentManager);
      const handler = mockHandle.mock.calls.find(
        (call: unknown[]) => (call as [string])[0] === "agent:dispose",
      )?.[1];

      const result = await handler!({}, "session-abc");

      expect(mockAgentManager.dispose).toHaveBeenCalledWith("session-abc");
      expect(result).toEqual({ ok: true });
    });
  });

  describe("getBaseCwd handler", () => {
    it("returns the base cwd from agentManager", async () => {
      registerAgentIpc(mockAgentManager as import("../agent/agent-manager").AgentManager);
      const handler = mockHandle.mock.calls.find(
        (call: unknown[]) => (call as [string])[0] === "agent:getBaseCwd",
      )?.[1];

      const result = await handler!({});

      expect(mockAgentManager.getBaseCwd).toHaveBeenCalled();
      expect(result).toEqual({ ok: true, cwd: "/test/cwd" });
    });
  });
});
