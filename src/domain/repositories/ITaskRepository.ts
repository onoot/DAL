import { Task, TaskStatus } from '../entities/Task';

export interface NewTaskData {
  title: string;
  description: string | null;
  dueDate: Date | null;
  status: TaskStatus;
}

export interface ITaskRepository {
  create(task: NewTaskData): Promise<Task>;
  findById(id: number): Promise<Task | null>; 
  findAll(status?: TaskStatus): Promise<Task[]>;
  update(id: number, updates: Partial<Omit<Task, 'id' | 'createdAt'>>): Promise<Task | null>; // ← number
  delete(id: number): Promise<boolean>; 
}