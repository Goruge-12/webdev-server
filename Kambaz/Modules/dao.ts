import model from "./model";
import { randomUUID } from "node:crypto";

export default function Dao() {
  const findAll = () => model.find();

  const findById = (id: string) =>
    model.findById(id);

  const findForCourse = (course: string) =>
    model.find({ course } as any);

  const create = (data: any) =>
    model.create({ ...data, _id: randomUUID() });

  const update = (id: string, data: any) => {
    const { _id, ...changes } = data;
    return model.findByIdAndUpdate(
      id,
      { $set: changes },
      { new: true, runValidators: true }
    );
  };

  const remove = (id: string) =>
    model.deleteOne({ _id: id });

  return {
    findAll,
    findById,
    findForCourse,
    create,
    update,
    remove,
  };
}
