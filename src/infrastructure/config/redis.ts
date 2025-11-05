import { RedisNotificationService } from '../services/RedisNotificationService';

export const createNotificationService = (redisUrl: string) => {
  return new RedisNotificationService(redisUrl);
};