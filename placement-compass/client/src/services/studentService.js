import api from './api';

export const createStudentProfile = async (payload) => {
  const { data } = await api.post('/student/profile', payload);
  return data;
};

export const getStudentProfile = async () => {
  const { data } = await api.get('/student/profile');
  return data;
};

export const updateStudentProfile = async (payload) => {
  const { data } = await api.put('/student/profile', payload);
  return data;
};

export const getAcademicRecords = async () => {
  const { data } = await api.get('/student/academic-records');
  return data;
};

export const createAcademicRecord = async (payload) => {
  const { data } = await api.post('/student/academic-records', payload);
  return data;
};

export const updateAcademicRecord = async (id, payload) => {
  const { data } = await api.put(`/student/academic-records/${id}`, payload);
  return data;
};

export const deleteAcademicRecord = async (id) => {
  const { data } = await api.delete(`/student/academic-records/${id}`);
  return data;
};

export const getAdminStudents = async (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
  );
  const { data } = await api.get('/admin/students', { params: cleanParams });
  return data;
};

export const getAdminStudentById = async (id) => {
  const { data } = await api.get(`/admin/students/${id}`);
  return data;
};

export const updateAdminStudentStatus = async (id, isActive) => {
  const { data } = await api.put(`/admin/students/${id}/status`, { isActive });
  return data;
};

export const getAdminStudentStats = async () => {
  const { data } = await api.get('/admin/students/stats');
  return data;
};
