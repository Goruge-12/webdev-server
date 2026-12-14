import model from "./model";
import { randomUUID } from "node:crypto";

export default function UsersDao() {
  const findAllUsers = () => model.find();

  const findUserById = (userId: string) =>
    model.findById(userId);

  const findUserByUsername = (username: string) =>
    model.findOne({ username });

  const findUserByCredentials = (
    username: string,
    password: string
  ) => model.findOne({ username, password });

  const updateUser = (userId: string, user: any) =>
    model.updateOne({ _id: userId }, { $set: user });

  const deleteUser = (userId: string) =>
    model.deleteOne({ _id: userId });

  const createUser = (user: any) => {
    const newUser = { ...user, _id: randomUUID() };
    return model.create(newUser);
  };

  const findUsersByRole = (role: string) => {
    const roles = ["STUDENT", "FACULTY", "ADMIN", "USER", "TA"] as const;
    const validRole = roles.find((value) => value === role);

    if (!validRole) {
      return Promise.resolve([]);
    }

    return model.find({ role: validRole });
  };

  const findUsersByPartialName = (partialName: string) => {
    const escaped = partialName.replace(
      /[.*+?^${}()|[\]\\]/g, "\\$&"
    );
    const regex = new RegExp(escaped, "i");

    return model.find({
      $or: [
        { firstName: { $regex: regex } },
        { lastName: { $regex: regex } },
      ],
    });
  };

  return {
    createUser,
    findAllUsers,
    findUserById,
    findUserByUsername,
    findUserByCredentials,
    updateUser,
    deleteUser,
    findUsersByRole,
    findUsersByPartialName,
  };
}
