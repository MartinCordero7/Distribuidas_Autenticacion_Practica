import { expect, test } from '@playwright/test';
import { bearer, emulatorAuth, register, testEmail, testPassword } from './fixtures';

test('CP08, CP09 y CP10 crear, editar, completar y eliminar desde el panel', async ({ page }) => {
  await register(page, testEmail('tareas'), testPassword());
  await page.getByRole('link', { name: 'Nueva tarea' }).click();
  await page.getByLabel('Título').fill('Preparar la defensa');
  await page.getByLabel('Descripción').fill('Ensayar los flujos de autenticación.');
  await page.getByLabel('Prioridad').selectOption('high');
  await page.getByRole('button', { name: 'Crear tarea' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Tarea creada.' })).toBeVisible();
  await expect(page.getByRole('row', { name: /Preparar la defensa/ })).toContainText('Alta');

  await page.getByRole('link', { name: 'Editar tarea: Preparar la defensa' }).click();
  await page.getByLabel('Título').fill('Ensayar la defensa');
  await page.getByLabel('Estado').selectOption('in_progress');
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Cambios guardados.' })).toBeVisible();
  await expect(page.getByRole('row', { name: /Ensayar la defensa/ })).toContainText('En progreso');
  await page.getByRole('button', { name: 'Marcar como completada: Ensayar la defensa' }).click();
  await expect(page.getByRole('row', { name: /Ensayar la defensa/ })).toContainText('Completada');

  await page.getByRole('button', { name: 'Eliminar tarea: Ensayar la defensa' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancelar' }).click();
  await expect(page.getByRole('row', { name: /Ensayar la defensa/ })).toBeVisible();
  await page.getByRole('button', { name: 'Eliminar tarea: Ensayar la defensa' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Eliminar tarea' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Tarea eliminada.' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Aún no tienes tareas' })).toBeVisible();
  await expect(page.getByRole('row', { name: /Ensayar la defensa/ })).toHaveCount(0);
});

test('CP11 el propietario lo decide el backend y los demás reciben 404', async ({ request }) => {
  const owner = await emulatorAuth(request, 'signUp', testEmail('propietario'), testPassword());
  const other = await emulatorAuth(request, 'signUp', testEmail('otra-cuenta'), testPassword());
  const rejected = await request.post('/api/tasks', {
    headers: bearer(owner.idToken), data: { title: 'Tarea', ownerUid: other.localId },
  });
  expect(rejected.status()).toBe(400);

  const created = await request.post('/api/tasks', {
    headers: bearer(owner.idToken), data: { title: 'Tarea personal' },
  });
  expect(created.status()).toBe(201);
  const { data: task } = await created.json();
  expect(task.ownerUid).toBe(owner.localId);
  const path = `/api/tasks/${task.id}`;
  const headers = bearer(other.idToken);
  const listed = await request.get('/api/tasks', { headers });
  expect(await listed.json()).toEqual({ data: [] });
  expect((await request.get(path, { headers })).status()).toBe(404);
  expect((await request.patch(path, { headers, data: { title: 'Otro título' } })).status()).toBe(404);
  expect((await request.delete(path, { headers })).status()).toBe(404);
  const ownerRead = await request.get(path, { headers: bearer(owner.idToken) });
  expect((await ownerRead.json()).data.title).toBe('Tarea personal');
  expect((await request.delete(path, { headers: bearer(owner.idToken) })).status()).toBe(204);
});
