import { randomUUID } from "node:crypto";
import model from "./model";

export function findAllTodos() {
  return model.find();
}

export function findTodoById(id: string) {
  return model.findById(id);
}

export function findTodosByCompleted(completed: boolean) {
  return model.find({ completed });
}

export function createTodo(todo: any) {
  return model.create({ ...todo, _id: randomUUID() });
}

export function updateTodo(id: string, todo: any) {
  return model.updateOne({ _id: id }, { $set: todo });
}

export function deleteTodo(id: string) {
  return model.deleteOne({ _id: id });
}
