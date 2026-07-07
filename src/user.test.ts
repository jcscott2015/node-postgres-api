import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import { QueryResult } from "pg";
import app from "./app.js";
import * as db from "./db.js";

// Mock out the database connection module
vi.mock("./db.js", () => ({
  query: vi.fn(),
}));

describe("User API Integration Endpoints", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("GET /api/users/:id - should return 400 bad request if parameter ID is non-numeric string", async () => {
    const res = await request(app).get("/api/users/abc");
    expect(res.status).toBe(400);
    expect(res.body.errors[0].message).toContain("ID must be a valid number");
  });

  it("GET /api/users/:id - should return single user payload when query is valid matches", async () => {
    // Arrange mock returned rows signature layout data
    const mockUser = { id: 42, name: "John Doe", email: "john@example.com" };
    vi.mocked(db.query).mockResolvedValueOnce({
      rows: [mockUser],
    } as QueryResult<typeof mockUser>);

    // Act
    const res = await request(app).get("/api/users/42");

    // Assert
    expect(res.status).toBe(200);
    expect(res.body.name).toBe("John Doe");
    expect(db.query).toHaveBeenCalledWith(expect.any(String), [42]);
  });
});
