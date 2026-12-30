import 'dotenv/config';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Student from '../models/Student.js';
import AcademicRecord from '../models/AcademicRecord.js';
import RefreshToken from '../models/RefreshToken.js';

const TEST_PORT = 5056;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}/api`;

const parseCookies = (setCookieHeaders = []) => {
  const jar = {};
  for (const header of setCookieHeaders) {
    const [pair] = header.split(';');
    const eqIndex = pair.indexOf('=');
    if (eqIndex > 0) {
      jar[pair.slice(0, eqIndex).trim()] = pair.slice(eqIndex + 1).trim();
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
  if (body !== undefined) {
    reqHeaders['Content-Type'] = 'application/json';
  }
  const cookieStr = formatCookieHeader(jar);
  if (cookieStr) {
    reqHeaders.Cookie = cookieStr;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: reqHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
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
    'p3.student.a@placementcompass.edu',
    'p3.student.b@placementcompass.edu',
    'p3.recruiter@acme.com',
  ];

  try {
    await waitForServer();
    await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);

    // Clean up any leftover test data
    const oldUsers = await User.find({ email: { $in: testEmails } }).select('_id');
    const oldUserIds = oldUsers.map((u) => u._id);
    if (oldUserIds.length > 0) {
      const oldStudents = await Student.find({ userId: { $in: oldUserIds } }).select('_id');
      const oldStudentIds = oldStudents.map((s) => s._id);
      await AcademicRecord.deleteMany({ studentId: { $in: oldStudentIds } });
      await Student.deleteMany({ _id: { $in: oldStudentIds } });
      await RefreshToken.deleteMany({ user: { $in: oldUserIds } });
      await User.deleteMany({ _id: { $in: oldUserIds } });
    }

    // 1. Unauthenticated requests rejected
    const unauthProfile = await request('/student/profile');
    assert.equal(unauthProfile.status, 401);
    const unauthAdmin = await request('/admin/students');
    assert.equal(unauthAdmin.status, 401);

    // 2. Register Student A & Student B + Recruiter
    const regA = await request('/auth/register', {
      method: 'POST',
      body: {
        name: 'Aarav Test',
        email: 'p3.student.a@placementcompass.edu',
        department: 'CSE',
        password: 'Password123!',
      },
    });
    assert.equal(regA.status, 201);
    const jarA = regA.jar;

    const regB = await request('/auth/register', {
      method: 'POST',
      body: {
        name: 'Bhavna Test',
        email: 'p3.student.b@placementcompass.edu',
        department: 'ECE',
        password: 'Password123!',
      },
    });
    assert.equal(regB.status, 201);
    const jarB = regB.jar;

    const regRec = await request('/auth/register/recruiter', {
      method: 'POST',
      body: {
        name: 'Recruiter Test',
        companyName: 'Acme Corp',
        email: 'p3.recruiter@acme.com',
        password: 'Password123!',
      },
    });
    assert.equal(regRec.status, 201);
    const jarRec = regRec.jar;

    // 3. Invalid CGPA & percentage rejected
    const invalidProfile = await request('/student/profile', {
      method: 'POST',
      jar: jarA,
      headers: { 'X-CSRF-Token': jarA.pc_csrf_token },
      body: {
        usn: '1RV22CS901',
        phone: '9876543210',
        dateOfBirth: '2004-05-15',
        address: { street: '1st Main', city: 'Bengaluru', state: 'KA', postalCode: '560001' },
        branch: 'CSE',
        graduationYear: 2026,
        tenthPercentage: 110, // invalid > 100
        twelfthPercentage: 90,
        currentCGPA: 12, // invalid > 10
      },
    });
    assert.equal(invalidProfile.status, 400);

    // 4. Create Student A profile
    const createA = await request('/student/profile', {
      method: 'POST',
      jar: jarA,
      headers: { 'X-CSRF-Token': jarA.pc_csrf_token },
      body: {
        usn: '1RV22CS901',
        phone: '9876543210',
        dateOfBirth: '2004-05-15',
        address: { street: '1st Main', city: 'Bengaluru', state: 'KA', postalCode: '560001' },
        branch: 'CSE',
        graduationYear: 2026,
        tenthPercentage: 92.5,
        twelfthPercentage: 90.0,
        currentCGPA: 8.9,
        activeBacklogs: 0,
        historyBacklogs: 0,
      },
    });
    assert.equal(createA.status, 201);
    assert.equal(createA.data.profile.profileCompleted, true);
    const studentAId = createA.data.profile._id;

    // 5. View & Update Student A profile
    const getA = await request('/student/profile', { jar: jarA });
    assert.equal(getA.status, 200);
    assert.equal(getA.data.profile.usn, '1RV22CS901');

    const updateA = await request('/student/profile', {
      method: 'PUT',
      jar: jarA,
      headers: { 'X-CSRF-Token': jarA.pc_csrf_token },
      body: { currentCGPA: 9.1 },
    });
    assert.equal(updateA.status, 200);
    assert.equal(updateA.data.profile.currentCGPA, 9.1);

    // 6. Duplicate USN rejected for Student B
    const dupUsn = await request('/student/profile', {
      method: 'POST',
      jar: jarB,
      headers: { 'X-CSRF-Token': jarB.pc_csrf_token },
      body: {
        usn: '1RV22CS901',
        phone: '9123456789',
        dateOfBirth: '2004-06-20',
        address: { street: '2nd Cross', city: 'Mysuru', state: 'KA', postalCode: '570001' },
        branch: 'ECE',
        graduationYear: 2026,
        tenthPercentage: 88,
        twelfthPercentage: 86,
        currentCGPA: 8.2,
      },
    });
    assert.equal(dupUsn.status, 409);

    // Create valid profile for Student B
    const createB = await request('/student/profile', {
      method: 'POST',
      jar: jarB,
      headers: { 'X-CSRF-Token': jarB.pc_csrf_token },
      body: {
        usn: '1RV22EC902',
        phone: '9123456789',
        dateOfBirth: '2004-06-20',
        address: { street: '2nd Cross', city: 'Mysuru', state: 'KA', postalCode: '570001' },
        branch: 'ECE',
        graduationYear: 2026,
        tenthPercentage: 88,
        twelfthPercentage: 86,
        currentCGPA: 8.2,
      },
    });
    assert.equal(createB.status, 201);

    // 7. Academic records CRUD + duplicate semester + cross-student denial
    const addRec1 = await request('/student/academic-records', {
      method: 'POST',
      jar: jarA,
      headers: { 'X-CSRF-Token': jarA.pc_csrf_token },
      body: { semester: 1, academicYear: '2022-23', sgpa: 8.8, cgpa: 8.8, backlogs: 0 },
    });
    assert.equal(addRec1.status, 201);
    const recId = addRec1.data.record._id;

    const dupSem = await request('/student/academic-records', {
      method: 'POST',
      jar: jarA,
      headers: { 'X-CSRF-Token': jarA.pc_csrf_token },
      body: { semester: 1, academicYear: '2022-23', sgpa: 9.0, cgpa: 9.0, backlogs: 0 },
    });
    assert.equal(dupSem.status, 409);

    // Student B cannot modify or delete Student A's academic record
    const crossUpdate = await request(`/student/academic-records/${recId}`, {
      method: 'PUT',
      jar: jarB,
      headers: { 'X-CSRF-Token': jarB.pc_csrf_token },
      body: { sgpa: 5.0 },
    });
    assert.equal(crossUpdate.status, 403);

    const crossDelete = await request(`/student/academic-records/${recId}`, {
      method: 'DELETE',
      jar: jarB,
      headers: { 'X-CSRF-Token': jarB.pc_csrf_token },
    });
    assert.equal(crossDelete.status, 403);

    // Student A updates & deletes own record
    const updRec = await request(`/student/academic-records/${recId}`, {
      method: 'PUT',
      jar: jarA,
      headers: { 'X-CSRF-Token': jarA.pc_csrf_token },
      body: { sgpa: 9.2, cgpa: 9.2 },
    });
    assert.equal(updRec.status, 200);
    assert.equal(updRec.data.record.sgpa, 9.2);

    const delRec = await request(`/student/academic-records/${recId}`, {
      method: 'DELETE',
      jar: jarA,
      headers: { 'X-CSRF-Token': jarA.pc_csrf_token },
    });
    assert.equal(delRec.status, 200);

    // 8. Student and Recruiter denied admin student APIs
    const studAdmin = await request('/admin/students', { jar: jarA });
    assert.equal(studAdmin.status, 403);
    const recAdmin = await request('/admin/students', { jar: jarRec });
    assert.equal(recAdmin.status, 403);

    // 9. Admin login, search, filter, details, status toggle, stats
    const adminLogin = await request('/auth/login', {
      method: 'POST',
      body: {
        email: process.env.ADMIN_EMAIL,
        password: process.env.ADMIN_PASSWORD,
      },
    });
    assert.equal(adminLogin.status, 200);
    const adminJar = adminLogin.jar;

    const searchUsn = await request('/admin/students?search=1RV22CS901', { jar: adminJar });
    assert.equal(searchUsn.status, 200);
    assert.equal(searchUsn.data.students.length, 1);

    const filterCgpa = await request('/admin/students?minCgpa=9.0&branch=CSE', {
      jar: adminJar,
    });
    assert.equal(filterCgpa.status, 200);
    assert.equal(filterCgpa.data.students.length, 1);

    const detailsRes = await request(`/admin/students/${studentAId}`, { jar: adminJar });
    assert.equal(detailsRes.status, 200);
    assert.equal(detailsRes.data.student.usn, '1RV22CS901');

    const deactivateRes = await request(`/admin/students/${studentAId}/status`, {
      method: 'PUT',
      jar: adminJar,
      headers: { 'X-CSRF-Token': adminJar.pc_csrf_token },
      body: { isActive: false },
    });
    assert.equal(deactivateRes.status, 200);
    assert.equal(deactivateRes.data.user.isActive, false);

    const reactivateRes = await request(`/admin/students/${studentAId}/status`, {
      method: 'PUT',
      jar: adminJar,
      headers: { 'X-CSRF-Token': adminJar.pc_csrf_token },
      body: { isActive: true },
    });
    assert.equal(reactivateRes.status, 200);
    assert.equal(reactivateRes.data.user.isActive, true);

    const statsRes = await request('/admin/students/stats', { jar: adminJar });
    assert.equal(statsRes.status, 200);
    assert.ok(statsRes.data.stats.totalProfiles >= 2);

    console.log('ALL PHASE 3 STUDENT MANAGEMENT & SECURITY TESTS PASSED!');
  } finally {
    const cleanupUsers = await User.find({ email: { $in: testEmails } }).select('_id');
    const cleanupUserIds = cleanupUsers.map((u) => u._id);
    if (cleanupUserIds.length > 0) {
      const cleanupStudents = await Student.find({
        userId: { $in: cleanupUserIds },
      }).select('_id');
      const cleanupStudentIds = cleanupStudents.map((s) => s._id);
      await AcademicRecord.deleteMany({ studentId: { $in: cleanupStudentIds } });
      await Student.deleteMany({ _id: { $in: cleanupStudentIds } });
      await RefreshToken.deleteMany({ user: { $in: cleanupUserIds } });
      await User.deleteMany({ _id: { $in: cleanupUserIds } });
    }
    await mongoose.connection.close();
    serverProc.kill();
  }
};

runTests().catch((err) => {
  console.error('PHASE 3 TEST FAILED:', err);
  process.exit(1);
});
