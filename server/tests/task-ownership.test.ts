import request from "supertest";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { NewTask, NewUser, Task, TaskChanges, User } from "../types";
import { app } from "../src";


vi.mock("../src/repositories/user.repository", () => {
  const users: User[] = [];

  return {
    findUserByEmail: async (email: string) => users.find((user) => user.email === email),
    createUser: async (data: NewUser) => {
      const user: User = {
        id: crypto.randomUUID(),
        email: data.email,
        passwordHash: data.passwordHash,
        createdAt: new Date(),
      };
      users.push(user);
      return user;
    },
  };
});

vi.mock("../src/repositories/task.repository", () => {
  let tasks: Task[] = [];

  return {
    findTasksByUser: async (userId: string) => tasks.filter((task) => task.userId === userId),
    findTaskById: async (id: string) => tasks.find((task) => task.id === id),
    insertTask: async (data: NewTask) => {
      const task: Task = {
        id: crypto.randomUUID(),
        userId: data.userId,
        title: data.title,
        description: data.description ?? null,
        status: data.status ?? "todo",
        priority: data.priority ?? "medium",
        createdAt: new Date(),
        completedAt: data.completedAt ?? null,
      };
      tasks.push(task);
      return task;
    },
    updateTask: async (id: string, changes: TaskChanges) => {
      const task = tasks.find((t) => t.id === id)!;
      Object.assign(task, changes);
      return task;
    },
    deleteTask: async (id: string) => {
      tasks = tasks.filter((task) => task.id !== id);
    },
    countCompletedSince: async (userId: string, since: Date) =>
      tasks.filter((task) => task.userId === userId && task.completedAt && task.completedAt >= since).length,
  };
});

vi.mock("../src/repositories/refresh-token.repository", () => {
  const validIds = new Set<string>();

  return {
    createRefreshToken: async () => {
      const id = crypto.randomUUID();
      validIds.add(id);
      return id;
    },
    deleteRefreshToken: async (id: string) => validIds.delete(id),
  };
});

async function signUp(email: string): Promise<string> {
  const res = await request(app).post("/auth/register").send({ email, password: "password123" });
  expect(res.status).toBe(201);
  return res.get("Set-Cookie")![0].split(";")[0];
}

describe("a user cannot access another user's task", () => {
  let aliceCookie: string;
  let bobCookie: string;
  let aliceTaskId: string;

  beforeAll(async () => {
    aliceCookie = await signUp("alice@example.com");
    bobCookie = await signUp("bob@example.com");

    const res = await request(app)
      .post("/tasks")
      .set("Cookie", aliceCookie)
      .send({ title: "Alice's private task", priority: "high" });

    expect(res.status).toBe(201);
    aliceTaskId = res.body.id;
  });

  it("lets the owner read their own task", async () => {
    const res = await request(app).get(`/tasks/${aliceTaskId}`).set("Cookie", aliceCookie);

    expect(res.status).toBe(200);
    expect(res.body.title).toBe("Alice's private task");
  });

  it("returns 404 when another user tries to read it", async () => {
    const res = await request(app).get(`/tasks/${aliceTaskId}`).set("Cookie", bobCookie);

    expect(res.status).toBe(404);
  });

  it("returns 404 when another user tries to update it, and nothing changes", async () => {
    const res = await request(app)
      .patch(`/tasks/${aliceTaskId}`)
      .set("Cookie", bobCookie)
      .send({ title: "Hacked by Bob", status: "done" });

    expect(res.status).toBe(404);

    const check = await request(app).get(`/tasks/${aliceTaskId}`).set("Cookie", aliceCookie);
    expect(check.body.title).toBe("Alice's private task");
    expect(check.body.status).toBe("todo");
  });

  it("returns 404 when another user tries to delete it, and the task survives", async () => {
    const res = await request(app).delete(`/tasks/${aliceTaskId}`).set("Cookie", bobCookie);

    expect(res.status).toBe(404);

    const check = await request(app).get(`/tasks/${aliceTaskId}`).set("Cookie", aliceCookie);
    expect(check.status).toBe(200);
  });

  it("does not include the task in another user's task list", async () => {
    const res = await request(app).get("/tasks").set("Cookie", bobCookie);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("rejects requests from someone who isn't logged in", async () => {
    const res = await request(app).get(`/tasks/${aliceTaskId}`);

    expect(res.status).toBe(401);
  });

  it("only counts the user's own completed tasks in the forecast", async () => {
    for (let i = 0; i < 4; i++) {
      await request(app)
        .post("/tasks")
        .set("Cookie", aliceCookie)
        .send({ title: `Done task ${i}`, status: "done" });
    }

    const alice = await request(app).get("/forecast").set("Cookie", aliceCookie);
    const bob = await request(app).get("/forecast").set("Cookie", bobCookie);

    expect(alice.body.completedLast28Days).toBe(4);
    expect(alice.body.predictedNext7Days).toBe(1);
    expect(bob.body.completedLast28Days).toBe(0);
    expect(bob.body.predictedNext7Days).toBe(0);
  });
});
