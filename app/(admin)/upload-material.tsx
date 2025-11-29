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
import { router, useLocalSearchParams } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { apiService } from '@/services/api';
import type { Course, Subject } from '@/types';

export default function UploadMaterialScreen() {
  const { courseId } = useLocalSearchParams<{ courseId?: string }>();
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string>(courseId || '');
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedFile, setSelectedFile] = useState<any>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    type: 'pdf' as 'pdf' | 'video' | 'document' | 'link',
  });

  useEffect(() => {
    loadCourses();
  }, []);

  useEffect(() => {
    if (courseId) {
      setSelectedCourse(courseId);
    }
  }, [courseId]);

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

  const handlePickFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'video/*', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets[0]) {
        setSelectedFile(result.assets[0]);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick file');
    }
  };

  const handleUpload = async () => {
    if (
      !formData.title.trim() ||
      !selectedCourse ||
      !selectedSubject ||
      !selectedFile
    ) {
      Alert.alert('Error', 'Please fill in all required fields and select a file');
      return;
    }

    setIsUploading(true);
    try {
      await apiService.uploadMaterial(
        selectedSubject,
        selectedFile.uri,
        {
          title: formData.title.trim(),
          description: formData.description.trim(),
          type: formData.type,
        }
      );
      Alert.alert('Success', 'Material uploaded successfully', [
        {
          text: 'OK',
          onPress: () => router.back(),
        },
      ]);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to upload material');
    } finally {
      setIsUploading(false);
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
            Upload Study Material
          </ThemedText>

          <View style={styles.form}>
            <View style={styles.inputContainer}>
              <ThemedText style={styles.label}>
                Material Title <ThemedText style={styles.required}>*</ThemedText>
              </ThemedText>
              <TextInput
                style={styles.input}
                placeholder="Enter material title"
                placeholderTextColor="#999"
                value={formData.title}
                onChangeText={(text) => setFormData({ ...formData, title: text })}
              />
            </View>

            <View style={styles.inputContainer}>
              <ThemedText style={styles.label}>Description</ThemedText>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Enter material description"
                placeholderTextColor="#999"
                value={formData.description}
                onChangeText={(text) => setFormData({ ...formData, description: text })}
                multiline
                numberOfLines={4}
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
                Material Type <ThemedText style={styles.required}>*</ThemedText>
              </ThemedText>
              <View style={styles.typeContainer}>
                {(['pdf', 'video', 'document', 'link'] as const).map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.typeButton,
                      formData.type === type && styles.typeButtonSelected,
                    ]}
                    onPress={() => setFormData({ ...formData, type })}
                  >
                    <ThemedText
                      style={[
                        styles.typeButtonText,
                        formData.type === type && styles.typeButtonTextSelected,
                      ]}
                    >
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </ThemedText>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.inputContainer}>
              <ThemedText style={styles.label}>
                File <ThemedText style={styles.required}>*</ThemedText>
              </ThemedText>
              <TouchableOpacity
                style={styles.fileButton}
                onPress={handlePickFile}
              >
                <ThemedText style={styles.fileButtonText}>
                  {selectedFile ? selectedFile.name : 'Select File'}
                </ThemedText>
              </TouchableOpacity>
              {selectedFile && (
                <ThemedText style={styles.fileInfo}>
                  Selected: {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                </ThemedText>
              )}
            </View>

            <TouchableOpacity
              style={[styles.button, (isUploading || isLoading) && styles.buttonDisabled]}
              onPress={handleUpload}
              disabled={isUploading || isLoading}
            >
              {isUploading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <ThemedText style={styles.buttonText}>Upload Material</ThemedText>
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
    minHeight: 100,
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
  typeContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeButton: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#f9f9f9',
  },
  typeButtonSelected: {
    borderColor: Colors.light.tint,
    backgroundColor: '#e3f2fd',
  },
  typeButtonText: {
    fontSize: 14,
  },
  typeButtonTextSelected: {
    color: Colors.light.tint,
    fontWeight: '600',
  },
  fileButton: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 16,
    backgroundColor: '#f9f9f9',
    alignItems: 'center',
  },
  fileButtonText: {
    fontSize: 16,
    color: Colors.light.tint,
    fontWeight: '600',
  },
  fileInfo: {
    fontSize: 12,
    opacity: 0.7,
    marginTop: 8,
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

