import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { apiService } from '@/services/api';
import type { Course } from '@/types';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';

export default function CourseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [course, setCourse] = useState<Course | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (id) {
      loadCourse();
    }
  }, [id]);

  const loadCourse = async () => {
    try {
      const data = await apiService.getCourseDetails(id);
      setCourse(data);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to load course details');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading || !course) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
      </ThemedView>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <ThemedView style={styles.content}>
        {course.thumbnail && (
          <Image source={{ uri: course.thumbnail }} style={styles.thumbnail} />
        )}
        
        <ThemedText type="title" style={styles.title}>
          {course.name}
        </ThemedText>
        
        <ThemedText style={styles.description}>{course.description}</ThemedText>
        
        <View style={styles.info}>
          <ThemedText style={styles.infoText}>
            <ThemedText style={styles.infoLabel}>Instructor: </ThemedText>
            {course.instructor}
          </ThemedText>
          <ThemedText style={styles.infoText}>
            <ThemedText style={styles.infoLabel}>Subjects: </ThemedText>
            {course.subjects.length}
          </ThemedText>
        </View>

        {/* Subjects */}
        <View style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            Subjects
          </ThemedText>
          {course.subjects.map((subject) => (
            <View key={subject.id} style={styles.subjectCard}>
              <ThemedText type="defaultSemiBold" style={styles.subjectName}>
                {subject.name}
              </ThemedText>
              <ThemedText style={styles.subjectDescription} numberOfLines={2}>
                {subject.description}
              </ThemedText>
              
              <View style={styles.subjectStats}>
                <ThemedText style={styles.statText}>
                  {subject.materials.length} Material{subject.materials.length !== 1 ? 's' : ''}
                </ThemedText>
                <ThemedText style={styles.statText}>
                  {subject.assignments.length} Assignment{subject.assignments.length !== 1 ? 's' : ''}
                </ThemedText>
              </View>

              <View style={styles.subjectActions}>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => router.push(`/materials/${subject.id}?courseId=${id}`)}
                >
                  <ThemedText style={styles.actionButtonText}>View Materials</ThemedText>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => router.push('/(tabs)/assignments')}
                >
                  <ThemedText style={styles.actionButtonText}>View Assignments</ThemedText>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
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
  thumbnail: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    marginBottom: 16,
    backgroundColor: '#ddd',
  },
  title: {
    fontSize: 28,
    marginBottom: 12,
  },
  description: {
    fontSize: 16,
    opacity: 0.7,
    marginBottom: 16,
  },
  info: {
    gap: 8,
    marginBottom: 24,
    padding: 16,
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
  },
  infoText: {
    fontSize: 14,
  },
  infoLabel: {
    fontWeight: '600',
  },
  section: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 16,
  },
  subjectCard: {
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  subjectName: {
    fontSize: 18,
    marginBottom: 8,
  },
  subjectDescription: {
    fontSize: 14,
    opacity: 0.7,
    marginBottom: 12,
  },
  subjectStats: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
  },
  statText: {
    fontSize: 12,
    opacity: 0.6,
  },
  subjectActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  actionButton: {
    flex: 1,
    backgroundColor: Colors.light.tint,
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});

