import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { apiService } from '@/services/api';
import type { Course, User } from '@/types';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function AdminDashboardScreen() {
  const { user, logout } = useAuth();
  const insets = useSafeAreaInsets();
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalCourses: 0,
    totalAssignments: 0,
    pendingSubmissions: 0,
  });
  const [recentUsers, setRecentUsers] = useState<User[]>([]);
  const [recentCourses, setRecentCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    // Redirect if not admin
    if (user?.role !== 'admin') {
      router.replace('/(tabs)');
      return;
    }
    loadDashboardData();
  }, [user]);

  const loadDashboardData = async () => {
    try {
      const [usersData, coursesData, assignmentsData] = await Promise.all([
        apiService.getAllUsers(),
        apiService.getAllCourses(),
        apiService.getAssignments(),
      ]);

      // Calculate stats
      const totalUsers = usersData.length;
      const totalCourses = coursesData.length;
      const totalAssignments = assignmentsData.length;
      
      // Count pending submissions
      let pendingSubmissions = 0;
      for (const assignment of assignmentsData) {
        if (assignment.submissions) {
          pendingSubmissions += assignment.submissions.filter(
            (s) => s.status === 'submitted' && !s.marks
          ).length;
        }
      }

      setStats({
        totalUsers,
        totalCourses,
        totalAssignments,
        pendingSubmissions,
      });

      // Get recent users (last 5)
      setRecentUsers(usersData.slice(0, 5));
      
      // Get recent courses (last 5)
      setRecentCourses(coursesData.slice(0, 5));
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to load dashboard data');
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboardData();
  };

  if (isLoading) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
      </ThemedView>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingTop: insets.top }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <ThemedView style={styles.content}>
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <ThemedText type="title" style={styles.greeting}>
              Admin Dashboard
            </ThemedText>
            <ThemedText style={styles.subtitle}>Welcome, {user?.name}</ThemedText>
          </View>
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={async () => {
              if (Platform.OS === 'web') {
                // Use browser's native confirm dialog for web
                const confirmed = window.confirm('Are you sure you want to logout?');
                if (confirmed) {
                  try {
                    await logout();
                    router.replace('/(auth)/login');
                  } catch (error: any) {
                    window.alert(error.message || 'Failed to logout');
                  }
                }
              } else {
                // Use React Native Alert for mobile platforms
                Alert.alert('Logout', 'Are you sure you want to logout?', [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Logout',
                    style: 'destructive',
                    onPress: async () => {
                      try {
                        await logout();
                        router.replace('/(auth)/login');
                      } catch (error: any) {
                        Alert.alert('Error', error.message || 'Failed to logout');
                      }
                    },
                  },
                ]);
              }
            }}
          >
            <ThemedText style={styles.logoutButtonText}>Logout</ThemedText>
          </TouchableOpacity>
        </View>

        {/* Stats Cards */}
        <View style={styles.statsContainer}>
          <TouchableOpacity
            style={styles.statCard}
            onPress={() => router.push('/(admin)/users')}
          >
            <ThemedText type="subtitle" style={styles.statNumber}>
              {stats.totalUsers}
            </ThemedText>
            <ThemedText style={styles.statLabel}>Total Users</ThemedText>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.statCard}
            onPress={() => router.push('/(admin)/courses')}
          >
            <ThemedText type="subtitle" style={styles.statNumber}>
              {stats.totalCourses}
            </ThemedText>
            <ThemedText style={styles.statLabel}>Courses</ThemedText>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.statCard}
            onPress={() => router.push('/(admin)/assignments')}
          >
            <ThemedText type="subtitle" style={styles.statNumber}>
              {stats.totalAssignments}
            </ThemedText>
            <ThemedText style={styles.statLabel}>Assignments</ThemedText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.statCard, styles.pendingCard]}
            onPress={() => router.push('/(admin)/assignments')}
          >
            <ThemedText type="subtitle" style={[styles.statNumber, styles.pendingNumber]}>
              {stats.pendingSubmissions}
            </ThemedText>
            <ThemedText style={styles.statLabel}>Pending Reviews</ThemedText>
          </TouchableOpacity>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            Quick Actions
          </ThemedText>
          <View style={styles.actionsGrid}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => router.push('/(admin)/create-course')}
            >
              <ThemedText style={styles.actionButtonText}>Create Course</ThemedText>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => router.push('/(admin)/create-assignment')}
            >
              <ThemedText style={styles.actionButtonText}>Create Assignment</ThemedText>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => router.push('/(admin)/upload-material')}
            >
              <ThemedText style={styles.actionButtonText}>Upload Material</ThemedText>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => router.push('/(admin)/create-notification')}
            >
              <ThemedText style={styles.actionButtonText}>Send Notification</ThemedText>
            </TouchableOpacity>
          </View>
        </View>

        {/* Recent Users */}
        {recentUsers.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <ThemedText type="subtitle" style={styles.sectionTitle}>
                Recent Users
              </ThemedText>
              <TouchableOpacity onPress={() => router.push('/(admin)/users')}>
                <ThemedText style={styles.seeAll}>See All</ThemedText>
              </TouchableOpacity>
            </View>
            {recentUsers.map((user) => (
              <TouchableOpacity
                key={user.id}
                style={styles.userCard}
                onPress={() => router.push('/(admin)/users')}
              >
                <View style={styles.userCardContent}>
                  <ThemedText type="defaultSemiBold" style={styles.userName}>
                    {user.name}
                  </ThemedText>
                  <ThemedText style={styles.userEmail}>{user.email}</ThemedText>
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
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Recent Courses */}
        {recentCourses.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <ThemedText type="subtitle" style={styles.sectionTitle}>
                Recent Courses
              </ThemedText>
              <TouchableOpacity onPress={() => router.push('/(admin)/courses')}>
                <ThemedText style={styles.seeAll}>See All</ThemedText>
              </TouchableOpacity>
            </View>
            {recentCourses.map((course) => (
              <TouchableOpacity
                key={course.id}
                style={styles.courseCard}
                onPress={() => router.push(`/course/${course.id}`)}
              >
                <View style={styles.courseCardContent}>
                  <ThemedText type="defaultSemiBold" style={styles.courseName}>
                    {course.name}
                  </ThemedText>
                  <ThemedText style={styles.courseDescription} numberOfLines={2}>
                    {course.description}
                  </ThemedText>
                  <ThemedText style={styles.courseMeta}>
                    {course.enrolledStudents.length} enrolled • {course.subjects.length} subjects
                  </ThemedText>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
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
  header: {
    marginBottom: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerContent: {
    flex: 1,
  },
  greeting: {
    fontSize: 28,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    opacity: 0.7,
  },
  logoutButton: {
    backgroundColor: '#ff4444',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  logoutButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 24,
    gap: 12,
  },
  statCard: {
    width: '48%',
    backgroundColor: '#f0f0f0',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  pendingCard: {
    backgroundColor: '#fff3cd',
  },
  statNumber: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  pendingNumber: {
    color: '#ff8800',
  },
  statLabel: {
    fontSize: 12,
    textAlign: 'center',
    opacity: 0.7,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  seeAll: {
    color: Colors.light.tint,
    fontSize: 14,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    minWidth: '48%',
    backgroundColor: Colors.light.tint,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  userCard: {
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  userCardContent: {
    gap: 4,
  },
  userName: {
    fontSize: 16,
  },
  userEmail: {
    fontSize: 14,
    opacity: 0.7,
  },
  roleBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#ddd',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 8,
  },
  adminBadge: {
    backgroundColor: '#ffcccc',
  },
  roleText: {
    fontSize: 12,
    fontWeight: '600',
  },
  courseCard: {
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  courseCardContent: {
    gap: 4,
  },
  courseName: {
    fontSize: 16,
  },
  courseDescription: {
    fontSize: 14,
    opacity: 0.7,
  },
  courseMeta: {
    fontSize: 12,
    opacity: 0.6,
    marginTop: 4,
  },
});

