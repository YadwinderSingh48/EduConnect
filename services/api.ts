import type {
    Assignment,
    AssignmentSubmission,
    AuthResponse,
    Course,
    Enrollment,
    LiveClass,
    LoginCredentials,
    Notification,
    Profile,
    RegisterData,
    StudyMaterial,
    Subject,
    User,
} from '@/types';
import {
    createUserWithEmailAndPassword,
    EmailAuthProvider,
    reauthenticateWithCredential,
    sendPasswordResetEmail,
    signInWithEmailAndPassword,
    signOut,
    updatePassword
} from 'firebase/auth';
import {
    addDoc,
    collection,
    deleteDoc,
    doc,
    getDoc,
    getDocs,
    limit,
    orderBy,
    query,
    setDoc,
    Timestamp,
    updateDoc,
    where
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, firestore, storage } from './firebase';

class ApiService {
  // Helper to convert Firestore timestamp to date string
  private timestampToDate(timestamp: Timestamp | Date | string): string {
    if (timestamp instanceof Date) return timestamp.toISOString();
    if (typeof timestamp === 'string') return timestamp;
    return timestamp.toDate().toISOString();
  }

  // Helper to convert Firestore document to typed object
  private docToData<T extends { id: string; [key: string]: any }>(
    docData: any,
    id: string
  ): T {
    const data = { ...docData, id };
    // Convert Firestore timestamps to ISO strings
    Object.keys(data).forEach((key) => {
      if (data[key]?.toDate && typeof data[key].toDate === 'function') {
        data[key] = this.timestampToDate(data[key]);
      }
    });
    return data as T;
  }

