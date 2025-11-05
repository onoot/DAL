import { Sequelize } from 'sequelize';
import { TaskModel } from '../persistence/sequelize/models/TaskModel';

export const initDatabase = (dbUrl: string) => {
  const sequelize = new Sequelize(dbUrl, {
    dialect: 'postgres',
    logging: false
  });

  TaskModel.initModel(sequelize); 
  return sequelize;
};