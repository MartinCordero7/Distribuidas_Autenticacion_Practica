import { initializeFirebase } from '../src/firebase.js';
import { changeAdminRole } from '../src/admin-role.js';

async function run() {
  const [action, identifier, extra] = process.argv.slice(2);
  if (!identifier || extra || (action !== 'grant' && action !== 'revoke')) {
    console.error('Uso: admin-role.js grant|revoke uid:<UID> | email:<correo>');
    process.exitCode = 2;
    return;
  }
  await changeAdminRole(initializeFirebase(), action, identifier);
  console.log(action === 'grant' ? 'Rol ADMIN asignado.' : 'Rol ADMIN retirado.');
}

run().catch(() => {
  console.error('No se completó la operación. Verifica el identificador, Firebase y los permisos. Puedes repetir el comando.');
  process.exitCode = 1;
});
