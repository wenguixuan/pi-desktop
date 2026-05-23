/**
 * Unit tests for session IPC handlers.
 *
 * Verifies channel registration and that handlers correctly delegate
 * to AgentManager and SessionManager operations.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

const mockHandle = vi.hoisted(() => vi.fn());

// Mock the SDK's SessionManager.list
const mockSessionManager = vi.hoisted(() => ({
  SessionManager: {
    list: vi.fn().mockResolvedValue([]),
  },
}));

// Mock fs/promises for deleteSession handler
const mockFs = vi.hoisted(() => ({
  unlink: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@mariozechner/pi-coding-agent", () => mockSessionManager);
vi.mock("electron", () => ({ ipcMain: { handle: mockHandle } }));
vi.mock("fs/promises", () => ({ default: mockFs, ...mockFs }));

import { registerSessionIpc } from "../ipc/session.ipc";

describe("session IPC handlers", () => {
  let mockAgentManager: {
    getBaseCwd: ReturnType<typeof vi.fn>;
    openSession: ReturnType<typeof vi.fn>;
    forkSession: ReturnType<typeof vi.fn>;
    getSession: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockAgentManager = {
      getBaseCwd: vi.fn().mockReturnValue("/test/cwd"),
      openSession: vi.fn().mockResolvedValue("opened-session-1"),
      forkSession: vi.fn().mockResolvedValue("forked-session-1"),
      getSession: vi.fn().mockReturnValue({
        sessionManager: { getTree: vi.fn().mockReturnValue([]) },
      }),
    };
    registerSessionIpc(mockAgentManager as never);
  });

  it("registers all expected IPC channels", () => {
    const channels = mockHandle.mock.calls.map(
      (call: unknown[]) => (call as [string])[0],
    );
    expect(channels).toContain("session:listSessions");
    expect(channels).toContain("session:openSession");
    expect(channels).toContain("session:forkSession");
    expect(channels).toContain("session:deleteSession");
    expect(channels).toContain("session:renameSession");
    expect(channels).toContain("session:getSessionTree");
    expect(channels).toHaveLength(6);
  });

  it("listSessions returns ok with sessions array", async () => {
    const handler = getHandler("session:listSessions");
    const result = await handler({});
    expect(result).toEqual({ ok: true, sessions: [] });
  });

  it("openSession returns ok with sessionId", async () => {
    const handler = getHandler("session:openSession");
    const result = await handler({}, "/path/to/session");
    expect(mockAgentManager.openSession).toHaveBeenCalledWith("/path/to/session");
    expect(result).toEqual({ ok: true, sessionId: "opened-session-1" });
  });

  it("forkSession returns ok with sessionId", async () => {
    const handler = getHandler("session:forkSession");
    const result = await handler({}, "entry-1");
    expect(mockAgentManager.forkSession).toHaveBeenCalledWith("entry-1");
    expect(result).toEqual({ ok: true, sessionId: "forked-session-1" });
  });

  it("deleteSession returns ok with mocked fs/promises", async () => {
    const handler = getHandler("session:deleteSession");
    const result = await handler({}, "/path/to/session.jsonl");
    expect(result).toEqual({ ok: true });
  });

  it("getSessionTree returns tree from sessionManager", async () => {
    const treeData = [
      {
        entry: {
          id: "entry-1",
          parentId: null,
          type: "message",
          timestamp: "2024-01-01T00:00:00Z",
          message: { role: "user", content: [{ type: "text", text: "Hello" }] },
        },
        children: [],
        label: undefined,
        labelTimestamp: undefined,
      },
    ];
    const mockGetTree = vi.fn().mockReturnValue(treeData);
    mockAgentManager.getSession.mockReturnValue({
      sessionManager: { getTree: mockGetTree },
    });

    const handler = getHandler("session:getSessionTree");
    const result = await handler({}, "test-session");

    expect(mockAgentManager.getSession).toHaveBeenCalledWith("test-session");
    expect(mockGetTree).toHaveBeenCalled();
    expect(result.ok).toBe(true);
    expect(result.tree).toBeDefined();
    expect(result.tree[0].id).toBe("entry-1");
    expect(result.tree[0].summary).toContain("Hello");
  });

  it("getSessionTree returns error for unknown session", async () => {
    mockAgentManager.getSession.mockReturnValue(undefined);

    const handler = getHandler("session:getSessionTree");
    const result = await handler({}, "unknown-session");

    expect(result.ok).toBe(false);
    expect(result.error).toContain("not found");
  });

  it("getSessionTree handles empty tree", async () => {
    mockAgentManager.getSession.mockReturnValue({
      sessionManager: { getTree: vi.fn().mockReturnValue([]) },
    });

    const handler = getHandler("session:getSessionTree");
    const result = await handler({}, "test-session");

    expect(result.ok).toBe(true);
    expect(result.tree).toEqual([]);
  });
});

function getHandler(channel: string) {
  const calls = mockHandle.mock.calls;
  for (let i = calls.length - 1; i >= 0; i--) {
    if ((calls[i] as [string])[0] === channel) {
      return (calls[i] as [string, Function])[1];
    }
  }
  throw new Error(`Handler not found for channel: ${channel}`);
}
