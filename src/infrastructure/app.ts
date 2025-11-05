import { Elysia } from 'elysia';
import { pino } from 'pino';
import { initDatabase } from './config/database';
import { createNotificationService } from './config/redis';
import { TaskRepositoryImpl } from './persistence/repositories/TaskRepositoryImpl';
import { CreateTaskUseCase } from '../application/use-cases/CreateTaskUseCase';
import { GetTasksUseCase } from '../application/use-cases/GetTasksUseCase';
import { GetTaskByIdUseCase } from '../application/use-cases/GetTaskByIdUseCase';
import { UpdateTaskUseCase } from '../application/use-cases/UpdateTaskUseCase';
import { DeleteTaskUseCase } from '../application/use-cases/DeleteTaskUseCase';
import { TaskController } from './http/controllers/TaskController';
import { cors } from '@elysiajs/cors';

const logger = pino();

const db = initDatabase(process.env.DATABASE_URL!);
const notificationService = createNotificationService(process.env.REDIS_URL!);
const taskRepo = new TaskRepositoryImpl(db);

const createTaskUseCase = new CreateTaskUseCase(taskRepo, notificationService);
const getTasksUseCase = new GetTasksUseCase(taskRepo);
const getTaskByIdUseCase = new GetTaskByIdUseCase(taskRepo);
const updateTaskUseCase = new UpdateTaskUseCase(taskRepo, notificationService);
const deleteTaskUseCase = new DeleteTaskUseCase(taskRepo);

const app = new Elysia()
  .use(cors())
  .onError(({ set, code }) => {
    if (code === 'VALIDATION') {
      set.status = 400;
      return { error: 'Validation failed' };
    }
  })
  .use(
    TaskController(
      createTaskUseCase,
      getTasksUseCase,
      getTaskByIdUseCase,
      updateTaskUseCase,
      deleteTaskUseCase
    )
  )
  .listen(3000, () => {
    logger.info('✅ Server running on http://localhost:3000');
  });