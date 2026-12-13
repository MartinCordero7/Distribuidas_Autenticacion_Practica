import { Router } from 'express';
import type { Pool, QueryResultRow } from 'pg';
import { z } from 'zod';
import { missing } from './errors.js';

export const statuses = ['pending', 'in_progress', 'completed'] as const;
export const priorities = ['low', 'medium', 'high'] as const;

const fields = {
  title: z.string().trim().min(1, 'Escribe un título.').max(120, 'Usa hasta 120 caracteres.'),
  description: z.string().trim().max(2000, 'Usa hasta 2000 caracteres.'),
  status: z.enum(statuses, { error: 'Selecciona un estado válido.' }),
  priority: z.enum(priorities, { error: 'Selecciona una prioridad válida.' }),
};
export const createTask = z.strictObject({
  ...fields,
  description: fields.description.default(''),
  status: fields.status.default('pending'),
  priority: fields.priority.default('medium'),
});
export const updateTask = z.strictObject(fields).partial().refine(
  (patch) => Object.keys(patch).length > 0, 'Envía al menos un campo.',
);
const taskId = z.uuid({ error: 'El identificador de la tarea es inválido.' });

export interface Task extends QueryResultRow {
  id: string;
  ownerUid: string;
  title: string;
  description: string;
  status: typeof statuses[number];
  priority: typeof priorities[number];
  createdAt: Date;
  updatedAt: Date;
}

const taskColumns = 'id, owner_uid AS "ownerUid", title, description, status, priority, created_at AS "createdAt", updated_at AS "updatedAt"';

export class TaskRepository {
  constructor(private readonly db: Pick<Pool, 'query'>) {}

  async list(ownerUid: string) {
    const result = await this.db.query<Task>(
      `SELECT ${taskColumns} FROM tasks WHERE owner_uid = $1 ORDER BY created_at DESC, id DESC`, [ownerUid],
    );
    return result.rows;
  }

  async create(ownerUid: string, task: z.infer<typeof createTask>) {
    const result = await this.db.query<Task>(
      `INSERT INTO tasks (owner_uid, title, description, status, priority)
       VALUES ($1, $2, $3, $4, $5) RETURNING ${taskColumns}`,
      [ownerUid, task.title, task.description, task.status, task.priority],
    );
    return result.rows[0];
  }

  async read(ownerUid: string, id: string) {
    const result = await this.db.query<Task>(
      `SELECT ${taskColumns} FROM tasks WHERE owner_uid = $1 AND id = $2`, [ownerUid, id],
    );
    return result.rows[0];
  }

  async update(ownerUid: string, id: string, task: z.infer<typeof updateTask>) {
    const result = await this.db.query<Task>(
      `UPDATE tasks
       SET title = COALESCE($3, title), description = COALESCE($4, description),
           status = COALESCE($5, status), priority = COALESCE($6, priority), updated_at = statement_timestamp()
       WHERE owner_uid = $1 AND id = $2 RETURNING ${taskColumns}`,
      [ownerUid, id, task.title ?? null, task.description ?? null, task.status ?? null, task.priority ?? null],
    );
    return result.rows[0];
  }

  async remove(ownerUid: string, id: string) {
    const result = await this.db.query('DELETE FROM tasks WHERE owner_uid = $1 AND id = $2', [ownerUid, id]);
    return result.rowCount === 1;
  }

  async listSystem(page: number, size: number) {
    const result = await this.db.query<Task>(
      `SELECT ${taskColumns} FROM tasks ORDER BY created_at DESC, id DESC LIMIT $1 OFFSET $2`,
      [size + 1, (page - 1) * size],
    );
    return { items: result.rows.slice(0, size), hasNext: result.rows.length > size };
  }

  async countByStatus() {
    const result = await this.db.query<{ status: Task['status']; count: number }>(
      'SELECT status, count(*)::int AS count FROM tasks GROUP BY status',
    );
    const counts = { pending: 0, in_progress: 0, completed: 0 };
    for (const row of result.rows) counts[row.status] = row.count;
    return { ...counts, total: counts.pending + counts.in_progress + counts.completed };
  }
}

export function tasksRouter(tasks: TaskRepository) {
  const router = Router();
  router.get('/', async (_req, res) => {
    res.json({ data: await tasks.list(res.locals.identity.uid) });
  });
  router.post('/', async (req, res) => {
    const task = await tasks.create(res.locals.identity.uid, createTask.parse(req.body));
    res.status(201).location(`/api/tasks/${task.id}`).json({ data: task });
  });
  router.get('/:id', async (req, res) => {
    const task = await tasks.read(res.locals.identity.uid, taskId.parse(req.params.id));
    if (!task) throw missing();
    res.json({ data: task });
  });
  router.patch('/:id', async (req, res) => {
    const task = await tasks.update(res.locals.identity.uid, taskId.parse(req.params.id), updateTask.parse(req.body));
    if (!task) throw missing();
    res.json({ data: task });
  });
  router.delete('/:id', async (req, res) => {
    if (!await tasks.remove(res.locals.identity.uid, taskId.parse(req.params.id))) throw missing();
    res.sendStatus(204);
  });
  return router;
}
