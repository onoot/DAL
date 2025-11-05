import { Elysia, t } from 'elysia';
import { CreateTaskUseCase } from '../../../application/use-cases/CreateTaskUseCase';
import { GetTasksUseCase } from '../../../application/use-cases/GetTasksUseCase';
import { GetTaskByIdUseCase } from '../../../application/use-cases/GetTaskByIdUseCase';
import { UpdateTaskUseCase } from '../../../application/use-cases/UpdateTaskUseCase';
import { DeleteTaskUseCase } from '../../../application/use-cases/DeleteTaskUseCase';

export const TaskController = (
  createTaskUseCase: CreateTaskUseCase,
  getTasksUseCase: GetTasksUseCase,
  getTaskByIdUseCase: GetTaskByIdUseCase,
  updateTaskUseCase: UpdateTaskUseCase,
  deleteTaskUseCase: DeleteTaskUseCase
) => {
  return new Elysia({ prefix: '/tasks' })
    .post(
      '/',
      async ({ body }) => {
        const task = await createTaskUseCase.execute(body);
        return task;
      },
      {
        body: t.Object({
          title: t.String({ minLength: 1, maxLength: 255 }),
          description: t.Optional(t.String({ maxLength: 1000 })),
          dueDate: t.Optional(t.String({ format: 'date-time' }))
        })
      }
    )
    .get(
      '/',
      async ({ query }) => {
        const tasks = await getTasksUseCase.execute(query.status);
        return tasks;
      },
      {
        query: t.Object({
          status: t.Optional(t.Union([t.Literal('pending'), t.Literal('completed')]))
        })
      }
    )
    .get(
      '/:id',
      async ({ params: { id } }) => {
        const taskId = Number(id);

        if (isNaN(taskId) || taskId <= 0) {
          throw new Error('Invalid task ID. Must be a positive integer.');
        }
        //@ts-ignore
        const task = await getTaskByIdUseCase.execute(taskId);
        if (!task) {
          throw new Error('Task not found');
        }
        return task;
      },
      {
        params: t.Object({
          id: t.String() 
        })
      }
    )
    .put(
      '/:id',
      async ({ params: { id }, body }) => {
        const taskId = Number(id);
        if (isNaN(taskId) || taskId <= 0) {
          throw new Error('Invalid task ID. Must be a positive integer.');
        }

        const task = await updateTaskUseCase.execute(taskId, body);
        if (!task) {
          throw new Error('Task not found');
        }
        return task;
      },
      {
        params: t.Object({
          id: t.String() 
        }),
        body: t.Object({
          title: t.Optional(t.String({ minLength: 1, maxLength: 255 })),
          description: t.Optional(t.String({ maxLength: 1000 })),
          dueDate: t.Optional(t.Union([t.String({ format: 'date-time' }), t.Null()])),
          status: t.Optional(t.Union([t.Literal('pending'), t.Literal('completed')]))
        })
      }
    )
    .delete(
      '/:id',
      async ({ params: { id } }) => {
        const taskId = Number(id);
        if (isNaN(taskId) || taskId <= 0) {
          throw new Error('Invalid task ID. Must be a positive integer.');
        }
        
        const deleted = await deleteTaskUseCase.execute(taskId);
        if (!deleted) {
          throw new Error('Task not found');
        }
        return { success: true };
      },
      {
        params: t.Object({
          id: t.String() 
        })
      }
    );
};