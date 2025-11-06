import { Sequelize } from 'sequelize';
import { TaskModel } from '../persistence/sequelize/models/TaskModel';

export const initDatabase = (databaseUrl: string) => {
  const sequelize = new Sequelize(databaseUrl, {
    dialect: 'postgres',
    logging: process.env.NODE_ENV === 'test' ? console.log : false,
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
  });

  TaskModel.initModel(sequelize);

  return sequelize;
};