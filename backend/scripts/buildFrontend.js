/**
 * Runs automatically after `npm install` (postinstall).
 * On Render (env RENDER is set) it also installs and builds the React app into ../frontend/dist,
 * so the single web service can serve it. Locally it does nothing, so development stays fast.
 */
import { execSync } from 'child_process';

if (!process.env.RENDER) {
  process.exit(0);
}

const run = (cmd) => {
  console.log(`> ${cmd}`);
  execSync(cmd, { stdio: 'inherit' });
};

run('npm install --prefix ../frontend --include=dev');
run('npm run build --prefix ../frontend');
