import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { apiService } from '@/services/api';
import type { Course, Enrollment, User } from '@/types';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Modal,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Switch,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function UsersScreen() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [users, setUsers] = useState<User[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [courses, setCourses] = useState<Course[]>([]);
  const [userEnrollments, setUserEnrollments] = useState<Enrollment[]>([]);
  const [isLoadingCourses, setIsLoadingCourses] = useState(false);

  useEffect(() => {
    // Redirect if not admin
    if (user?.role !== 'admin') {
      router.replace('/(tabs)');
      return;
    }
    loadUsers();
  }, [user]);

  const loadUsers = async (query?: string) => {
    try {
      const params: any = {};
      if (query) {
        params.search = query;
      }
      const data = await apiService.getAllUsers(params);
      setUsers(data);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to load users');
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadUsers(searchQuery);
  };

  const handleSearch = (text: string) => {
    setSearchQuery(text);
    loadUsers(text);
  };

  const toggleUserStatus = async (userId: string, currentStatus: boolean) => {
    try {
      const updatedUser = await apiService.updateUserStatus(userId, !currentStatus);
      setUsers((prev) => prev.map((u) => (u.id === userId ? updatedUser : u)));
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to update user status');
    }
  };

  const handleResetPassword = async (userId: string, userName: string) => {
    Alert.alert(
      'Reset Password',
      `Are you sure you want to reset password for ${userName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await apiService.resetUserPassword(userId);
              Alert.alert(
                'Password Reset',
                `Temporary password: ${result.tempPassword}\n\nPlease share this with the user.`,
              );
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to reset password');
            }
          },
        },
      ]
    );
  };

  const handleAssignCourses = async (studentUser: User) => {
    if (studentUser.role === 'admin') {
      Alert.alert('Info', 'Admin users cannot be assigned courses');
      return;
    }

    setSelectedUser(studentUser);
    setIsLoadingCourses(true);
    setShowCourseModal(true);

    try {
      const [coursesData, enrollmentsData] = await Promise.all([
        apiService.getAllCourses(),
        apiService.getStudentEnrollments(studentUser.id),
      ]);
      
      console.log('Loaded courses:', coursesData.length);
      console.log('Loaded enrollments:', enrollmentsData.length);
      
      if (coursesData.length === 0) {
        Alert.alert(
          'No Courses',
          'No courses found. Please create a course first before assigning it to students.',
          [{ text: 'OK' }]
        );
      }
      
      setCourses(coursesData);
      setUserEnrollments(enrollmentsData);
    } catch (error: any) {
      console.error('Error loading courses/enrollments:', error);
      const errorMessage = error.message || 'Failed to load courses';
      Alert.alert(
        'Error Loading Courses',
        `${errorMessage}\n\nPlease check:\n- Your internet connection\n- Firestore security rules\n- Admin permissions`,
        [{ text: 'OK' }]
      );
    } finally {
      setIsLoadingCourses(false);
    }
  };

  const handleAssignCourse = async (courseId: string) => {
    if (!selectedUser) return;

    try {
      await apiService.assignCourseToStudent(selectedUser.id, courseId);
      Alert.alert('Success', 'Course assigned successfully');
      // Reload enrollments
      const enrollments = await apiService.getStudentEnrollments(selectedUser.id);
      setUserEnrollments(enrollments);
    } catch (error: any) {
      console.error('Error assigning course:', error);
      const errorMessage = error.message || 'Failed to assign course';
      Alert.alert(
        'Assignment Failed',
        `${errorMessage}\n\nIf you see "permission denied", please check Firestore security rules for the enrollments collection.`,
        [{ text: 'OK' }]
      );
    }
  };

  const handleUnassignCourse = async (courseId: string) => {
    if (!selectedUser) return;

    Alert.alert(
      'Unassign Course',
      'Are you sure you want to unassign this course?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Unassign',
          style: 'destructive',
          onPress: async () => {
            try {
              await apiService.unassignCourseFromStudent(selectedUser.id, courseId);
              Alert.alert('Success', 'Course unassigned successfully');
              // Reload enrollments
              const enrollments = await apiService.getStudentEnrollments(selectedUser.id);
              setUserEnrollments(enrollments);
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to unassign course');
            }
          },
        },
      ]
    );
  };

  const isCourseAssigned = (courseId: string) => {
    return userEnrollments.some((e) => e.courseId === courseId);
  };

  if (isLoading) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
      </ThemedView>
    );
  }

  const filteredUsers = users.filter((user) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      user.name.toLowerCase().includes(query) ||
      user.email.toLowerCase().includes(query) ||
      user.role.toLowerCase().includes(query)
    );
  });

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={{ paddingTop: insets.top }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <ThemedView style={styles.content}>
          <ThemedText type="title" style={styles.title}>
            User Management
          </ThemedText>

          <TextInput
            style={styles.searchInput}
            placeholder="Search users by name, email, or role..."
            placeholderTextColor="#999"
            value={searchQuery}
            onChangeText={handleSearch}
          />

          {filteredUsers.length === 0 ? (
            <View style={styles.emptyContainer}>
              <ThemedText style={styles.emptyText}>No users found</ThemedText>
            </View>
          ) : (
            filteredUsers.map((user) => (
              <View key={user.id} style={styles.userCard}>
                <View style={styles.userInfo}>
                  <ThemedText type="defaultSemiBold" style={styles.userName}>
                    {user.name}
                  </ThemedText>
                  <ThemedText style={styles.userEmail}>{user.email}</ThemedText>
                  <View style={styles.userMeta}>
                    <View
                      style={[
                        styles.roleBadge,
                        user.role === 'admin' && styles.adminBadge,
                      ]}
                    >
                      <ThemedText style={styles.roleText}>
                        {user.role.toUpperCase()}
                      </ThemedText>
                    </View>
                    <View
                      style={[
                        styles.statusBadge,
                        user.isActive ? styles.activeBadge : styles.inactiveBadge,
                      ]}
                    >
                      <ThemedText style={styles.statusText}>
                        {user.isActive ? 'Active' : 'Inactive'}
                      </ThemedText>
                    </View>
                  </View>
                </View>
                <View style={styles.userActions}>
                  <View style={styles.switchContainer}>
                    <ThemedText style={styles.switchLabel}>Active</ThemedText>
                    <Switch
                      value={user.isActive}
                      onValueChange={() => toggleUserStatus(user.id, user.isActive)}
                    />
                  </View>
                  <TouchableOpacity
                    style={styles.resetButton}
                    onPress={() => handleResetPassword(user.id, user.name)}
                  >
                    <ThemedText style={styles.resetButtonText}>Reset Password</ThemedText>
                  </TouchableOpacity>
                  {user.role === 'student' && (
                    <TouchableOpacity
                      style={[styles.resetButton, { backgroundColor: '#4caf50', marginTop: 8 }]}
                      onPress={() => handleAssignCourses(user)}
                    >
                      <ThemedText style={styles.resetButtonText}>Assign Courses</ThemedText>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ))
          )}
        </ThemedView>
      </ScrollView>

      {/* Course Assignment Modal */}
      <Modal
        visible={showCourseModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowCourseModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <ThemedText type="title" style={styles.modalTitle}>
                Assign Courses - {selectedUser?.name}
              </ThemedText>
              <TouchableOpacity
                onPress={() => setShowCourseModal(false)}
                style={styles.closeButton}
              >
                <ThemedText style={styles.closeButtonText}>✕</ThemedText>
              </TouchableOpacity>
            </View>

            {isLoadingCourses ? (
              <View style={styles.modalLoading}>
                <ActivityIndicator size="large" color={Colors.light.tint} />
              </View>
            ) : (
              <ScrollView style={styles.modalScrollView}>
                {courses.length === 0 ? (
                  <View style={styles.emptyContainer}>
                    <ThemedText style={styles.emptyText}>
                      No courses available
                    </ThemedText>
                    <ThemedText style={styles.emptySubtext}>
                      Create a course first from the Dashboard or Courses tab
                    </ThemedText>
                    <TouchableOpacity
                      style={styles.createButton}
                      onPress={() => {
                        setShowCourseModal(false);
                        router.push('/(admin)/create-course');
                      }}
                    >
                      <ThemedText style={styles.createButtonText}>Create Course</ThemedText>
                    </TouchableOpacity>
                  </View>
                ) : (
                  courses.map((course) => {
                    const isAssigned = isCourseAssigned(course.id);
                    return (
                      <View key={course.id} style={styles.courseItem}>
                        <View style={styles.courseItemInfo}>
                          <ThemedText type="defaultSemiBold" style={styles.courseItemName}>
                            {course.name}
                          </ThemedText>
                          <ThemedText style={styles.courseItemDescription} numberOfLines={2}>
                            {course.description}
                          </ThemedText>
                          {isAssigned && (
                            <ThemedText style={styles.assignedBadge}>✓ Assigned</ThemedText>
                          )}
                        </View>
                        <TouchableOpacity
                          style={[
                            styles.assignButton,
                            isAssigned && styles.unassignButton,
                          ]}
                          onPress={() =>
                            isAssigned
                              ? handleUnassignCourse(course.id)
                              : handleAssignCourse(course.id)
                          }
                        >
                          <ThemedText style={styles.assignButtonText}>
                            {isAssigned ? 'Unassign' : 'Assign'}
                          </ThemedText>
                        </TouchableOpacity>
                      </View>
                    );
                  })
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    padding: 16,
  },
  title: {
    fontSize: 28,
    marginBottom: 20,
  },
  searchInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#f9f9f9',
    marginBottom: 20,
  },
  userCard: {
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  userInfo: {
    marginBottom: 12,
  },
  userName: {
    fontSize: 18,
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    opacity: 0.7,
    marginBottom: 8,
  },
  userMeta: {
    flexDirection: 'row',
    gap: 8,
  },
  roleBadge: {
    backgroundColor: '#ddd',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  adminBadge: {
    backgroundColor: '#ffcccc',
  },
  roleText: {
    fontSize: 12,
    fontWeight: '600',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  activeBadge: {
    backgroundColor: '#ccffcc',
  },
  inactiveBadge: {
    backgroundColor: '#ffcccc',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  userActions: {
    borderTopWidth: 1,
    borderTopColor: '#ddd',
    paddingTop: 12,
    gap: 8,
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  switchLabel: {
    fontSize: 14,
  },
  resetButton: {
    backgroundColor: Colors.light.tint,
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  resetButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    opacity: 0.5,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    opacity: 0.4,
    textAlign: 'center',
    marginBottom: 20,
  },
  createButton: {
    backgroundColor: Colors.light.tint,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  createButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
    paddingBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    flex: 1,
  },
  closeButton: {
    padding: 8,
  },
  closeButtonText: {
    fontSize: 24,
    color: '#666',
  },
  modalLoading: {
    padding: 40,
    alignItems: 'center',
  },
  modalScrollView: {
    maxHeight: 500,
  },
  courseItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  courseItemInfo: {
    flex: 1,
    marginRight: 12,
  },
  courseItemName: {
    fontSize: 16,
    marginBottom: 4,
  },
  courseItemDescription: {
    fontSize: 12,
    opacity: 0.7,
    marginBottom: 4,
  },
  assignedBadge: {
    fontSize: 12,
    color: '#4caf50',
    fontWeight: '600',
    marginTop: 4,
  },
  assignButton: {
    backgroundColor: Colors.light.tint,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  unassignButton: {
    backgroundColor: '#ff4444',
  },
  assignButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});

