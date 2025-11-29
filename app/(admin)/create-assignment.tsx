import React, { useEffect, useState } from 'react';
import {
  ScrollView,
  View,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { apiService } from '@/services/api';
import type { Course, Subject } from '@/types';

export default function CreateAssignmentScreen() {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string>('');
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    deadline: '',
    maxMarks: '',
  });

  useEffect(() => {
    loadCourses();
  }, []);

  useEffect(() => {
    if (selectedCourse) {
      loadSubjects(selectedCourse);
    } else {
      setSubjects([]);
      setSelectedSubject('');
    }
  }, [selectedCourse]);

  const loadCourses = async () => {
    try {
      const data = await apiService.getAllCourses();
      setCourses(data);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to load courses');
    }
  };

  const loadSubjects = async (courseId: string) => {
    try {
      const course = await apiService.getCourseDetails(courseId);
      setSubjects(course.subjects);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to load subjects');
    }
  };

  const handleCreate = async () => {
    if (
      !formData.title.trim() ||
      !formData.description.trim() ||
      !formData.deadline ||
      !formData.maxMarks ||
      !selectedCourse ||
      !selectedSubject
    ) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    const maxMarksNum = parseInt(formData.maxMarks, 10);
    if (isNaN(maxMarksNum) || maxMarksNum <= 0) {
      Alert.alert('Error', 'Please enter a valid number for max marks');
      return;
    }

    setIsLoading(true);
    try {
      await apiService.createAssignment({
        title: formData.title.trim(),
        description: formData.description.trim(),
        deadline: formData.deadline,
        maxMarks: maxMarksNum,
        courseId: selectedCourse,
        subjectId: selectedSubject,
      });
      Alert.alert('Success', 'Assignment created successfully', [
        {
          text: 'OK',
          onPress: () => router.back(),
        },
      ]);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to create assignment');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <ThemedView style={styles.content}>
          <ThemedText type="title" style={styles.title}>
            Create New Assignment
          </ThemedText>

          <View style={styles.form}>
            <View style={styles.inputContainer}>
              <ThemedText style={styles.label}>
                Assignment Title <ThemedText style={styles.required}>*</ThemedText>
              </ThemedText>
              <TextInput
                style={styles.input}
                placeholder="Enter assignment title"
                placeholderTextColor="#999"
                value={formData.title}
                onChangeText={(text) => setFormData({ ...formData, title: text })}
              />
            </View>

            <View style={styles.inputContainer}>
              <ThemedText style={styles.label}>
                Description <ThemedText style={styles.required}>*</ThemedText>
              </ThemedText>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Enter assignment description"
                placeholderTextColor="#999"
                value={formData.description}
                onChangeText={(text) => setFormData({ ...formData, description: text })}
                multiline
                numberOfLines={6}
                textAlignVertical="top"
              />
            </View>

            <View style={styles.inputContainer}>
              <ThemedText style={styles.label}>
                Course <ThemedText style={styles.required}>*</ThemedText>
              </ThemedText>
              <View style={styles.pickerContainer}>
                {courses.map((course) => (
                  <TouchableOpacity
                    key={course.id}
                    style={[
                      styles.pickerOption,
                      selectedCourse === course.id && styles.pickerOptionSelected,
                    ]}
                    onPress={() => setSelectedCourse(course.id)}
                  >
                    <ThemedText
                      style={[
                        styles.pickerOptionText,
                        selectedCourse === course.id && styles.pickerOptionTextSelected,
                      ]}
                    >
                      {course.name}
                    </ThemedText>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {selectedCourse && (
              <View style={styles.inputContainer}>
                <ThemedText style={styles.label}>
                  Subject <ThemedText style={styles.required}>*</ThemedText>
                </ThemedText>
                <View style={styles.pickerContainer}>
                  {subjects.map((subject) => (
                    <TouchableOpacity
                      key={subject.id}
                      style={[
                        styles.pickerOption,
                        selectedSubject === subject.id && styles.pickerOptionSelected,
                      ]}
                      onPress={() => setSelectedSubject(subject.id)}
                    >
                      <ThemedText
                        style={[
                          styles.pickerOptionText,
                          selectedSubject === subject.id && styles.pickerOptionTextSelected,
                        ]}
                      >
                        {subject.name}
                      </ThemedText>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            <View style={styles.inputContainer}>
              <ThemedText style={styles.label}>
                Deadline <ThemedText style={styles.required}>*</ThemedText>
              </ThemedText>
              <TextInput
                style={styles.input}
                placeholder="YYYY-MM-DDTHH:mm (e.g., 2024-12-31T23:59)"
                placeholderTextColor="#999"
                value={formData.deadline}
                onChangeText={(text) => setFormData({ ...formData, deadline: text })}
              />
              <ThemedText style={styles.hint}>
                Format: YYYY-MM-DDTHH:mm (e.g., 2024-12-31T23:59)
              </ThemedText>
            </View>

            <View style={styles.inputContainer}>
              <ThemedText style={styles.label}>
                Max Marks <ThemedText style={styles.required}>*</ThemedText>
              </ThemedText>
              <TextInput
                style={styles.input}
                placeholder="Enter maximum marks"
                placeholderTextColor="#999"
                value={formData.maxMarks}
                onChangeText={(text) => setFormData({ ...formData, maxMarks: text })}
                keyboardType="numeric"
              />
            </View>

            <TouchableOpacity
              style={[styles.button, isLoading && styles.buttonDisabled]}
              onPress={handleCreate}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <ThemedText style={styles.buttonText}>Create Assignment</ThemedText>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => router.back()}
            >
              <ThemedText style={styles.cancelButtonText}>Cancel</ThemedText>
            </TouchableOpacity>
          </View>
        </ThemedView>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    flex: 1,
    padding: 24,
  },
  title: {
    fontSize: 28,
    marginBottom: 32,
  },
  form: {
    width: '100%',
  },
  inputContainer: {
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  required: {
    color: '#ff4444',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#f9f9f9',
  },
  textArea: {
    minHeight: 120,
  },
  pickerContainer: {
    gap: 8,
  },
  pickerOption: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#f9f9f9',
  },
  pickerOptionSelected: {
    borderColor: Colors.light.tint,
    backgroundColor: '#e3f2fd',
  },
  pickerOptionText: {
    fontSize: 16,
  },
  pickerOptionTextSelected: {
    color: Colors.light.tint,
    fontWeight: '600',
  },
  hint: {
    fontSize: 12,
    opacity: 0.6,
    marginTop: 4,
  },
  button: {
    backgroundColor: Colors.light.tint,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  cancelButton: {
    alignItems: 'center',
  },
  cancelButtonText: {
    color: Colors.light.tint,
    fontSize: 14,
  },
});


