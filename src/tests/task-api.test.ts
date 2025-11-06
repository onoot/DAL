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

let db: any;
let redisClient: RedisClientType;
let app: Elysia;

const parseResponse = async (response: Response, expectedStatus: number) => {
  const text = await response.text();
  let data;
  
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  
  if (response.status !== expectedStatus) {
    console.log(`❌ Expected status ${expectedStatus}, got ${response.status}`);
    console.log('Response data:', data);
  }
  
  expect(response.status).toBe(expectedStatus);
  return data;
};

const createTask = async (taskData: any) => {
  console.log('📝 Creating task:', taskData);
  const response = await app.handle(
    new Request('http://localhost/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(taskData)
    })
  );
  const result = await parseResponse(response, 201);
  console.log('📝 Task created with ID:', result.id);
  return result;
};

const getTask = async (id: number) => {
  console.log('🔍 Getting task with ID:', id);
  const response = await app.handle(new Request(`http://localhost/tasks/${id}`));
  const result = await parseResponse(response, 200);
  console.log('🔍 Task found:', result);
  return result;
};

const updateTask = async (id: number, updates: any) => {
  console.log('✏️ Updating task:', id, updates);
  const response = await app.handle(
    new Request(`http://localhost/tasks/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    })
  );
  return await parseResponse(response, 200);
};

const deleteTask = async (id: number) => {
  console.log('🗑️ Deleting task:', id);
  const response = await app.handle(
    new Request(`http://localhost/tasks/${id}`, { method: 'DELETE' })
  );
  return await parseResponse(response, 200);
};

const getAllTasks = async (status?: string) => {
  const url = status ? `http://localhost/tasks?status=${status}` : 'http://localhost/tasks';
  const response = await app.handle(new Request(url));
  return await parseResponse(response, 200);
};

beforeAll(async () => {
  if (!DATABASE_URL || !REDIS_URL) {
    throw new Error('DATABASE_URL and REDIS_URL must be set');
  }

  console.log('🔄 Test: Initializing database...');
  
  db = initDatabase(DATABASE_URL);
  await db.authenticate();
  console.log('✅ Test: Database authenticated');
  
  await db.sync({ force: true });
  console.log('✅ Test: Database synchronized');

  console.log('🔄 Test: Initializing Redis...');
  redisClient = createClient({ url: REDIS_URL });
  redisClient.on('error', console.error);
  await redisClient.connect();
  console.log('✅ Test: Redis connected');

  console.log('🔄 Test: Creating test app...');
  const repo = new TaskRepositoryImpl(db);
  const notificationService = createNotificationService(REDIS_URL);
  
  app = new Elysia()
    .use(TaskController(
      new CreateTaskUseCase(repo, notificationService),
      new GetTasksUseCase(repo),
      new GetTaskByIdUseCase(repo),
      new UpdateTaskUseCase(repo, notificationService),
      new DeleteTaskUseCase(repo)
    ));
  
  console.log('✅ Test: App created');
});

beforeEach(async () => {
  await db.truncate({ cascade: true, restartIdentity: true });
  await redisClient.del('due_tasks_queue');
});

afterAll(async () => {
  await redisClient.quit();
  await db.close();
});

describe('Task API', () => {
  describe('POST /tasks', () => {
    it('should create a task', async () => {
      const taskData = {
        title: 'Test Task',
        description: 'Test Description',
        dueDate: new Date(Date.now() + 3600000).toISOString()
      };
      
      const task = await createTask(taskData);
      expect(task.title).toBe('Test Task');
      expect(task.description).toBe('Test Description');
      expect(typeof task.id).toBe('number');
      expect(task.status).toBe('pending');
    });

    it('should create a task with completed status', async () => {
      const taskData = {
        title: 'Completed Task',
        status: 'completed'
      };
      
      const task = await createTask(taskData);
      expect(task.title).toBe('Completed Task');
      expect(task.status).toBe('completed');
    });

    it('should return 422 when title is missing', async () => {
      const response = await app.handle(
        new Request('http://localhost/tasks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ description: 'No title' })
        })
      );
      await parseResponse(response, 422);
    });

    it('should return 422 when title is empty', async () => {
      const response = await app.handle(
        new Request('http://localhost/tasks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: '' })
        })
      );
      await parseResponse(response, 422);
    });

    it('should validate dueDate format', async () => {
      const response = await app.handle(
        new Request('http://localhost/tasks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: 'Test', dueDate: 'invalid' })
        })
      );
      await parseResponse(response, 422);
    });
  });

  describe('GET /tasks', () => {
    it('should get all tasks', async () => {
      await createTask({ title: 'Task 1' });
      await createTask({ title: 'Task 2' });
      
      const tasks = await getAllTasks();
      expect(Array.isArray(tasks)).toBe(true);
      expect(tasks.length).toBe(2);
    });

    it('should filter tasks by status', async () => {
      const task1 = await createTask({ title: 'Pending Task' });
      const task2 = await createTask({ title: 'Completed Task' });
      
      await updateTask(task2.id, { status: 'completed' });
      
      const pendingTasks = await getAllTasks('pending');
      expect(pendingTasks.length).toBe(1);
      expect(pendingTasks[0].status).toBe('pending');
      
      const completedTasks = await getAllTasks('completed');
      expect(completedTasks.length).toBe(1);
      expect(completedTasks[0].status).toBe('completed');
    });
  });

  describe('GET /tasks/:id', () => {
    it('should get task by id', async () => {
      const created = await createTask({ title: 'Find Me' });
      const found = await getTask(created.id);
      
      expect(found.id).toBe(created.id);
      expect(found.title).toBe('Find Me');
    });

    it('should return 404 for non-existent task', async () => {
      const response = await app.handle(new Request('http://localhost/tasks/999999'));
      const data = await parseResponse(response, 404);
      expect(data.error).toBe('Task not found');
    });

    it('should return 400 for invalid task id', async () => {
      const response = await app.handle(new Request('http://localhost/tasks/invalid'));
      await parseResponse(response, 400);
    });
  });

  describe('PUT /tasks/:id', () => {
    it('should update a task', async () => {
      const created = await createTask({ title: 'Old Title' });
      const updated = await updateTask(created.id, { 
        title: 'New Title', 
        status: 'completed' 
      });
      
      expect(updated.title).toBe('New Title');
      expect(updated.status).toBe('completed');
    });

    it('should return 404 when updating non-existent task', async () => {
      const response = await app.handle(
        new Request('http://localhost/tasks/999999', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: 'New Title' })
        })
      );
      await parseResponse(response, 404);
    });

    it('should return 400 for invalid task id', async () => {
      const response = await app.handle(
        new Request('http://localhost/tasks/invalid', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: 'New Title' })
        })
      );
      await parseResponse(response, 400);
    });
  });

  describe('DELETE /tasks/:id', () => {
    it('should delete a task', async () => {
      const created = await createTask({ title: 'Delete Me' });
      const result = await deleteTask(created.id);
      
      expect(result.success).toBe(true);
      
      const response = await app.handle(new Request(`http://localhost/tasks/${created.id}`));
      await parseResponse(response, 404);
    });

    it('should return 404 when deleting non-existent task', async () => {
      const response = await app.handle(
        new Request('http://localhost/tasks/999999', { method: 'DELETE' })
      );
      await parseResponse(response, 404);
    });

    it('should return 400 for invalid task id', async () => {
      const response = await app.handle(
        new Request('http://localhost/tasks/invalid', { method: 'DELETE' })
      );
      await parseResponse(response, 400);
    });
  });

  describe('Notifications', () => {
    it('should enqueue notification for due soon tasks', async () => {
      await createTask({
        title: 'Due Soon Task',
        dueDate: new Date(Date.now() + 3600000).toISOString()
      });
      
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const queueLength = await redisClient.lLen('due_tasks_queue');
      expect(queueLength).toBe(1);
    });
  });
});