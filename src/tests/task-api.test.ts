// src/tests/task-api.test.ts
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'bun:test';
import { Elysia } from 'elysia';
import { createClient, RedisClientType } from 'redis';
import { initDatabase } from '../infrastructure/config/database';
import { createNotificationService } from '../infrastructure/config/redis';
import { TaskRepositoryImpl } from '../infrastructure/persistence/repositories/TaskRepositoryImpl';
import { CreateTaskUseCase } from '../application/use-cases/CreateTaskUseCase';
import { GetTasksUseCase } from '../application/use-cases/GetTasksUseCase';
import { GetTaskByIdUseCase } from '../application/use-cases/GetTaskByIdUseCase';
import { UpdateTaskUseCase } from '../application/use-cases/UpdateTaskUseCase';
import { DeleteTaskUseCase } from '../application/use-cases/DeleteTaskUseCase';
import { TaskController } from '../infrastructure/http/controllers/TaskController';

const DATABASE_URL = process.env.DATABASE_URL!;
const REDIS_URL = process.env.REDIS_URL!;

let db: ReturnType<typeof initDatabase>;
let redisClient: RedisClientType;

const createTestApp = () => {
  const repo = new TaskRepositoryImpl(db);
  const notificationService = createNotificationService(REDIS_URL);
  
  const app = new Elysia()
    .use(TaskController(
      new CreateTaskUseCase(repo, notificationService),
      new GetTasksUseCase(repo),
      new GetTaskByIdUseCase(repo),
      new UpdateTaskUseCase(repo, notificationService),
      new DeleteTaskUseCase(repo)
    ));
  
  return app;
};

describe('Task API', () => {
  let app: Elysia;

  beforeAll(async () => {
    if (!DATABASE_URL || !REDIS_URL) {
      throw new Error('DATABASE_URL and REDIS_URL must be set');
    }

    db = initDatabase(DATABASE_URL);
    await db.authenticate();
    await db.sync({ force: true });

    redisClient = createClient({ url: REDIS_URL });
    redisClient.on('error', (err) => console.error('Redis error:', err));
    await redisClient.connect();

    app = createTestApp();
  });

  beforeEach(async () => {
    await db.getQueryInterface().dropAllTables();
    await db.sync();
    await redisClient.del('due_tasks_queue');
  });

  afterAll(async () => {
    await redisClient.quit();
    await db.close();
  });

  // Исправленный парсер — используем response.json() напрямую
  const parseResponse = async (response: Response, expectedStatus: number) => {
    expect(response.status).toBe(expectedStatus);
    const data = await response.json();
    console.log(`📡 Response (${expectedStatus}):`, data);
    return data;
  };

  it('should create a task', async () => {
    const response = await app.handle(
      new Request('http://localhost/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Test Task',
          dueDate: new Date(Date.now() + 3600000).toISOString()
        })
      })
    );
    const task = await parseResponse(response, 200);
    expect(task.title).toBe('Test Task');
    expect(typeof task.id).toBe('number');
  });

  it('should return 400 when title is missing', async () => {
    const response = await app.handle(
      new Request('http://localhost/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description: 'No title' })
      })
    );
    await parseResponse(response, 400);
  });

  it('should return 400 when title is empty', async () => {
    const response = await app.handle(
      new Request('http://localhost/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: '' })
      })
    );
    await parseResponse(response, 400);
  });

  it('should get all tasks', async () => {
    await app.handle(
      new Request('http://localhost/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Task' })
      })
    );
    const response = await app.handle(new Request('http://localhost/tasks'));
    const tasks = await parseResponse(response, 200);
    expect(tasks.length).toBe(1);
  });

  it('should get task by id', async () => {
    const createRes = await app.handle(
      new Request('http://localhost/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Find me' })
      })
    );
    const task = await parseResponse(createRes, 200);
    
    const response = await app.handle(new Request(`http://localhost/tasks/${task.id}`));
    const found = await parseResponse(response, 200);
    expect(found.id).toBe(task.id);
  });

  it('should return 404 for non-existent task', async () => {
    const response = await app.handle(new Request('http://localhost/tasks/999999'));
    await parseResponse(response, 404);
  });

  it('should update a task', async () => {
    const createRes = await app.handle(
      new Request('http://localhost/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Old' })
      })
    );
    const task = await parseResponse(createRes, 200);
    
    const response = await app.handle(
      new Request(`http://localhost/tasks/${task.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'New', status: 'completed' })
      })
    );
    const updated = await parseResponse(response, 200);
    expect(updated.title).toBe('New');
  });

  it('should delete a task', async () => {
    const createRes = await app.handle(
      new Request('http://localhost/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Delete me' })
      })
    );
    const task = await parseResponse(createRes, 200);
    
    const deleteRes = await app.handle(new Request(`http://localhost/tasks/${task.id}`, { method: 'DELETE' }));
    await parseResponse(deleteRes, 200);
    
    const getRes = await app.handle(new Request(`http://localhost/tasks/${task.id}`));
    await parseResponse(getRes, 404);
  });

  it('should enqueue notification', async () => {
    await app.handle(
      new Request('http://localhost/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Soon',
          dueDate: new Date(Date.now() + 3600000).toISOString()
        })
      })
    );
    const len = await redisClient.lLen('due_tasks_queue');
    expect(len).toBe(1);
  });

  it('should validate dueDate format', async () => {
    const response = await app.handle(
      new Request('http://localhost/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Bad', dueDate: 'invalid' })
      })
    );
    await parseResponse(response, 400);
  });
});