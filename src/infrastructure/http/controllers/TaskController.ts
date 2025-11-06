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
      async ({ body, set }) => {
        try {
          const task = await createTaskUseCase.execute(body);
          set.status = 201;
          console.log('✅ Task created:', task);
          
          return {
            id: task.id,
            title: task.title,
            description: task.description,
            dueDate: task.dueDate,
            status: task.status,
            createdAt: task.createdAt,
            updatedAt: task.updatedAt
          };
        } catch (error: any) {
          console.error('Error creating task:', error);
          set.status = 400;
          return { error: error.message };
        }
      },
      {
        body: t.Object({
          title: t.String({ minLength: 1, maxLength: 255 }),
          description: t.Optional(t.String({ maxLength: 1000 })),
          dueDate: t.Optional(t.String({ format: 'date-time' })),
          status: t.Optional(t.Union([t.Literal('pending'), t.Literal('completed')]))
        })
      }
    )
    .get(
      '/',
      async ({ query, set }) => {
        try {
          const tasks = await getTasksUseCase.execute(query.status);
          console.log('✅ Tasks found:', tasks.length);
          
          return tasks.map(task => ({
            id: task.id,
            title: task.title,
            description: task.description,
            dueDate: task.dueDate,
            status: task.status,
            createdAt: task.createdAt,
            updatedAt: task.updatedAt
          }));
        } catch (error: any) {
          console.error('Error getting tasks:', error);
          set.status = 500;
          return { error: 'Internal server error' };
        }
      },
      {
        query: t.Object({
          status: t.Optional(t.Union([t.Literal('pending'), t.Literal('completed')]))
        })
      }
    )
    .get(
      '/:id',
      async ({ params: { id }, set }) => {
        try {
          const taskId = Number(id);

          if (isNaN(taskId) || taskId <= 0) {
            set.status = 400;
            return { error: 'Invalid task ID. Must be a positive integer.' };
          }

          const task = await getTaskByIdUseCase.execute(taskId);
          if (!task) {
            set.status = 404;
            return { error: 'Task not found' };
          }
          console.log('✅ Task found:', task);
          
          return {
            id: task.id,
            title: task.title,
            description: task.description,
            dueDate: task.dueDate,
            status: task.status,
            createdAt: task.createdAt,
            updatedAt: task.updatedAt
          };
        } catch (error: any) {
          console.error('Error getting task by id:', error);
          set.status = 500;
          return { error: 'Internal server error' };
        }
      },
      {
        params: t.Object({
          id: t.String() 
        })
      }
    )
    .put(
      '/:id',
      async ({ params: { id }, body, set }) => {
        try {
          const taskId = Number(id);
          if (isNaN(taskId) || taskId <= 0) {
            set.status = 400;
            return { error: 'Invalid task ID. Must be a positive integer.' };
          }

          const task = await updateTaskUseCase.execute(taskId, body);
          if (!task) {
            set.status = 404;
            return { error: 'Task not found' };
          }
          console.log('✅ Task updated:', task);
          
          return {
            id: task.id,
            title: task.title,
            description: task.description,
            dueDate: task.dueDate,
            status: task.status,
            createdAt: task.createdAt,
            updatedAt: task.updatedAt
          };
        } catch (error: any) {
          console.error('Error updating task:', error);
          set.status = 400;
          return { error: error.message };
        }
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
      async ({ params: { id }, set }) => {
        try {
          const taskId = Number(id);
          if (isNaN(taskId) || taskId <= 0) {
            set.status = 400;
            return { error: 'Invalid task ID. Must be a positive integer.' };
          }
          
          const deleted = await deleteTaskUseCase.execute(taskId);
          if (!deleted) {
            set.status = 404;
            return { error: 'Task not found' };
          }
          console.log('✅ Task deleted');

          return { success: true };
        } catch (error: any) {
          console.error('Error deleting task:', error);
          set.status = 500;
          return { error: 'Internal server error' };
        }
      },
      {
        params: t.Object({
          id: t.String() 
        })
      }
    );
};