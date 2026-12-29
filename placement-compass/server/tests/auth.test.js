import 'dotenv/config';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import mongoose from 'mongoose';
import User from '../models/User.js';
import RefreshToken from '../models/RefreshToken.js';
import { generatePasswordResetToken } from '../utils/tokenUtils.js';

const TEST_PORT = 5055;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}/api`;

const parseCookies = (setCookieHeaders = []) => {
  const jar = {};
  for (const header of setCookieHeaders) {
    const [pair] = header.split(';');
    const eqIndex = pair.indexOf('=');
    if (eqIndex > 0) {
      const name = pair.slice(0, eqIndex).trim();
      const val = pair.slice(eqIndex + 1).trim();
      jar[name] = val;
    }
  }
  return jar;
};

const formatCookieHeader = (jar) =>
  Object.entries(jar)
    .filter(([, v]) => Boolean(v))
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');

const request = async (path, { method = 'GET', body, jar = {}, headers = {} } = {}) => {
  const reqHeaders = { ...headers };
  if (body) {
    reqHeaders['Content-Type'] = 'application/json';
  }
  const cookieStr = formatCookieHeader(jar);
  if (cookieStr) {
    reqHeaders.Cookie = cookieStr;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: reqHeaders,
    body: body ? JSON.stringify(body) : undefined,
  });

  const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  const nextJar = { ...jar, ...parseCookies(setCookies) };
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data, jar: nextJar };
};

const waitForServer = async () => {
  for (let i = 0; i < 30; i += 1) {
    try {
      const res = await fetch(`${BASE_URL}/health`);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error('Test server failed to start');
};

const runTests = async () => {
  const serverProc = spawn('node', ['server.js'], {
    env: { ...process.env, PORT: String(TEST_PORT) },
    stdio: 'pipe',
  });

  const testEmails = [
    'test.student@placementcompass.edu',
    'test.recruiter.a@acme.com',
    'test.recruiter.b@globex.com',
  ];

  try {
    await waitForServer();
    await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
    await User.deleteMany({ email: { $in: testEmails } });

    // 1. Unauthorized access rejected
    const unauth = await request('/auth/me');
    assert.equal(unauth.status, 401);

    // 2. Invalid token rejected
    const badToken = await request('/auth/me', {
      jar: { pc_access_token: 'invalid.jwt.token' },
    });
    assert.equal(badToken.status, 401);

    // 3. Student registration + mass assignment / public admin denial
    const regStudent = await request('/auth/register', {
      method: 'POST',
      body: {
        name: 'Test Student',
        email: 'TEST.STUDENT@placementcompass.edu',
        password: 'Password123!',
        role: 'admin', // attempted privilege escalation
      },
    });
    assert.equal(regStudent.status, 201);
    assert.equal(regStudent.data.user.role, 'student');
    assert.equal(regStudent.data.user.email, 'test.student@placementcompass.edu');
    assert.equal(regStudent.data.user.password, undefined);
    let studentJar = regStudent.jar;

    // 4. Duplicate email rejected
    const dupStudent = await request('/auth/register', {
      method: 'POST',
      body: {
        name: 'Dup Student',
        email: 'test.student@placementcompass.edu',
        password: 'Password123!',
      },
    });
    assert.equal(dupStudent.status, 409);

    // 5. Student dashboard allowed, Admin dashboard denied
    const studentDash = await request('/student/dashboard', { jar: studentJar });
    assert.equal(studentDash.status, 200);
    const studentAdminDash = await request('/admin/dashboard', { jar: studentJar });
    assert.equal(studentAdminDash.status, 403);

    // 6. Invalid password rejected with generic error
    const badLogin = await request('/auth/login', {
      method: 'POST',
      body: {
        email: 'test.student@placementcompass.edu',
        password: 'WrongPassword!',
      },
    });
    assert.equal(badLogin.status, 401);
    assert.equal(badLogin.data.message, 'Invalid email or password.');

    // 7. CSRF protection on refresh (missing header -> 403)
    const csrfFail = await request('/auth/refresh', {
      method: 'POST',
      jar: studentJar,
    });
    assert.equal(csrfFail.status, 403);

    // 8. Refresh-token rotation + reuse detection
    const oldRefreshJar = { ...studentJar };
    const refreshed = await request('/auth/refresh', {
      method: 'POST',
      jar: studentJar,
      headers: { 'X-CSRF-Token': studentJar.pc_csrf_token },
    });
    assert.equal(refreshed.status, 200);
    const newJar = refreshed.jar;
    assert.notEqual(newJar.pc_refresh_token, oldRefreshJar.pc_refresh_token);

    // Replaying old refresh token must fail (401) and revoke family
    const reuseAttempt = await request('/auth/refresh', {
      method: 'POST',
      jar: oldRefreshJar,
      headers: { 'X-CSRF-Token': oldRefreshJar.pc_csrf_token },
    });
    assert.equal(reuseAttempt.status, 401);

    // Family was revoked, so even newJar refresh token must now be rejected
    const familyRevoked = await request('/auth/refresh', {
      method: 'POST',
      jar: newJar,
      headers: { 'X-CSRF-Token': newJar.pc_csrf_token },
    });
    assert.equal(familyRevoked.status, 401);

    // 9. Logout & token revocation
    const reLogin = await request('/auth/login', {
      method: 'POST',
      body: {
        email: 'test.student@placementcompass.edu',
        password: 'Password123!',
      },
    });
    assert.equal(reLogin.status, 200);
    studentJar = reLogin.jar;

    const logoutRes = await request('/auth/logout', {
      method: 'POST',
      jar: studentJar,
      headers: { 'X-CSRF-Token': studentJar.pc_csrf_token },
    });
    assert.equal(logoutRes.status, 200);

    const afterLogoutMe = await request('/auth/me', { jar: logoutRes.jar });
    assert.equal(afterLogoutMe.status, 401);

    // 10. Admin login & RBAC
    const adminLogin = await request('/auth/login', {
      method: 'POST',
      body: {
        email: process.env.ADMIN_EMAIL,
        password: process.env.ADMIN_PASSWORD,
      },
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.data.user.role, 'admin');

    const adminDash = await request('/admin/dashboard', { jar: adminLogin.jar });
    assert.equal(adminDash.status, 200);

    const adminStudentDash = await request('/student/dashboard', { jar: adminLogin.jar });
    assert.equal(adminStudentDash.status, 403);

    // 11. Recruiter registration & ownership checks
    const recA = await request('/auth/register/recruiter', {
      method: 'POST',
      body: {
        name: 'Recruiter A',
        companyName: 'Acme Corp',
        email: 'test.recruiter.a@acme.com',
        password: 'Password123!',
      },
    });
    assert.equal(recA.status, 201);
    assert.equal(recA.data.user.role, 'recruiter');

    const recB = await request('/auth/register/recruiter', {
      method: 'POST',
      body: {
        name: 'Recruiter B',
        companyName: 'Globex Inc',
        email: 'test.recruiter.b@globex.com',
        password: 'Password123!',
      },
    });
    assert.equal(recB.status, 201);

    const ownCompany = await request(`/recruiter/company/${recA.data.user.id}`, {
      jar: recA.jar,
    });
    assert.equal(ownCompany.status, 200);

    const otherCompany = await request(`/recruiter/company/${recB.data.user.id}`, {
      jar: recA.jar,
    });
    assert.equal(otherCompany.status, 403);

    // 12. Password reset flow
    const { rawToken, tokenHash, expiresAt } = generatePasswordResetToken();
    await User.updateOne(
      { email: 'test.student@placementcompass.edu' },
      { passwordResetTokenHash: tokenHash, passwordResetExpires: expiresAt }
    );
    const resetRes = await request('/auth/reset-password', {
      method: 'POST',
      body: { token: rawToken, password: 'NewPassword456!' },
    });
    assert.equal(resetRes.status, 200);

    const loginNewPass = await request('/auth/login', {
      method: 'POST',
      body: {
        email: 'test.student@placementcompass.edu',
        password: 'NewPassword456!',
      },
    });
    assert.equal(loginNewPass.status, 200);

    console.log('ALL 12 PHASE 2 SECURITY & RBAC TESTS PASSED!');
  } finally {
    const deletedUsers = await User.find({ email: { $in: testEmails } }).select('_id');
    const deletedIds = deletedUsers.map((u) => u._id);
    if (deletedIds.length > 0) {
      await RefreshToken.deleteMany({ user: { $in: deletedIds } });
      await User.deleteMany({ _id: { $in: deletedIds } });
    }
    await mongoose.connection.close();
    serverProc.kill();
  }
};

runTests().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
