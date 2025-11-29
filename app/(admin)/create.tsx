import React, { useState, useEffect } from 'react';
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
import * as DocumentPicker from 'expo-document-picker';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { apiService } from '@/services/api';
import type { Course, Subject, Notification } from '@/types';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type ContentType = 'course' | 'subject' | 'assignment' | 'material' | 'notification';

export default function CreateContentScreen() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<ContentType>('course');
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  
  // Common data
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string>('');
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<any>(null);

  // Course form
  const [courseForm, setCourseForm] = useState({
    name: '',
    description: '',
    instructor: user?.name || '',
  });

  // Subject form
  const [subjectForm, setSubjectForm] = useState({
    name: '',
    description: '',
  });

  // Assignment form
  const [assignmentForm, setAssignmentForm] = useState({
    title: '',
    description: '',
    deadline: '',
    maxMarks: '',
  });

  // Material form
  const [materialForm, setMaterialForm] = useState({
    title: '',
    description: '',
    type: 'pdf' as 'pdf' | 'video' | 'document' | 'link',
  });

  // Notification form
  const [notificationForm, setNotificationForm] = useState({
    title: '',
    message: '',
    type: 'info' as Notification['type'],
  });

  useEffect(() => {
    loadCourses();
  }, []);

  useEffect(() => {
    if (selectedCourse && (activeTab === 'subject' || activeTab === 'assignment' || activeTab === 'material')) {
      loadSubjects(selectedCourse);
    } else {
      setSubjects([]);
      setSelectedSubject('');
    }
  }, [selectedCourse, activeTab]);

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

  const handleCreateCourse = async () => {
    if (!courseForm.name.trim() || !courseForm.description.trim() || !courseForm.instructor.trim()) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    setIsLoading(true);
    try {
      await apiService.createCourse({
        name: courseForm.name.trim(),
        description: courseForm.description.trim(),
        instructor: courseForm.instructor.trim(),
      });
      Alert.alert('Success', 'Course created successfully');
      setCourseForm({ name: '', description: '', instructor: user?.name || '' });
      loadCourses();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to create course');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateSubject = async () => {
    if (!subjectForm.name.trim() || !selectedCourse) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    setIsLoading(true);
    try {
      await apiService.createSubject(selectedCourse, {
        name: subjectForm.name.trim(),
        description: subjectForm.description.trim(),
      });
      Alert.alert('Success', 'Subject created successfully');
      setSubjectForm({ name: '', description: '' });
      setSelectedCourse('');
      loadCourses();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to create subject');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateAssignment = async () => {
    if (
      !assignmentForm.title.trim() ||
      !assignmentForm.description.trim() ||
      !assignmentForm.deadline ||
      !assignmentForm.maxMarks ||
      !selectedCourse ||
      !selectedSubject
    ) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    const maxMarksNum = parseInt(assignmentForm.maxMarks, 10);
    if (isNaN(maxMarksNum) || maxMarksNum <= 0) {
      Alert.alert('Error', 'Please enter a valid number for max marks');
      return;
    }

    setIsLoading(true);
    try {
      await apiService.createAssignment({
        title: assignmentForm.title.trim(),
        description: assignmentForm.description.trim(),
        deadline: assignmentForm.deadline,
        maxMarks: maxMarksNum,
        courseId: selectedCourse,
        subjectId: selectedSubject,
      });
      Alert.alert('Success', 'Assignment created successfully');
      setAssignmentForm({ title: '', description: '', deadline: '', maxMarks: '' });
      setSelectedCourse('');
      setSelectedSubject('');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to create assignment');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUploadMaterial = async () => {
    if (
      !materialForm.title.trim() ||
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
          title: materialForm.title.trim(),
          description: materialForm.description.trim(),
          type: materialForm.type,
        }
      );
      Alert.alert('Success', 'Material uploaded successfully');
      setMaterialForm({ title: '', description: '', type: 'pdf' });
      setSelectedFile(null);
      setSelectedCourse('');
      setSelectedSubject('');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to upload material');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSendNotification = async () => {
    if (!notificationForm.title.trim() || !notificationForm.message.trim()) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    setIsLoading(true);
    try {
      await apiService.createNotification({
        title: notificationForm.title.trim(),
        message: notificationForm.message.trim(),
        type: notificationForm.type,
      });
      Alert.alert('Success', 'Notification sent successfully');
      setNotificationForm({ title: '', message: '', type: 'info' });
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to send notification');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = () => {
    switch (activeTab) {
      case 'course':
        handleCreateCourse();
        break;
      case 'subject':
        handleCreateSubject();
        break;
      case 'assignment':
        handleCreateAssignment();
        break;
      case 'material':
        handleUploadMaterial();
        break;
      case 'notification':
        handleSendNotification();
        break;
    }
  };

  const renderForm = () => {
    switch (activeTab) {
      case 'course':
        return (
          <>
            <View style={styles.inputContainer}>
              <ThemedText style={styles.label}>
                Course Name <ThemedText style={styles.required}>*</ThemedText>
              </ThemedText>
              <TextInput
                style={styles.input}
                placeholder="Enter course name"
                placeholderTextColor="#999"
                value={courseForm.name}
                onChangeText={(text) => setCourseForm({ ...courseForm, name: text })}
              />
            </View>
            <View style={styles.inputContainer}>
              <ThemedText style={styles.label}>
                Description <ThemedText style={styles.required}>*</ThemedText>
              </ThemedText>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Enter course description"
                placeholderTextColor="#999"
                value={courseForm.description}
                onChangeText={(text) => setCourseForm({ ...courseForm, description: text })}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>
            <View style={styles.inputContainer}>
              <ThemedText style={styles.label}>
                Instructor Name <ThemedText style={styles.required}>*</ThemedText>
              </ThemedText>
              <TextInput
                style={styles.input}
                placeholder="Enter instructor name"
                placeholderTextColor="#999"
                value={courseForm.instructor}
                onChangeText={(text) => setCourseForm({ ...courseForm, instructor: text })}
              />
            </View>
          </>
        );

      case 'subject':
        return (
          <>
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
            <View style={styles.inputContainer}>
              <ThemedText style={styles.label}>
                Subject Name <ThemedText style={styles.required}>*</ThemedText>
              </ThemedText>
              <TextInput
                style={styles.input}
                placeholder="Enter subject name"
                placeholderTextColor="#999"
                value={subjectForm.name}
                onChangeText={(text) => setSubjectForm({ ...subjectForm, name: text })}
              />
            </View>
            <View style={styles.inputContainer}>
              <ThemedText style={styles.label}>Description</ThemedText>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Enter subject description"
                placeholderTextColor="#999"
                value={subjectForm.description}
                onChangeText={(text) => setSubjectForm({ ...subjectForm, description: text })}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>
          </>
        );

      case 'assignment':
        return (
          <>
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
                Assignment Title <ThemedText style={styles.required}>*</ThemedText>
              </ThemedText>
              <TextInput
                style={styles.input}
                placeholder="Enter assignment title"
                placeholderTextColor="#999"
                value={assignmentForm.title}
                onChangeText={(text) => setAssignmentForm({ ...assignmentForm, title: text })}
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
                value={assignmentForm.description}
                onChangeText={(text) => setAssignmentForm({ ...assignmentForm, description: text })}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>
            <View style={styles.inputContainer}>
              <ThemedText style={styles.label}>
                Deadline <ThemedText style={styles.required}>*</ThemedText>
              </ThemedText>
              <TextInput
                style={styles.input}
                placeholder="YYYY-MM-DDTHH:mm (e.g., 2024-12-31T23:59)"
                placeholderTextColor="#999"
                value={assignmentForm.deadline}
                onChangeText={(text) => setAssignmentForm({ ...assignmentForm, deadline: text })}
              />
              <View style={styles.hintContainer}>
                <IconSymbol name="info.circle" size={14} color="#666" />
                <ThemedText style={styles.hint}>
                  Format: YYYY-MM-DDTHH:mm (e.g., 2024-12-31T23:59)
                </ThemedText>
              </View>
            </View>
            <View style={styles.inputContainer}>
              <ThemedText style={styles.label}>
                Max Marks <ThemedText style={styles.required}>*</ThemedText>
              </ThemedText>
              <TextInput
                style={styles.input}
                placeholder="Enter maximum marks"
                placeholderTextColor="#999"
                value={assignmentForm.maxMarks}
                onChangeText={(text) => setAssignmentForm({ ...assignmentForm, maxMarks: text })}
                keyboardType="numeric"
              />
            </View>
          </>
        );

      case 'material':
        return (
          <>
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
                Material Title <ThemedText style={styles.required}>*</ThemedText>
              </ThemedText>
              <TextInput
                style={styles.input}
                placeholder="Enter material title"
                placeholderTextColor="#999"
                value={materialForm.title}
                onChangeText={(text) => setMaterialForm({ ...materialForm, title: text })}
              />
            </View>
            <View style={styles.inputContainer}>
              <ThemedText style={styles.label}>Description</ThemedText>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Enter material description"
                placeholderTextColor="#999"
                value={materialForm.description}
                onChangeText={(text) => setMaterialForm({ ...materialForm, description: text })}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>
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
                      materialForm.type === type && styles.typeButtonSelected,
                    ]}
                    onPress={() => setMaterialForm({ ...materialForm, type })}
                  >
                    <ThemedText
                      style={[
                        styles.typeButtonText,
                        materialForm.type === type && styles.typeButtonTextSelected,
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
                style={[styles.fileButton, selectedFile && styles.fileButtonSelected]}
                onPress={handlePickFile}
              >
                <View style={styles.fileButtonContent}>
                  <IconSymbol 
                    name={selectedFile ? "checkmark.circle.fill" : "doc.badge.plus"} 
                    size={24} 
                    color={selectedFile ? Colors.light.tint : "#666"} 
                  />
                  <View style={styles.fileButtonTextContainer}>
                    <ThemedText style={styles.fileButtonText}>
                      {selectedFile ? selectedFile.name : 'Select File'}
                    </ThemedText>
                    {selectedFile && (
                      <ThemedText style={styles.fileInfo}>
                        {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                      </ThemedText>
                    )}
                  </View>
                  {!selectedFile && (
                    <IconSymbol name="chevron.right" size={20} color="#999" />
                  )}
                </View>
              </TouchableOpacity>
            </View>
          </>
        );

      case 'notification':
        return (
          <>
            <View style={styles.inputContainer}>
              <ThemedText style={styles.label}>
                Title <ThemedText style={styles.required}>*</ThemedText>
              </ThemedText>
              <TextInput
                style={styles.input}
                placeholder="Enter notification title"
                placeholderTextColor="#999"
                value={notificationForm.title}
                onChangeText={(text) => setNotificationForm({ ...notificationForm, title: text })}
              />
            </View>
            <View style={styles.inputContainer}>
              <ThemedText style={styles.label}>
                Message <ThemedText style={styles.required}>*</ThemedText>
              </ThemedText>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Enter notification message"
                placeholderTextColor="#999"
                value={notificationForm.message}
                onChangeText={(text) => setNotificationForm({ ...notificationForm, message: text })}
                multiline
                numberOfLines={6}
                textAlignVertical="top"
              />
            </View>
            <View style={styles.inputContainer}>
              <ThemedText style={styles.label}>
                Type <ThemedText style={styles.required}>*</ThemedText>
              </ThemedText>
              <View style={styles.typeContainer}>
                {(['info', 'alert', 'deadline', 'assignment'] as const).map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.typeButton,
                      notificationForm.type === type && styles.typeButtonSelected,
                    ]}
                    onPress={() => setNotificationForm({ ...notificationForm, type })}
                  >
                    <ThemedText
                      style={[
                        styles.typeButtonText,
                        notificationForm.type === type && styles.typeButtonTextSelected,
                      ]}
                    >
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </ThemedText>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            <ThemedText style={styles.infoText}>
              This notification will be sent to all users.
            </ThemedText>
          </>
        );

      default:
        return null;
    }
  };

  const getSubmitButtonText = () => {
    switch (activeTab) {
      case 'course':
        return 'Create Course';
      case 'subject':
        return 'Create Subject';
      case 'assignment':
        return 'Create Assignment';
      case 'material':
        return 'Upload Material';
      case 'notification':
        return 'Send Notification';
      default:
        return 'Submit';
    }
  };

  const getTabIcon = (tab: ContentType) => {
    switch (tab) {
      case 'course':
        return 'book.fill';
      case 'subject':
        return 'book.closed.fill';
      case 'assignment':
        return 'doc.fill';
      case 'material':
        return 'paperclip';
      case 'notification':
        return 'bell.fill';
      default:
        return 'circle.fill';
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ThemedView style={styles.container}>
        {/* Tab Selector */}
        <View style={[styles.tabContainer, { paddingTop: insets.top }]}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabContent}
          >
            {(['course', 'subject', 'assignment', 'material', 'notification'] as ContentType[]).map((tab) => (
              <TouchableOpacity
                key={tab}
                style={[styles.tab, activeTab === tab && styles.tabActive]}
                onPress={() => setActiveTab(tab)}
              >
                <IconSymbol
                  name={getTabIcon(tab)}
                  size={18}
                  color={activeTab === tab ? '#fff' : '#666'}
                />
                <ThemedText style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </ThemedText>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Form Content */}
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <ThemedView style={styles.content}>
            <View style={styles.headerSection}>
              <ThemedText type="title" style={styles.title}>
                {activeTab === 'course' && 'Create New Course'}
                {activeTab === 'subject' && 'Create New Subject'}
                {activeTab === 'assignment' && 'Create Assignment'}
                {activeTab === 'material' && 'Upload Study Material'}
                {activeTab === 'notification' && 'Send Notification'}
              </ThemedText>
              <ThemedText style={styles.subtitle}>
                {activeTab === 'course' && 'Add a new course to the platform'}
                {activeTab === 'subject' && 'Add a subject to an existing course'}
                {activeTab === 'assignment' && 'Create an assignment for students'}
                {activeTab === 'material' && 'Upload learning materials for students'}
                {activeTab === 'notification' && 'Send a notification to all users'}
              </ThemedText>
            </View>

            <View style={styles.formCard}>
              <View style={styles.form}>{renderForm()}</View>
            </View>

            <TouchableOpacity
              style={[
                styles.button,
                (isLoading || isUploading) && styles.buttonDisabled,
              ]}
              onPress={handleSubmit}
              disabled={isLoading || isUploading}
            >
              {isLoading || isUploading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <View style={styles.buttonContent}>
                  <IconSymbol name="checkmark.circle.fill" size={20} color="#fff" />
                  <ThemedText style={styles.buttonText}>{getSubmitButtonText()}</ThemedText>
                </View>
              )}
            </TouchableOpacity>
          </ThemedView>
        </ScrollView>
      </ThemedView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tabContainer: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  tabContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginRight: 8,
    borderRadius: 10,
    backgroundColor: '#f5f5f5',
    gap: 6,
    minWidth: 100,
    justifyContent: 'center',
  },
  tabActive: {
    backgroundColor: Colors.light.tint,
    shadowColor: Colors.light.tint,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  tabTextActive: {
    color: '#fff',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 24,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  headerSection: {
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    opacity: 0.7,
    lineHeight: 20,
  },
  formCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  form: {
    width: '100%',
  },
  inputContainer: {
    marginBottom: 24,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 10,
    color: '#333',
  },
  required: {
    color: '#ff4444',
    fontWeight: '700',
  },
  input: {
    borderWidth: 1.5,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    backgroundColor: '#fafafa',
    color: '#333',
  },
  textArea: {
    minHeight: 120,
    paddingTop: 14,
  },
  hintContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 6,
  },
  hint: {
    fontSize: 12,
    opacity: 0.6,
    flex: 1,
  },
  pickerContainer: {
    gap: 10,
  },
  pickerOption: {
    borderWidth: 1.5,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    padding: 14,
    backgroundColor: '#fafafa',
  },
  pickerOptionSelected: {
    borderColor: Colors.light.tint,
    backgroundColor: '#e3f2fd',
    borderWidth: 2,
  },
  pickerOptionText: {
    fontSize: 16,
    color: '#333',
  },
  pickerOptionTextSelected: {
    color: Colors.light.tint,
    fontWeight: '600',
  },
  typeContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  typeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 12,
    backgroundColor: '#fafafa',
    gap: 6,
  },
  typeButtonSelected: {
    borderColor: Colors.light.tint,
    backgroundColor: '#e3f2fd',
    borderWidth: 2,
  },
  typeButtonText: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  typeButtonTextSelected: {
    color: Colors.light.tint,
    fontWeight: '600',
  },
  fileButton: {
    borderWidth: 2,
    borderColor: '#e0e0e0',
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 20,
    backgroundColor: '#fafafa',
  },
  fileButtonSelected: {
    borderColor: Colors.light.tint,
    borderStyle: 'solid',
    backgroundColor: '#e3f2fd',
  },
  fileButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  fileButtonTextContainer: {
    flex: 1,
  },
  fileButtonText: {
    fontSize: 16,
    color: Colors.light.tint,
    fontWeight: '600',
    marginBottom: 4,
  },
  fileInfo: {
    fontSize: 12,
    opacity: 0.7,
    color: '#666',
  },
  infoText: {
    fontSize: 14,
    opacity: 0.7,
    marginTop: 12,
    fontStyle: 'italic',
    padding: 12,
    backgroundColor: '#f0f7ff',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: Colors.light.tint,
  },
  button: {
    backgroundColor: Colors.light.tint,
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: Colors.light.tint,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonDisabled: {
    opacity: 0.6,
    shadowOpacity: 0.1,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
  },
});


