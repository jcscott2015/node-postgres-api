import * as db from "../db.js";
import { UserRow } from "../types/db.js";
import {
  TypedRequest,
  ValidatedIdParam,
  CreateUserBody,
  UpdateUserBody,
} from "../schemas/userSchema.js";
import { catchAsync } from "../middleware/index.js";
import { broadcast } from "../socket.js";

export const getUsers = catchAsync(async (_req, res) => {
  const { rows } = await db.query<UserRow>(
    "SELECT * FROM users ORDER BY id ASC",
  );
  return res.status(200).json(rows);
});

export const getUserById = catchAsync(async (req, res) => {
  const typedReq = req as unknown as TypedRequest<
    ValidatedIdParam,
    Record<string, never>
  >;
  const { id } = typedReq.params;

  const { rows } = await db.query<UserRow>(
    "SELECT * FROM users WHERE id = $1",
    [id],
  );

  if (rows.length === 0) {
    return res.status(404).json({ status: "fail", message: "User not found" });
  }
  return res.status(200).json(rows[0]);
});

export const createUser = catchAsync(async (req, res) => {
  const typedReq = req as unknown as TypedRequest<
    Record<string, never>,
    CreateUserBody
  >;
  const { name, email } = typedReq.body;

  const { rows } = await db.query<UserRow>(
    "INSERT INTO users (name, email) VALUES ($1, $2) RETURNING *",
    [name, email],
  );

  const isSocketRequest =
    (req as { __socketRequest?: boolean }).__socketRequest === true;
  if (!isSocketRequest) {
    broadcast("user_created", rows[0]);
  }

  return res.status(201).json(rows[0]);
});

export const updateUser = catchAsync(async (req, res) => {
  const typedReq = req as unknown as TypedRequest<
    ValidatedIdParam,
    CreateUserBody
  >;
  const { id } = typedReq.params;
  const { name, email } = typedReq.body;

  const { rows } = await db.query<UserRow>(
    "UPDATE users SET name = $1, email = $2 WHERE id = $3 RETURNING *",
    [name, email, id],
  );

  if (rows.length === 0) {
    return res.status(404).json({ status: "fail", message: "User not found" });
  }

  const isSocketRequest =
    (req as { __socketRequest?: boolean }).__socketRequest === true;
  if (!isSocketRequest) {
    broadcast("user_updated", rows[0]);
  }

  return res.status(200).json(rows[0]);
});

// PATCH /api/users/:id
export const patchUser = catchAsync(async (req, res) => {
  const typedReq = req as unknown as TypedRequest<
    ValidatedIdParam,
    UpdateUserBody
  >;
  const { id } = typedReq.params;
  const payload = typedReq.body;

  const entries = Object.entries(payload).filter(
    ([_, value]) => value !== undefined,
  );
  if (entries.length === 0) {
    return res.status(400).json({
      status: "fail",
      message: "At least one valid field must be provided for update",
    });
  }

  const fields: string[] = [];
  const values: unknown[] = [];
  let index = 1;

  for (const [key, value] of entries) {
    fields.push(`${key} = $${index++}`);
    values.push(value);
  }

  values.push(id);
  const queryText = `UPDATE users SET ${fields.join(", ")} WHERE id = $${index} RETURNING *`;

  const { rows } = await db.query<UserRow>(queryText, values);

  if (rows.length === 0) {
    return res.status(404).json({ status: "fail", message: "User not found" });
  }

  const isSocketRequest =
    (req as { __socketRequest?: boolean }).__socketRequest === true;
  if (!isSocketRequest) {
    broadcast("user_patched", rows[0]);
  }

  return res.status(200).json(rows);
});

export const deleteUser = catchAsync(async (req, res) => {
  const typedReq = req as unknown as TypedRequest<
    ValidatedIdParam,
    CreateUserBody
  >;
  const { id } = typedReq.params;

  const { rows } = await db.query<UserRow>(
    "DELETE FROM users WHERE id = $1 RETURNING *",
    [id],
  );

  if (rows.length === 0) {
    return res.status(404).json({ status: "fail", message: "User not found" });
  }

  const isSocketRequest =
    (req as { __socketRequest?: boolean }).__socketRequest === true;
  if (!isSocketRequest) {
    const deletedUser = rows[0];
    broadcast("user_deleted", { id: deletedUser.id, email: deletedUser.email });
  }

  return res.status(200).json(rows[0]);
});
