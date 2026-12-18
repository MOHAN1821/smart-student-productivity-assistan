/**
 * End-to-end API smoke test. Run it against a running server:
 *
 *   npm run dev                 (terminal 1)
 *   npm run smoke               (terminal 2)
 *
 * Or against a deployed API:  BASE_URL=https://your-api.onrender.com npm run smoke
 *
 * It creates two throwaway users with random emails, exercises every endpoint,
 * checks that user B cannot see or change user A's tasks, then deletes the tasks it made.
 * Requires Node 18+ (built-in fetch).
 */

const BASE = (process.env.BASE_URL || 'http://127.0.0.1:5000').replace(/\/$/, '') + '/api';
let passed = 0;
let failed = 0;

const today = new Date();
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (n) => { const d = new Date(today); d.setDate(d.getDate() + n); return ymd(d); };
const TODAY = ymd(today);

async function call(method, path, { token, body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  return { status: res.status, data };
}

function check(name, condition, info) {
  if (condition) {
    passed += 1;
    console.log(`  PASS  ${name}`);
  } else {
    failed += 1;
    console.log(`  FAIL  ${name}`, info !== undefined ? JSON.stringify(info) : '');
  }
}

async function run() {
  console.log(`Smoke testing ${BASE}\n`);
  const stamp = Date.now();
  const userA = { name: 'Smoke A', email: `smoke.a.${stamp}@example.com`, password: 'test1234' };
  const userB = { name: 'Smoke B', email: `smoke.b.${stamp}@example.com`, password: 'test1234' };

  let r = await call('GET', '/health');
  check('health check returns 200', r.status === 200, r);

  // ---------- Auth ----------
  r = await call('POST', '/auth/register', { body: { name: '', email: 'bad', password: '1' } });
  check('register rejects invalid input (400)', r.status === 400, r.data);

  r = await call('POST', '/auth/register', { body: userA });
  check('register user A (201)', r.status === 201 && r.data.token, r.data);
  check('register response hides password', r.data?.user && !('password' in r.data.user), r.data?.user);
  const tokenA = r.data?.token;

  r = await call('POST', '/auth/register', { body: userA });
  check('duplicate email rejected (409)', r.status === 409, r.data);

  r = await call('POST', '/auth/login', { body: { email: userA.email, password: 'wrongpass1' } });
  check('login with wrong password rejected (401)', r.status === 401, r.data);

  r = await call('POST', '/auth/login', { body: { email: userA.email.toUpperCase(), password: userA.password } });
  check('login user A (case-insensitive email)', r.status === 200 && r.data.token, r.data);

  r = await call('GET', '/auth/me');
  check('/auth/me without token rejected (401)', r.status === 401, r.data);

  r = await call('GET', '/auth/me', { token: 'not.a.token' });
  check('/auth/me with bad token rejected (401)', r.status === 401, r.data);

  r = await call('GET', '/auth/me', { token: tokenA });
  check('/auth/me returns user A', r.status === 200 && r.data.user.email === userA.email, r.data);

  r = await call('POST', '/auth/register', { body: userB });
  const tokenB = r.data?.token;
  check('register user B', r.status === 201 && tokenB, r.data);

  // ---------- Tasks ----------
  r = await call('POST', '/tasks', { token: tokenA, body: { description: 'no title' } });
  check('create task without title rejected (400)', r.status === 400, r.data);

  r = await call('POST', '/tasks', { token: tokenA, body: { title: 'x', dueDate: TODAY, priority: 'Urgent' } });
  check('create task with invalid priority rejected (400)', r.status === 400, r.data);

  const created = [];
  const samples = [
    { title: 'DBMS assignment', description: 'Normalization questions', priority: 'High', category: 'Assignment', dueDate: TODAY },
    { title: 'Read OS chapter 4', priority: 'Low', category: 'Study', dueDate: addDays(2) },
    { title: 'Old lab record', priority: 'Medium', category: 'Project', dueDate: addDays(-3) },
    { title: 'DSA revision', type: 'study', category: 'Study', dueDate: TODAY, startTime: '18:30', duration: 90 },
  ];
  for (const s of samples) {
    r = await call('POST', '/tasks', { token: tokenA, body: s });
    check(`create "${s.title}" (201)`, r.status === 201 && r.data.task?._id, r.data);
    if (r.data?.task) created.push(r.data.task);
  }

  r = await call('GET', '/tasks', { token: tokenA });
  check('list returns 4 tasks for user A', r.status === 200 && r.data.count === 4, r.data?.count);

  r = await call('GET', '/tasks?search=dbms', { token: tokenA });
  check('search "dbms" finds 1 task', r.data?.count === 1, r.data?.count);

  r = await call('GET', '/tasks?priority=High', { token: tokenA });
  check('filter priority=High finds 1 task', r.data?.count === 1, r.data?.count);

  r = await call('GET', `/tasks?status=overdue&today=${TODAY}`, { token: tokenA });
  check('filter overdue finds 1 task', r.data?.count === 1 && r.data.tasks[0].title === 'Old lab record', r.data?.tasks?.map((t) => t.title));

  r = await call('GET', '/tasks?sort=priority', { token: tokenA });
  check('sort by priority puts High first', r.data?.tasks?.[0]?.priority === 'High', r.data?.tasks?.map((t) => t.priority));

  r = await call('GET', '/tasks?sort=dueDate', { token: tokenA });
  check('sort by due date puts overdue task first', r.data?.tasks?.[0]?.title === 'Old lab record', r.data?.tasks?.map((t) => t.title));

  r = await call('GET', `/tasks?type=study&from=${TODAY}&to=${addDays(6)}`, { token: tokenA });
  check('planner query (type=study, date range) finds 1 session', r.data?.count === 1, r.data?.count);

  const first = created[0];
  r = await call('PUT', `/tasks/${first._id}`, { token: tokenA, body: { title: 'DBMS assignment (updated)', priority: 'Medium' } });
  check('update task', r.status === 200 && r.data.task.title.includes('updated') && r.data.task.priority === 'Medium', r.data);

  r = await call('PATCH', `/tasks/${first._id}/toggle`, { token: tokenA });
  check('toggle marks task completed', r.status === 200 && r.data.task.status === 'completed' && r.data.task.completedAt, r.data);

  r = await call('GET', `/tasks/stats?today=${TODAY}`, { token: tokenA });
  const st = r.data?.stats;
  check('stats: total=4 completed=1 pending=3 overdue=1 productivity=25',
    st && st.total === 4 && st.completed === 1 && st.pending === 3 && st.overdue === 1 && st.productivity === 25, st);
  check('stats: today tasks = 2', r.data?.todayTasks?.length === 2, r.data?.todayTasks?.map((t) => t.title));

  // ---------- Data isolation ----------
  r = await call('GET', '/tasks', { token: tokenB });
  check('user B sees 0 tasks', r.data?.count === 0, r.data?.count);

  r = await call('GET', `/tasks/${first._id}`, { token: tokenB });
  check('user B cannot read user A task (404)', r.status === 404, r.data);

  r = await call('PUT', `/tasks/${first._id}`, { token: tokenB, body: { title: 'hacked' } });
  check('user B cannot update user A task (404)', r.status === 404, r.data);

  r = await call('DELETE', `/tasks/${first._id}`, { token: tokenB });
  check('user B cannot delete user A task (404)', r.status === 404, r.data);

  r = await call('GET', '/tasks/not-an-id', { token: tokenA });
  check('invalid id rejected (400)', r.status === 400, r.data);

  // ---------- Profile ----------
  r = await call('PUT', '/users/profile', { token: tokenA, body: { name: 'Smoke A Renamed' } });
  check('update profile name', r.status === 200 && r.data.user.name === 'Smoke A Renamed', r.data);

  r = await call('PUT', '/users/profile', { token: tokenA, body: { name: '' } });
  check('empty name rejected (400)', r.status === 400, r.data);

  // ---------- Cleanup ----------
  for (const t of created) {
    r = await call('DELETE', `/tasks/${t._id}`, { token: tokenA });
    check(`delete "${t.title}"`, r.status === 200, r.data);
  }

  console.log(`\n${passed} passed, ${failed} failed`);
  console.log('Note: the two smoke-test users remain in the database; delete them in Atlas if you like.');
  process.exit(failed ? 1 : 0);
}

run().catch((err) => {
  console.error('Smoke test crashed:', err.message, err.cause ? `(${err.cause.code || err.cause.message})` : '');
  console.error('Is the backend running at', BASE, '?');
  process.exit(1);
});
