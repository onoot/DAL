import { Task, TaskStatus } from '../entities/Task';

export type NewTaskData = {
  title: string;
  description?: string | null;
  dueDate?: Date | null;
  status?: TaskStatus;
};

export interface ITaskRepository {
  create(data: NewTaskData): Promise<Task>;
  findById(id: number): Promise<Task | null>;
  save(task: Task): Promise<Task>;
  findAll(status?: TaskStatus): Promise<Task[]>;
  update(id: number, updates: Partial<Task>): Promise<Task | null>;
  delete(id: number): Promise<boolean>;
}