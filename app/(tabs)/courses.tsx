import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { apiService } from '@/services/api';
import type { Course } from '@/types';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    RefreshControl,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function CoursesScreen() {
  const insets = useSafeAreaInsets();
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadCourses();
  }, []);

  const loadCourses = async () => {
    try {
      const data = await apiService.getEnrolledCourses();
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
        <ThemedText type="title" style={styles.title}>
          My Courses
        </ThemedText>

        {courses.length === 0 ? (
          <View style={styles.emptyContainer}>
            <ThemedText style={styles.emptyText}>
              No courses assigned yet.{'\n'}Please contact your administrator to get enrolled in courses.
            </ThemedText>
          </View>
        ) : (
          courses.map((course) => (
            <TouchableOpacity
              key={course.id}
              style={styles.courseCard}
              onPress={() => router.push(`/course/${course.id}`)}
            >
              {course.thumbnail && (
                <Image source={{ uri: course.thumbnail }} style={styles.courseImage} />
              )}
              <View style={styles.courseContent}>
                <ThemedText type="defaultSemiBold" style={styles.courseName}>
                  {course.name}
                </ThemedText>
                <ThemedText style={styles.courseDescription} numberOfLines={2}>
                  {course.description}
                </ThemedText>
                <View style={styles.courseFooter}>
                  <ThemedText style={styles.instructor}>Instructor: {course.instructor}</ThemedText>
                  <ThemedText style={styles.subjects}>
                    {course.subjects.length} Subject{course.subjects.length !== 1 ? 's' : ''}
                  </ThemedText>
                </View>
              </View>
            </TouchableOpacity>
          ))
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
  title: {
    fontSize: 28,
    marginBottom: 20,
  },
  courseCard: {
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    marginBottom: 16,
    overflow: 'hidden',
  },
  courseImage: {
    width: '100%',
    height: 150,
    backgroundColor: '#ddd',
  },
  courseContent: {
    padding: 16,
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
  courseFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  instructor: {
    fontSize: 12,
    opacity: 0.6,
  },
  subjects: {
    fontSize: 12,
    opacity: 0.6,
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

