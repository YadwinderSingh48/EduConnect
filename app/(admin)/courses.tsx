import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { apiService } from '@/services/api';
import type { Course } from '@/types';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    RefreshControl,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function AdminCoursesScreen() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    // Redirect if not admin
    if (user?.role !== 'admin') {
      router.replace('/(tabs)');
      return;
    }
    loadCourses();
  }, [user]);

  const loadCourses = async () => {
    try {
      const data = await apiService.getAllCourses();
      setCourses(data);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to load courses');
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadCourses();
  };

  const handleDeleteCourse = (course: Course) => {
    Alert.alert(
      'Delete Course',
      `Are you sure you want to delete "${course.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await apiService.deleteCourse(course.id);
              setCourses((prev) => prev.filter((c) => c.id !== course.id));
              Alert.alert('Success', 'Course deleted successfully');
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to delete course');
            }
          },
        },
      ]
    );
  };

  if (isLoading) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={{ paddingTop: insets.top }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <ThemedView style={styles.content}>
          <View style={styles.header}>
            <ThemedText type="title" style={styles.title}>
              Course Management
            </ThemedText>
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => router.push('/(admin)/create')}
            >
              <ThemedText style={styles.addButtonText}>+ Create Content</ThemedText>
            </TouchableOpacity>
          </View>

          {courses.length === 0 ? (
            <View style={styles.emptyContainer}>
              <ThemedText style={styles.emptyText}>No courses</ThemedText>
            </View>
          ) : (
            courses.map((course) => (
              <View key={course.id} style={styles.courseCard}>
                <View style={styles.courseContent}>
                  <ThemedText type="defaultSemiBold" style={styles.courseName}>
                    {course.name}
                  </ThemedText>
                  <ThemedText style={styles.courseDescription} numberOfLines={2}>
                    {course.description}
                  </ThemedText>
                  <View style={styles.courseMeta}>
                    <ThemedText style={styles.metaText}>
                      Instructor: {course.instructor}
                    </ThemedText>
                    <ThemedText style={styles.metaText}>
                      {course.subjects.length} Subject{course.subjects.length !== 1 ? 's' : ''}
                    </ThemedText>
                    <ThemedText style={styles.metaText}>
                      {course.enrolledStudents.length} Student{course.enrolledStudents.length !== 1 ? 's' : ''}
                    </ThemedText>
                  </View>
                </View>
                <View style={styles.courseActions}>
                  <TouchableOpacity
                    style={styles.editButton}
                    onPress={() => router.push(`/course/${course.id}`)}
                  >
                    <ThemedText style={styles.editButtonText}>View</ThemedText>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.editButton, { backgroundColor: '#9c27b0' }]}
                    onPress={() => router.push('/(admin)/create')}
                  >
                    <ThemedText style={styles.editButtonText}>Add Content</ThemedText>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => handleDeleteCourse(course)}
                  >
                    <ThemedText style={styles.deleteButtonText}>Delete</ThemedText>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </ThemedView>
      </ScrollView>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    flex: 1,
  },
  addButton: {
    backgroundColor: Colors.light.tint,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  courseCard: {
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  courseContent: {
    marginBottom: 12,
  },
  courseName: {
    fontSize: 18,
    marginBottom: 8,
  },
  courseDescription: {
    fontSize: 14,
    opacity: 0.7,
    marginBottom: 12,
  },
  courseMeta: {
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    opacity: 0.6,
  },
  courseActions: {
    flexDirection: 'column',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: '#ddd',
    paddingTop: 12,
  },
  editButton: {
    flex: 1,
    backgroundColor: Colors.light.tint,
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  editButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  deleteButton: {
    flex: 1,
    backgroundColor: '#ff4444',
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  deleteButtonText: {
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
  },
});

