const BASE = 'http://localhost:3000/api';
const email = `e2e-${Date.now()}@metio.test`;
const password = 'password123';

const results = [];
function check(name, ok, extra = '') {
  results.push({ name, ok, extra });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`);
}

async function json(res) {
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return text;
  }
}

const reg = await fetch(`${BASE}/auth/register`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password, displayName: 'E2E Тест' }),
});
const regBody = await json(reg);
check('register 201', reg.status === 201, `status=${reg.status}`);
check('register returns devToken', typeof regBody?.devToken === 'string');

const verify = await fetch(`${BASE}/auth/verify-email`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ token: regBody.devToken }),
});
check('verify-email 200', verify.status === 200, `status=${verify.status}`);

const login = await fetch(`${BASE}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password }),
});
const loginBody = await json(login);
const setCookie = login.headers.getSetCookie?.() ?? [];
const cookie = setCookie.map((c) => c.split(';')[0]).join('; ');
check('login 200', login.status === 200, `status=${login.status}`);
check('login sets refresh cookie', cookie.includes('metio_rt='));
check('login returns accessToken', typeof loginBody?.accessToken === 'string');
check('login returns user', loginBody?.user?.email === email);
check('user has avatarColor', /^#[0-9A-Fa-f]{6}$/.test(loginBody?.user?.avatarColor ?? ''));

const auth = { Authorization: `Bearer ${loginBody.accessToken}` };

const me = await fetch(`${BASE}/me`, { headers: auth });
const meBody = await json(me);
check('GET /me 200', me.status === 200, `status=${me.status}`);
check('me email matches', meBody?.email === email);

const sessions = await fetch(`${BASE}/me/sessions`, { headers: auth });
const sessionsBody = await json(sessions);
check('GET /me/sessions 200', sessions.status === 200);
check('one current session', Array.isArray(sessionsBody) && sessionsBody.some((s) => s.current));

const patch = await fetch(`${BASE}/me`, {
  method: 'PATCH',
  headers: { ...auth, 'Content-Type': 'application/json' },
  body: JSON.stringify({ displayName: 'E2E Обновлён', avatarColor: '#818CF8' }),
});
const patchBody = await json(patch);
check('PATCH /me 200', patch.status === 200, `status=${patch.status}`);
check('profile updated', patchBody?.displayName === 'E2E Обновлён' && patchBody?.avatarColor === '#818CF8');

const refresh = await fetch(`${BASE}/auth/refresh`, {
  method: 'POST',
  headers: { Cookie: cookie },
});
const refreshBody = await json(refresh);
const refreshCookie =
  (refresh.headers.getSetCookie?.() ?? []).map((c) => c.split(';')[0]).join('; ') ||
  cookie;
check('refresh 200', refresh.status === 200, `status=${refresh.status}`);
check('refresh returns new accessToken', typeof refreshBody?.accessToken === 'string' && refreshBody.accessToken !== loginBody.accessToken);

const logout = await fetch(`${BASE}/auth/logout`, {
  method: 'POST',
  headers: {
    Cookie: refreshCookie,
    Authorization: `Bearer ${refreshBody.accessToken}`,
  },
});
check('logout 204', logout.status === 204, `status=${logout.status}`);

const afterLogout = await fetch(`${BASE}/me`, {
  headers: { Authorization: `Bearer ${refreshBody.accessToken}` },
});
check('session revoked after logout (401)', afterLogout.status === 401, `status=${afterLogout.status}`);

const forgot = await fetch(`${BASE}/auth/password/forgot`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email }),
});
const forgotBody = await json(forgot);
check('forgot 202', forgot.status === 202, `status=${forgot.status}`);
check('forgot returns devToken', typeof forgotBody?.devToken === 'string');

const newPassword = 'newpassword456';
const reset = await fetch(`${BASE}/auth/password/reset`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ token: forgotBody.devToken, password: newPassword }),
});
check('reset 200', reset.status === 200, `status=${reset.status}`);

const oldLogin = await fetch(`${BASE}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password }),
});
check('old password rejected (401)', oldLogin.status === 401, `status=${oldLogin.status}`);

const newLogin = await fetch(`${BASE}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password: newPassword }),
});
check('new password accepted (200)', newLogin.status === 200, `status=${newLogin.status}`);

const dup = await fetch(`${BASE}/auth/register`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password, displayName: 'Дубль' }),
});
check('duplicate email 409', dup.status === 409, `status=${dup.status}`);

const badLogin = await fetch(`${BASE}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password: 'wrong-password' }),
});
check('wrong password 401', badLogin.status === 401, `status=${badLogin.status}`);

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (failed.length) process.exit(1);