  // Authentication
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        credentials.email,
        credentials.password
      );
      
      const userDoc = await getDoc(doc(firestore, 'users', userCredential.user.uid));
      if (!userDoc.exists()) {
        throw new Error('User data not found');
      }

      const userData = this.docToData<User>(userDoc.data(), userCredential.user.uid);
      
      // Firebase handles tokens automatically, we just return user data
      return {
        user: userData,
        token: await userCredential.user.getIdToken(),
        refreshToken: '', // Firebase handles refresh automatically
      };
    } catch (error: any) {
      throw new Error(error.message || 'Login failed');
    }
  }

  async register(data: RegisterData): Promise<AuthResponse> {
    try {
      // Enforce student role only - admin accounts must be created manually
      if (data.role && data.role !== 'student') {
        throw new Error('Admin accounts cannot be created through registration. Please contact administrator.');
      }

      const userCredential = await createUserWithEmailAndPassword(
        auth,
        data.email,
        data.password
      );

      const userData: User = {
        id: userCredential.user.uid,
        email: data.email,
        name: data.name,
        role: 'student', // Always student for new registrations
        createdAt: new Date().toISOString(),
        isActive: true,
      };

      // Create user document in Firestore
      await setDoc(doc(firestore, 'users', userCredential.user.uid), {
        ...userData,
        createdAt: Timestamp.now(),
      });

      // Create profile document
      const profileData: Profile = {
        id: userCredential.user.uid,
        userId: userCredential.user.uid,
        name: data.name,
        email: data.email,
      };
      await setDoc(doc(firestore, 'profiles', userCredential.user.uid), {
        ...profileData,
        createdAt: Timestamp.now(),
      });

      return {
        user: userData,
        token: await userCredential.user.getIdToken(),
        refreshToken: '',
      };
    } catch (error: any) {
      throw new Error(error.message || 'Registration failed');
    }
  }

  async forgotPassword(email: string): Promise<{ message: string }> {
    try {
      await sendPasswordResetEmail(auth, email);
      return { message: 'Password reset email sent' };
    } catch (error: any) {
      throw new Error(error.message || 'Failed to send password reset email');
    }
  }

  async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
    // For Firebase, password reset is handled via email link
    // This method would be used after user clicks the email link
    return { message: 'Password reset link sent to email' };
  }

  async changePassword(oldPassword: string, newPassword: string): Promise<{ message: string }> {
    try {
      const user = auth.currentUser;
      if (!user || !user.email) {
        throw new Error('User not authenticated');
      }

      // Reauthenticate user
      const credential = EmailAuthProvider.credential(user.email, oldPassword);
      await reauthenticateWithCredential(user, credential);

      // Update password
      await updatePassword(user, newPassword);
      return { message: 'Password updated successfully' };
    } catch (error: any) {
      throw new Error(error.message || 'Failed to change password');
    }
  }

  async refreshToken(refreshToken: string): Promise<AuthResponse> {
    // Firebase handles token refresh automatically
    const user = auth.currentUser;
    if (!user) {
      throw new Error('User not authenticated');
    }

    const userDoc = await getDoc(doc(firestore, 'users', user.uid));
    if (!userDoc.exists()) {
      throw new Error('User data not found');
    }

    const userData = this.docToData<User>(userDoc.data(), user.uid);
    return {
      user: userData,
      token: await user.getIdToken(true),
      refreshToken: '',
    };
  }

  async getCurrentUser(): Promise<User> {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('User not authenticated');
    }

    const userDoc = await getDoc(doc(firestore, 'users', user.uid));
    if (!userDoc.exists()) {
      throw new Error('User data not found');
    }

    return this.docToData<User>(userDoc.data(), user.uid);
  }

  // Profile
  async getProfile(): Promise<Profile> {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('User not authenticated');
    }

    const profileDoc = await getDoc(doc(firestore, 'profiles', user.uid));
    if (!profileDoc.exists()) {
      // Return basic profile from user data
      const userDoc = await getDoc(doc(firestore, 'users', user.uid));
      const userData = userDoc.data();
      return {
        id: user.uid,
        userId: user.uid,
        name: userData?.name || '',
        email: user.email || '',
      };
    }

    return this.docToData<Profile>(profileDoc.data(), user.uid);
  }

  async updateProfile(data: Partial<Profile>): Promise<Profile> {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('User not authenticated');
    }

    const updateData: any = { ...data };
    updateData.updatedAt = Timestamp.now();

    await updateDoc(doc(firestore, 'profiles', user.uid), updateData);
    if (data.name) {
      await updateDoc(doc(firestore, 'users', user.uid), { name: data.name });
    }

    const updatedDoc = await getDoc(doc(firestore, 'profiles', user.uid));
    return this.docToData<Profile>(updatedDoc.data(), user.uid);
  }

  // Courses (Student)
  async getEnrolledCourses(): Promise<Course[]> {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('User not authenticated');
    }

    // Query Enrollment collection to get courses assigned to this student
    const enrollmentsSnapshot = await getDocs(
      query(
        collection(firestore, 'enrollments'),
        where('studentId', '==', user.uid),
        where('status', '==', 'active')
      )
    );

    if (enrollmentsSnapshot.empty) {
      return []; // Student has no courses assigned yet
    }

    const courseIds = enrollmentsSnapshot.docs.map((doc) => doc.data().courseId);
    
    // Fetch all enrolled courses
    const courses: Course[] = [];
    for (const courseId of courseIds) {
      const courseDoc = await getDoc(doc(firestore, 'courses', courseId));
      if (courseDoc.exists()) {
        const courseData = this.docToData<Course>(courseDoc.data(), courseId);
        // Load subjects
        const subjectsSnapshot = await getDocs(
          collection(firestore, `courses/${courseId}/subjects`)
        );
        courseData.subjects = subjectsSnapshot.docs.map((subDoc) =>
          this.docToData<Subject>(subDoc.data(), subDoc.id)
        );
        courses.push(courseData);
      }
    }

    return courses;
  }

  async getCourseDetails(courseId: string): Promise<Course> {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('User not authenticated');
    }

    const courseDoc = await getDoc(doc(firestore, 'courses', courseId));
    if (!courseDoc.exists()) {
      throw new Error('Course not found');
    }

    const courseData = this.docToData<Course>(courseDoc.data(), courseId);

    // Check if user is admin
    const userDoc = await getDoc(doc(firestore, 'users', user.uid));
    const isAdmin = userDoc.exists() && userDoc.data()?.role === 'admin';

    // Load subjects with materials and assignments
    const subjectsSnapshot = await getDocs(
      collection(firestore, `courses/${courseId}/subjects`)
    );

    courseData.subjects = await Promise.all(
      subjectsSnapshot.docs.map(async (subDoc) => {
        const subjectData = this.docToData<Subject>(subDoc.data(), subDoc.id);

        // Load materials
        const materialsSnapshot = await getDocs(
          collection(firestore, `courses/${courseId}/subjects/${subDoc.id}/materials`)
        );
        subjectData.materials = materialsSnapshot.docs.map((matDoc) =>
          this.docToData<StudyMaterial>(matDoc.data(), matDoc.id)
        );

        // Load assignments
        const assignmentsSnapshot = await getDocs(
          collection(firestore, `courses/${courseId}/subjects/${subDoc.id}/assignments`)
        );
        subjectData.assignments = await Promise.all(
          assignmentsSnapshot.docs.map(async (assignDoc) => {
            const assignData = this.docToData<Assignment>(assignDoc.data(), assignDoc.id);

            // Load submissions - only for students (their own), or all for admin
            try {
              if (isAdmin) {
                // Admin can see all submissions
                const submissionsSnapshot = await getDocs(
                  collection(
                    firestore,
                    `courses/${courseId}/subjects/${subDoc.id}/assignments/${assignDoc.id}/submissions`
                  )
                );
                assignData.submissions = submissionsSnapshot.docs.map((subDoc) =>
                  this.docToData<AssignmentSubmission>(subDoc.data(), subDoc.id)
                );
              } else {
                // Students can only see their own submissions
                const submissionsSnapshot = await getDocs(
                  query(
                    collection(
                      firestore,
                      `courses/${courseId}/subjects/${subDoc.id}/assignments/${assignDoc.id}/submissions`
                    ),
                    where('studentId', '==', user.uid)
                  )
                );
                assignData.submissions = submissionsSnapshot.docs.map((subDoc) =>
                  this.docToData<AssignmentSubmission>(subDoc.data(), subDoc.id)
                );
              }
            } catch (submissionError) {
              console.warn('Error loading submissions:', submissionError);
              assignData.submissions = [];
            }

            return assignData;
          })
        );

        return subjectData;
      })
    );

    return courseData;
  }

  // Study Materials
  async getStudyMaterials(subjectId: string): Promise<StudyMaterial[]> {
    // This would need courseId too - for now, search all courses
    const coursesSnapshot = await getDocs(collection(firestore, 'courses'));
    const allMaterials: StudyMaterial[] = [];

    for (const courseDoc of coursesSnapshot.docs) {
      const materialsSnapshot = await getDocs(
        query(
          collection(firestore, `courses/${courseDoc.id}/subjects/${subjectId}/materials`),
          where('subjectId', '==', subjectId)
        )
      );
      allMaterials.push(
        ...materialsSnapshot.docs.map((doc) =>
          this.docToData<StudyMaterial>(doc.data(), doc.id)
        )
      );
    }

    return allMaterials;
  }

  async downloadMaterial(materialId: string): Promise<{ downloadUrl: string }> {
    const storageRef = ref(storage, `materials/${materialId}`);
    const downloadUrl = await getDownloadURL(storageRef);
    return { downloadUrl };
  }

  // Assignments (Student)
  async getAssignments(courseId?: string): Promise<Assignment[]> {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('User not authenticated');
    }

    // Check if user is admin
    const userDoc = await getDoc(doc(firestore, 'users', user.uid));
    const isAdmin = userDoc.exists() && userDoc.data()?.role === 'admin';

    // Get all enrolled courses if courseId not specified
    // For admin, get all courses; for students, get enrolled courses
    const courses = courseId
      ? [courseId]
      : isAdmin
      ? (await this.getAllCourses()).map((c) => c.id)
      : (await this.getEnrolledCourses()).map((c) => c.id);

    const allAssignments: Assignment[] = [];

    for (const cId of courses) {
      const subjectsSnapshot = await getDocs(
        collection(firestore, `courses/${cId}/subjects`)
      );

      for (const subDoc of subjectsSnapshot.docs) {
        const assignmentsSnapshot = await getDocs(
          collection(firestore, `courses/${cId}/subjects/${subDoc.id}/assignments`)
        );

        for (const assignDoc of assignmentsSnapshot.docs) {
          const assignData = this.docToData<Assignment>(assignDoc.data(), assignDoc.id);
          assignData.courseId = cId;
          assignData.subjectId = subDoc.id;

          // Load submissions - for students, load their own submissions
          // For admin, load count of all submissions (for display in list)
          if (!isAdmin) {
            const submissionsSnapshot = await getDocs(
              query(
                collection(
                  firestore,
                  `courses/${cId}/subjects/${subDoc.id}/assignments/${assignDoc.id}/submissions`
                ),
                where('studentId', '==', user.uid)
              )
            );
            assignData.submissions = submissionsSnapshot.docs.map((subDoc) =>
              this.docToData<AssignmentSubmission>(subDoc.data(), subDoc.id)
            );
          } else {
            // For admin, just get count of all submissions (don't load full data to save resources)
            try {
              const submissionsSnapshot = await getDocs(
                collection(
                  firestore,
                  `courses/${cId}/subjects/${subDoc.id}/assignments/${assignDoc.id}/submissions`
                )
              );
              // Store count in a way that's compatible with the UI
              assignData.submissions = Array(submissionsSnapshot.size).fill(null) as any[];
            } catch (submissionError) {
              console.warn('Error loading submission count:', submissionError);
              assignData.submissions = [];
            }
          }

          allAssignments.push(assignData);
        }
      }
    }

    return allAssignments;
  }

  async getAssignmentDetails(assignmentId: string): Promise<Assignment> {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('User not authenticated');
    }

    try {
      // Check if user is admin first
      const userDoc = await getDoc(doc(firestore, 'users', user.uid));
      const isAdmin = userDoc.exists() && userDoc.data()?.role === 'admin';
      
      // First, try to get enrolled courses for students (more efficient)
      let coursesToSearch: string[] = [];
      
      // For admin, search all courses directly
      if (isAdmin) {
        const allCoursesSnapshot = await getDocs(collection(firestore, 'courses'));
        coursesToSearch = allCoursesSnapshot.docs.map((doc) => doc.id);
      } else {
        // For students, check enrollments
        try {
          const enrollmentsSnapshot = await getDocs(
            query(
              collection(firestore, 'enrollments'),
              where('studentId', '==', user.uid),
              where('status', '==', 'active')
            )
          );
          coursesToSearch = enrollmentsSnapshot.docs.map((doc) => doc.data().courseId);
        } catch (enrollmentError) {
          console.warn('Error loading enrollments, searching all courses:', enrollmentError);
        }

        // If no enrolled courses, search all courses as fallback
        if (coursesToSearch.length === 0) {
          const allCoursesSnapshot = await getDocs(collection(firestore, 'courses'));
          coursesToSearch = allCoursesSnapshot.docs.map((doc) => doc.id);
        }
      }

      // Search through courses
      for (const courseId of coursesToSearch) {
        try {
          const subjectsSnapshot = await getDocs(
            collection(firestore, `courses/${courseId}/subjects`)
          );

          for (const subDoc of subjectsSnapshot.docs) {
            try {
              const assignDoc = await getDoc(
                doc(
                  firestore,
                  `courses/${courseId}/subjects/${subDoc.id}/assignments/${assignmentId}`
                )
              );

              if (assignDoc.exists()) {
                const assignData = this.docToData<Assignment>(assignDoc.data(), assignmentId);
                assignData.courseId = courseId;
                assignData.subjectId = subDoc.id;

                // Load submissions for current user
                try {
                  const submissionsSnapshot = await getDocs(
                    query(
                      collection(
                        firestore,
                        `courses/${courseId}/subjects/${subDoc.id}/assignments/${assignmentId}/submissions`
                      ),
                      where('studentId', '==', user.uid)
                    )
                  );
                  assignData.submissions = submissionsSnapshot.docs.map((doc) =>
                    this.docToData<AssignmentSubmission>(doc.data(), doc.id)
                  );
                } catch (submissionError) {
                  console.warn('Error loading submissions:', submissionError);
                  assignData.submissions = [];
                }

                return assignData;
              }
            } catch (assignError) {
              console.warn(`Error checking assignment in course ${courseId}, subject ${subDoc.id}:`, assignError);
              continue;
            }
          }
        } catch (subjectError) {
          console.warn(`Error loading subjects for course ${courseId}:`, subjectError);
          continue;
        }
      }

      throw new Error('Assignment not found');
    } catch (error: any) {
      console.error('Error in getAssignmentDetails:', error);
      if (error.message === 'Assignment not found') {
        throw error;
      }
      throw new Error(error.message || 'Failed to load assignment details');
    }
  }

  async submitAssignment(
    assignmentId: string,
    fileUri: string
  ): Promise<AssignmentSubmission> {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('User not authenticated');
    }

    // Find the assignment first
    const assignment = await this.getAssignmentDetails(assignmentId);

    // Upload file to Firebase Storage
    const response = await fetch(fileUri);
    const blob = await response.blob();
    const fileName = `assignments/${assignmentId}/${user.uid}-${Date.now()}.pdf`;
    const storageRef = ref(storage, fileName);
    await uploadBytes(storageRef, blob);
    const fileUrl = await getDownloadURL(storageRef);

    // Create submission document
    const submissionData: Omit<AssignmentSubmission, 'id'> = {
      assignmentId,
      studentId: user.uid,
      submittedAt: new Date().toISOString(),
      fileUrl,
      status: new Date(assignment.deadline) < new Date() ? 'late' : 'submitted',
    };

    const submissionRef = await addDoc(
      collection(
        firestore,
        `courses/${assignment.courseId}/subjects/${assignment.subjectId}/assignments/${assignmentId}/submissions`
      ),
      {
        ...submissionData,
        submittedAt: Timestamp.now(),
      }
    );

    return {
      ...submissionData,
      id: submissionRef.id,
    };
  }

  async getMySubmissions(): Promise<AssignmentSubmission[]> {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('User not authenticated');
    }

    const allSubmissions: AssignmentSubmission[] = [];
    const coursesSnapshot = await getDocs(collection(firestore, 'courses'));

    for (const courseDoc of coursesSnapshot.docs) {
      const subjectsSnapshot = await getDocs(
        collection(firestore, `courses/${courseDoc.id}/subjects`)
      );

      for (const subDoc of subjectsSnapshot.docs) {
        const assignmentsSnapshot = await getDocs(
          collection(firestore, `courses/${courseDoc.id}/subjects/${subDoc.id}/assignments`)
        );

        for (const assignDoc of assignmentsSnapshot.docs) {
          const submissionsSnapshot = await getDocs(
            query(
              collection(
                firestore,
                `courses/${courseDoc.id}/subjects/${subDoc.id}/assignments/${assignDoc.id}/submissions`
              ),
              where('studentId', '==', user.uid)
            )
          );

          allSubmissions.push(
            ...submissionsSnapshot.docs.map((doc) =>
              this.docToData<AssignmentSubmission>(doc.data(), doc.id)
            )
          );
        }
      }
    }

    return allSubmissions;
  }

  // Notifications
  async getNotifications(): Promise<Notification[]> {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('User not authenticated');
    }

    const notificationsSnapshot = await getDocs(
      query(
        collection(firestore, 'notifications'),
        where('userId', '==', user.uid),
        orderBy('createdAt', 'desc')
      )
    );

    return notificationsSnapshot.docs.map((doc) =>
      this.docToData<Notification>(doc.data(), doc.id)
    );
  }

  async markNotificationAsRead(notificationId: string): Promise<Notification> {
    await updateDoc(doc(firestore, 'notifications', notificationId), {
      isRead: true,
      readAt: Timestamp.now(),
    });

    const notificationDoc = await getDoc(doc(firestore, 'notifications', notificationId));
    return this.docToData<Notification>(notificationDoc.data(), notificationId);
  }

  async markAllNotificationsAsRead(): Promise<{ message: string }> {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('User not authenticated');
    }

    const notificationsSnapshot = await getDocs(
      query(collection(firestore, 'notifications'), where('userId', '==', user.uid))
    );

    const batch = notificationsSnapshot.docs.map((doc) =>
      updateDoc(doc.ref, { isRead: true, readAt: Timestamp.now() })
    );

    await Promise.all(batch);
    return { message: 'All notifications marked as read' };
  }

  // Live Classes
  async getLiveClasses(courseId?: string): Promise<LiveClass[]> {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('User not authenticated');
    }

    let q = query(collection(firestore, 'liveClasses'), orderBy('scheduledAt', 'asc'));

    if (courseId) {
      q = query(
        collection(firestore, 'liveClasses'),
        where('courseId', '==', courseId),
        orderBy('scheduledAt', 'asc')
      );
    }

    const classesSnapshot = await getDocs(q);
    return classesSnapshot.docs.map((doc) => this.docToData<LiveClass>(doc.data(), doc.id));
  }

  async getUpcomingClasses(): Promise<LiveClass[]> {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('User not authenticated');
    }

    const now = Timestamp.now();
    const classesSnapshot = await getDocs(
      query(
        collection(firestore, 'liveClasses'),
        where('scheduledAt', '>=', now),
        orderBy('scheduledAt', 'asc'),
        limit(10)
      )
    );

    return classesSnapshot.docs.map((doc) => this.docToData<LiveClass>(doc.data(), doc.id));
  }

  // Admin APIs
  async getAllUsers(params?: {
    search?: string;
    role?: string;
    courseId?: string;
  }): Promise<User[]> {
    let q = query(collection(firestore, 'users'));

    if (params?.role) {
      q = query(q, where('role', '==', params.role));
    }

    const usersSnapshot = await getDocs(q);
    let users = usersSnapshot.docs.map((doc) => this.docToData<User>(doc.data(), doc.id));

    // Filter by search
    if (params?.search) {
      const searchLower = params.search.toLowerCase();
      users = users.filter(
        (u) =>
          u.name.toLowerCase().includes(searchLower) ||
          u.email.toLowerCase().includes(searchLower)
      );
    }

    // Filter by course enrollment
    if (params?.courseId) {
      const courseDoc = await getDoc(doc(firestore, 'courses', params.courseId));
      if (courseDoc.exists()) {
        const courseData = courseDoc.data();
        const enrolledIds = courseData.enrolledStudents || [];
        users = users.filter((u) => enrolledIds.includes(u.id));
      }
    }

    return users;
  }

  async updateUserStatus(userId: string, isActive: boolean): Promise<User> {
    await updateDoc(doc(firestore, 'users', userId), {
      isActive,
      updatedAt: Timestamp.now(),
    });

    const userDoc = await getDoc(doc(firestore, 'users', userId));
    return this.docToData<User>(userDoc.data(), userId);
  }

  async resetUserPassword(userId: string): Promise<{ message: string; tempPassword: string }> {
    // Firebase doesn't allow password reset by admin directly
    // This would need to be handled via Cloud Functions or admin SDK
    const tempPassword = Math.random().toString(36).slice(-12);
    return {
      message: 'Password reset functionality requires Firebase Admin SDK',
      tempPassword,
    };
  }

  async getAllCourses(): Promise<Course[]> {
    try {
      const coursesSnapshot = await getDocs(collection(firestore, 'courses'));

      const courses: Course[] = [];
      for (const courseDoc of coursesSnapshot.docs) {
        try {
          const courseData = this.docToData<Course>(courseDoc.data(), courseDoc.id);
          // Load subjects count
          try {
            const subjectsSnapshot = await getDocs(
              collection(firestore, `courses/${courseDoc.id}/subjects`)
            );
            courseData.subjects = subjectsSnapshot.docs.map((subDoc) =>
              this.docToData<Subject>(subDoc.data(), subDoc.id)
            );
          } catch (subjectsError) {
            console.warn(`Error loading subjects for course ${courseDoc.id}:`, subjectsError);
            courseData.subjects = [];
          }
          courses.push(courseData);
        } catch (courseError) {
          console.warn(`Error processing course ${courseDoc.id}:`, courseError);
          // Continue with other courses
        }
      }

      return courses;
    } catch (error: any) {
      console.error('Error in getAllCourses:', error);
      throw new Error(error.message || 'Failed to fetch courses. Please check your permissions.');
    }
  }

  async createCourse(course: Partial<Course>): Promise<Course> {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('User not authenticated');
    }

    const courseData = {
      ...course,
      instructor: course.instructor || user.uid,
      enrolledStudents: [], // Keep for backward compatibility, but Enrollment collection is primary
      subjects: [],
      createdAt: Timestamp.now(),
    };

    const courseRef = await addDoc(collection(firestore, 'courses'), courseData);
    return this.docToData<Course>(courseData, courseRef.id);
  }

  async updateCourse(courseId: string, course: Partial<Course>): Promise<Course> {
    await updateDoc(doc(firestore, 'courses', courseId), {
      ...course,
      updatedAt: Timestamp.now(),
    });

    const courseDoc = await getDoc(doc(firestore, 'courses', courseId));
    return this.docToData<Course>(courseDoc.data(), courseId);
  }

  async deleteCourse(courseId: string): Promise<{ message: string }> {
    await deleteDoc(doc(firestore, 'courses', courseId));
    return { message: 'Course deleted successfully' };
  }

  async createSubject(courseId: string, subject: Partial<Subject>): Promise<Subject> {
    const subjectData = {
      ...subject,
      courseId,
      materials: [],
      assignments: [],
      createdAt: Timestamp.now(),
    };

    const subjectRef = await addDoc(
      collection(firestore, `courses/${courseId}/subjects`),
      subjectData
    );
    return this.docToData<Subject>(subjectData, subjectRef.id);
  }

  async uploadMaterial(
    subjectId: string,
    fileUri: string,
    material: Partial<StudyMaterial>
  ): Promise<StudyMaterial> {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('User not authenticated');
    }

    // Upload file
    const response = await fetch(fileUri);
    const blob = await response.blob();
    const fileName = `materials/${subjectId}/${Date.now()}-${material.title || 'material'}`;
    const storageRef = ref(storage, fileName);
    await uploadBytes(storageRef, blob);
    const fileUrl = await getDownloadURL(storageRef);

    // Find course and subject
    const coursesSnapshot = await getDocs(collection(firestore, 'courses'));
    let courseId = '';
    for (const courseDoc of coursesSnapshot.docs) {
      const subDoc = await getDoc(
        doc(firestore, `courses/${courseDoc.id}/subjects/${subjectId}`)
      );
      if (subDoc.exists()) {
        courseId = courseDoc.id;
        break;
      }
    }

    if (!courseId) {
      throw new Error('Subject not found');
    }

    const materialData = {
      ...material,
      subjectId,
      fileUrl,
      uploadedAt: Timestamp.now(),
      uploadedBy: user.uid,
    };

    const materialRef = await addDoc(
      collection(firestore, `courses/${courseId}/subjects/${subjectId}/materials`),
      materialData
    );

    return this.docToData<StudyMaterial>(materialData, materialRef.id);
  }

  async deleteMaterial(materialId: string): Promise<{ message: string }> {
    // Find and delete material (would need to search all courses)
    // For simplicity, assuming materialId path is known
    await deleteDoc(doc(firestore, 'materials', materialId));
    return { message: 'Material deleted successfully' };
  }

  async createAssignment(assignment: Partial<Assignment>): Promise<Assignment> {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('User not authenticated');
    }

    if (!assignment.courseId || !assignment.subjectId) {
      throw new Error('Course ID and Subject ID are required');
    }

    const assignmentData = {
      ...assignment,
      createdBy: user.uid,
      submissions: [],
      createdAt: Timestamp.now(),
      deadline: Timestamp.fromDate(new Date(assignment.deadline || Date.now())),
    };

    const assignmentRef = await addDoc(
      collection(
        firestore,
        `courses/${assignment.courseId}/subjects/${assignment.subjectId}/assignments`
      ),
      assignmentData
    );

    return this.docToData<Assignment>(assignmentData, assignmentRef.id);
  }

  async updateAssignment(
    assignmentId: string,
    assignment: Partial<Assignment>
  ): Promise<Assignment> {
    if (!assignment.courseId || !assignment.subjectId) {
      throw new Error('Course ID and Subject ID are required');
    }

    const updateData: any = { ...assignment };
    if (assignment.deadline) {
      updateData.deadline = Timestamp.fromDate(new Date(assignment.deadline));
    }
    updateData.updatedAt = Timestamp.now();

    await updateDoc(
      doc(
        firestore,
        `courses/${assignment.courseId}/subjects/${assignment.subjectId}/assignments/${assignmentId}`
      ),
      updateData
    );

    const assignDoc = await getDoc(
      doc(
        firestore,
        `courses/${assignment.courseId}/subjects/${assignment.subjectId}/assignments/${assignmentId}`
      )
    );
    return this.docToData<Assignment>(assignDoc.data(), assignmentId);
  }

  async deleteAssignment(assignmentId: string): Promise<{ message: string }> {
    // Would need courseId and subjectId - for now, search all courses
    const coursesSnapshot = await getDocs(collection(firestore, 'courses'));

    for (const courseDoc of coursesSnapshot.docs) {
      const subjectsSnapshot = await getDocs(
        collection(firestore, `courses/${courseDoc.id}/subjects`)
      );

      for (const subDoc of subjectsSnapshot.docs) {
        const assignDoc = await getDoc(
          doc(
            firestore,
            `courses/${courseDoc.id}/subjects/${subDoc.id}/assignments/${assignmentId}`
          )
        );

        if (assignDoc.exists()) {
          await deleteDoc(assignDoc.ref);
          return { message: 'Assignment deleted successfully' };
        }
      }
    }

    throw new Error('Assignment not found');
  }

  async getAssignmentSubmissions(assignmentId: string): Promise<AssignmentSubmission[]> {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('User not authenticated');
    }

    // Find assignment first
    const assignment = await this.getAssignmentDetails(assignmentId);
    const submissionsSnapshot = await getDocs(
      collection(
        firestore,
        `courses/${assignment.courseId}/subjects/${assignment.subjectId}/assignments/${assignmentId}/submissions`
      )
    );

    const submissions = submissionsSnapshot.docs.map((doc) =>
      this.docToData<AssignmentSubmission>(doc.data(), doc.id)
    );

    // Load student names for each submission
    const submissionsWithNames = await Promise.all(
      submissions.map(async (submission) => {
        try {
          const studentDoc = await getDoc(doc(firestore, 'users', submission.studentId));
          if (studentDoc.exists()) {
            return {
              ...submission,
              studentName: studentDoc.data().name || 'Unknown',
              studentEmail: studentDoc.data().email || '',
            };
          }
        } catch (error) {
          console.warn('Error loading student data:', error);
        }
        return {
          ...submission,
          studentName: 'Unknown',
          studentEmail: '',
        };
      })
    );

    return submissionsWithNames as AssignmentSubmission[];
  }

  async gradeSubmission(
    assignmentId: string,
    submissionId: string,
    marks: number,
    feedback?: string
  ): Promise<AssignmentSubmission> {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('User not authenticated');
    }

    // Verify user is admin
    const userDoc = await getDoc(doc(firestore, 'users', user.uid));
    if (!userDoc.exists() || userDoc.data().role !== 'admin') {
      throw new Error('Only admins can grade submissions');
    }

    // Find assignment to get path
    const assignment = await this.getAssignmentDetails(assignmentId);

    // Update submission
    const submissionRef = doc(
      firestore,
      `courses/${assignment.courseId}/subjects/${assignment.subjectId}/assignments/${assignmentId}/submissions/${submissionId}`
    );

    await updateDoc(submissionRef, {
      marks,
      feedback: feedback || '',
      status: 'graded',
      gradedAt: Timestamp.now(),
      gradedBy: user.uid,
    });

    // Get updated submission
    const updatedDoc = await getDoc(submissionRef);
    return this.docToData<AssignmentSubmission>(updatedDoc.data(), submissionId);
  }

  async downloadSubmission(submissionId: string): Promise<{ downloadUrl: string }> {
    // Submission fileUrl is already a download URL
    const submissionsSnapshot = await getDocs(
      query(collection(firestore, 'submissions'), where('id', '==', submissionId))
    );

    if (submissionsSnapshot.empty) {
      throw new Error('Submission not found');
    }

    const submission = submissionsSnapshot.docs[0].data();
    return { downloadUrl: submission.fileUrl };
  }

  async createNotification(notification: Partial<Notification>): Promise<Notification> {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('User not authenticated');
    }

    // If userId is not specified, send to all users
    if (!notification.userId) {
      // Get all student users
      const usersSnapshot = await getDocs(
        query(collection(firestore, 'users'), where('role', '==', 'student'))
      );

      // Create notification for each user
      const batch = usersSnapshot.docs.map((userDoc) => {
        const notificationData = {
          ...notification,
          userId: userDoc.id,
          isRead: false,
          createdAt: Timestamp.now(),
        };
        return addDoc(collection(firestore, 'notifications'), notificationData);
      });

      await Promise.all(batch);

      // Return a representative notification (for compatibility)
      const firstNotification = {
        ...notification,
        userId: usersSnapshot.docs[0]?.id || '',
        isRead: false,
        createdAt: new Date().toISOString(),
      };
      return firstNotification as Notification;
    } else {
      // Send to specific user
      const notificationData = {
        ...notification,
        isRead: false,
        createdAt: Timestamp.now(),
      };

      const notificationRef = await addDoc(collection(firestore, 'notifications'), notificationData);
      return this.docToData<Notification>(notificationData, notificationRef.id);
    }
  }

  async getNotificationHistory(): Promise<Notification[]> {
    const notificationsSnapshot = await getDocs(
      query(collection(firestore, 'notifications'), orderBy('createdAt', 'desc'), limit(100))
    );

    return notificationsSnapshot.docs.map((doc) =>
      this.docToData<Notification>(doc.data(), doc.id)
    );
  }

  // Enrollment Management (Admin)
  async assignCourseToStudent(studentId: string, courseId: string): Promise<Enrollment> {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('User not authenticated');
    }

    try {
      // Verify user is admin
      const userDoc = await getDoc(doc(firestore, 'users', user.uid));
      if (!userDoc.exists()) {
        throw new Error('User data not found');
      }
      const userData = userDoc.data();
      if (userData.role !== 'admin') {
        throw new Error('Only admins can assign courses');
      }

      // Verify course exists
      const courseDoc = await getDoc(doc(firestore, 'courses', courseId));
      if (!courseDoc.exists()) {
        throw new Error('Course not found');
      }

      // Check if enrollment already exists
      const existingEnrollments = await getDocs(
        query(
          collection(firestore, 'enrollments'),
          where('studentId', '==', studentId),
          where('courseId', '==', courseId),
          where('status', '==', 'active')
        )
      );

      if (!existingEnrollments.empty) {
        throw new Error('Student is already enrolled in this course');
      }

      const enrollmentData = {
        studentId,
        courseId,
        status: 'active' as const,
        enrolledAt: Timestamp.now(),
      };

      const enrollmentRef = await addDoc(collection(firestore, 'enrollments'), enrollmentData);

      // Also update course's enrolledStudents array for backward compatibility
      try {
        const courseData = courseDoc.data();
        const enrolledStudents = courseData.enrolledStudents || [];
        if (!enrolledStudents.includes(studentId)) {
          await updateDoc(doc(firestore, 'courses', courseId), {
            enrolledStudents: [...enrolledStudents, studentId],
          });
        }
      } catch (updateError) {
        console.warn('Failed to update course enrolledStudents array:', updateError);
        // Don't fail the enrollment if this update fails
      }

      return this.docToData<Enrollment>(enrollmentData, enrollmentRef.id);
    } catch (error: any) {
      console.error('Error in assignCourseToStudent:', error);
      if (error.code === 'permission-denied') {
        throw new Error('Permission denied. Please check Firestore security rules for enrollments collection.');
      }
      throw error;
    }
  }

  async unassignCourseFromStudent(studentId: string, courseId: string): Promise<{ message: string }> {
    // Find and update enrollment
    const enrollmentsSnapshot = await getDocs(
      query(
        collection(firestore, 'enrollments'),
        where('studentId', '==', studentId),
        where('courseId', '==', courseId),
        where('status', '==', 'active')
      )
    );

    if (enrollmentsSnapshot.empty) {
      throw new Error('Enrollment not found');
    }

    // Update enrollment status to 'dropped'
    const enrollmentDoc = enrollmentsSnapshot.docs[0];
    await updateDoc(enrollmentDoc.ref, {
      status: 'dropped',
      droppedAt: Timestamp.now(),
    });

    // Also update course's enrolledStudents array
    const courseDoc = await getDoc(doc(firestore, 'courses', courseId));
    if (courseDoc.exists()) {
      const courseData = courseDoc.data();
      const enrolledStudents = (courseData.enrolledStudents || []).filter(
        (id: string) => id !== studentId
      );
      await updateDoc(doc(firestore, 'courses', courseId), {
        enrolledStudents,
      });
    }

    return { message: 'Course unassigned successfully' };
  }

  async getStudentEnrollments(studentId: string): Promise<Enrollment[]> {
    const enrollmentsSnapshot = await getDocs(
      query(
        collection(firestore, 'enrollments'),
        where('studentId', '==', studentId),
        where('status', '==', 'active')
      )
    );

    return enrollmentsSnapshot.docs.map((doc) =>
      this.docToData<Enrollment>(doc.data(), doc.id)
    );
  }

  async getCourseEnrollments(courseId: string): Promise<Enrollment[]> {
    const enrollmentsSnapshot = await getDocs(
      query(
        collection(firestore, 'enrollments'),
        where('courseId', '==', courseId),
        where('status', '==', 'active')
      )
    );

    return enrollmentsSnapshot.docs.map((doc) =>
      this.docToData<Enrollment>(doc.data(), doc.id)
    );
  }

  // Feedback
  async submitFeedback(feedback: {
    subject: string;
    message: string;
    rating?: number;
  }): Promise<{ message: string }> {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('User not authenticated');
    }

    await addDoc(collection(firestore, 'feedback'), {
      ...feedback,
      userId: user.uid,
      createdAt: Timestamp.now(),
    });

    return { message: 'Feedback submitted successfully' };
  }

  // Logout
  async logout(): Promise<void> {
    await signOut(auth);
  }
}

export const apiService = new ApiService();
