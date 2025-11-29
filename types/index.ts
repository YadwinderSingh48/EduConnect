export type UserRole = 'student' | 'admin';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  profilePicture?: string;
  createdAt: string;
  isActive: boolean;
}

export interface AuthResponse {
  user: User;
  token: string;
  refreshToken: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  name: string;
  role?: UserRole;
}

export interface Course {
  id: string;
  name: string;
  description: string;
  instructor: string;
  thumbnail?: string;
  subjects: Subject[];
  enrolledStudents: string[];
  schedule?: ClassSchedule;
  createdAt: string;
}

export interface Subject {
  id: string;
  name: string;
  description: string;
  courseId: string;
  materials: StudyMaterial[];
  assignments: Assignment[];
}

export interface StudyMaterial {
  id: string;
  title: string;
  description: string;
  type: 'pdf' | 'video' | 'document' | 'link';
  fileUrl?: string;
  videoUrl?: string;
  linkUrl?: string;
  subjectId: string;
  uploadedAt: string;
  uploadedBy: string;
  fileSize?: number;
}

export interface Assignment {
  id: string;
  title: string;
  description: string;
  subjectId: string;
  courseId: string;
  deadline: string;
  maxMarks: number;
  documents?: string[];
  submissions: AssignmentSubmission[];
  createdAt: string;
  createdBy: string;
}

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  studentId: string;
  submittedAt: string;
  fileUrl: string;
  status: 'submitted' | 'graded' | 'late';
  marks?: number;
  feedback?: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'alert' | 'deadline' | 'assignment';
  userId?: string;
  courseId?: string;
  assignmentId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface LiveClass {
  id: string;
  title: string;
  description: string;
  courseId: string;
  subjectId: string;
  meetingLink: string;
  scheduledAt: string;
  duration: number;
  instructor: string;
  status: 'scheduled' | 'ongoing' | 'completed';
}

export interface ClassSchedule {
  dayOfWeek: number; // 0-6 (Sunday-Saturday)
  startTime: string;
  endTime: string;
  meetingLink?: string;
}

export interface Profile {
  id: string;
  userId: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  dateOfBirth?: string;
  profilePicture?: string;
  bio?: string;
}

export interface Enrollment {
  id: string;
  studentId: string;
  courseId: string;
  enrolledAt: string;
  status: 'active' | 'completed' | 'dropped';
}

