import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { apiService } from '@/services/api';
import type { StudyMaterial } from '@/types';
import { format } from 'date-fns';
import { router, useLocalSearchParams } from 'expo-router';
import { useNavigation } from 'expo-router';
import * as Linking from 'expo-linking';
import React, { useEffect, useLayoutEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function MaterialsScreen() {
  const navigation = useNavigation();
  const params = useLocalSearchParams<{ subjectId: string | string[]; courseId?: string | string[] }>();
  const subjectId = Array.isArray(params.subjectId) ? params.subjectId[0] : params.subjectId;
  const courseId = params.courseId ? (Array.isArray(params.courseId) ? params.courseId[0] : params.courseId) : undefined;
  const insets = useSafeAreaInsets();
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [subjectName, setSubjectName] = useState<string>('');

  // Update header title when subject name is loaded
  useLayoutEffect(() => {
    navigation.setOptions({
      title: subjectName ? `${subjectName} - Materials` : 'Study Materials',
    });
  }, [navigation, subjectName]);

  useEffect(() => {
    if (subjectId) {
      loadMaterials();
    }
  }, [subjectId]);

  const loadMaterials = async () => {
    if (!subjectId) return;
    
    setIsLoading(true);
    try {
      // Get materials from course details if courseId is provided
      if (courseId) {
        const course = await apiService.getCourseDetails(courseId);
        const subject = course.subjects.find((s) => s.id === subjectId);
        if (subject) {
          setSubjectName(subject.name);
          setMaterials(subject.materials);
        }
      } else {
        // Fallback: use getStudyMaterials (searches all courses)
        const materialsData = await apiService.getStudyMaterials(subjectId);
        setMaterials(materialsData);
      }
    } catch (error: any) {
      console.error('Error loading materials:', error);
      Alert.alert('Error', error.message || 'Failed to load materials');
    } finally {
      setIsLoading(false);
    }
  };

  const handleViewMaterial = async (material: StudyMaterial) => {
    try {
      let url = '';
      
      if (material.type === 'link' && material.linkUrl) {
        url = material.linkUrl;
      } else if (material.fileUrl) {
        url = material.fileUrl;
      } else if (material.videoUrl) {
        url = material.videoUrl;
      } else {
        Alert.alert('Error', 'No URL available for this material');
        return;
      }

      // Open URL in browser
      const canOpen = await Linking.canOpenURL(url);
      if (canOpen) {
        await Linking.openURL(url);
      } else {
        Alert.alert('Error', 'Cannot open this URL');
      }
    } catch (error: any) {
      console.error('Error opening material:', error);
      Alert.alert('Error', 'Failed to open material');
    }
  };

  const getMaterialIcon = (type: string) => {
    switch (type) {
      case 'pdf':
        return '📄';
      case 'video':
        return '🎥';
      case 'document':
        return '📝';
      case 'link':
        return '🔗';
      default:
        return '📎';
    }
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
    >
      <ThemedView style={styles.content}>
        <ThemedText type="title" style={styles.title}>
          {subjectName ? `Materials - ${subjectName}` : 'Study Materials'}
        </ThemedText>

        {materials.length === 0 ? (
          <View style={styles.emptyContainer}>
            <ThemedText style={styles.emptyText}>No materials available</ThemedText>
            <ThemedText style={styles.emptySubtext}>
              Materials will appear here when uploaded by your instructor
            </ThemedText>
          </View>
        ) : (
          materials.map((material) => (
            <TouchableOpacity
              key={material.id}
              style={styles.materialCard}
              onPress={() => handleViewMaterial(material)}
            >
              <View style={styles.materialHeader}>
                <View style={styles.materialIcon}>
                  <ThemedText style={styles.iconText}>{getMaterialIcon(material.type)}</ThemedText>
                </View>
                <View style={styles.materialContent}>
                  <ThemedText type="defaultSemiBold" style={styles.materialTitle}>
                    {material.title}
                  </ThemedText>
                  {material.description && (
                    <ThemedText style={styles.materialDescription} numberOfLines={2}>
                      {material.description}
                    </ThemedText>
                  )}
                  <View style={styles.materialMeta}>
                    <ThemedText style={styles.materialType}>
                      {material.type.toUpperCase()}
                    </ThemedText>
                    {material.uploadedAt && (
                      <ThemedText style={styles.materialDate}>
                        {format(new Date(material.uploadedAt), 'MMM dd, yyyy')}
                      </ThemedText>
                    )}
                    {material.fileSize && (
                      <ThemedText style={styles.materialSize}>
                        {(material.fileSize / 1024 / 1024).toFixed(2)} MB
                      </ThemedText>
                    )}
                  </View>
                </View>
              </View>
              <View style={styles.viewButton}>
                <ThemedText style={styles.viewButtonText}>
                  {material.type === 'link' ? 'Open Link' : 'View Material'}
                </ThemedText>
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
    marginBottom: 24,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
    opacity: 0.7,
  },
  emptySubtext: {
    fontSize: 14,
    opacity: 0.5,
    textAlign: 'center',
  },
  materialCard: {
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  materialHeader: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  materialIcon: {
    width: 50,
    height: 50,
    borderRadius: 8,
    backgroundColor: '#e3f2fd',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  iconText: {
    fontSize: 24,
  },
  materialContent: {
    flex: 1,
  },
  materialTitle: {
    fontSize: 18,
    marginBottom: 4,
  },
  materialDescription: {
    fontSize: 14,
    opacity: 0.7,
    marginBottom: 8,
  },
  materialMeta: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  materialType: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.light.tint,
    backgroundColor: '#e3f2fd',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  materialDate: {
    fontSize: 12,
    opacity: 0.6,
  },
  materialSize: {
    fontSize: 12,
    opacity: 0.6,
  },
  viewButton: {
    backgroundColor: Colors.light.tint,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  viewButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});

