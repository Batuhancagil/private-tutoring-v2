'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { ResourceHierarchy } from './ResourceHierarchy';
import { LessonForm } from './LessonForm';
import { TopicForm } from './TopicForm';
import { ResourceForm } from './ResourceForm';
import { ConfirmDialog } from '@/components/ui/Dialog';

interface Lesson {
  id: string;
  name: string;
  teacherId: string | null;
  isGlobal?: boolean; // Added for global resource indicator
  createdAt: string;
  updatedAt: string;
  topics?: Topic[];
}

interface Topic {
  id: string;
  name: string;
  lessonId: string;
  createdAt: string;
  updatedAt: string;
  resources?: Resource[];
}

interface Resource {
  id: string;
  name: string;
  description?: string | null;
  questionCount?: number | null;
  topicId: string;
  createdAt: string;
  updatedAt: string;
}

export function ResourcesPageClient() {
  const [hierarchy, setHierarchy] = useState<{ lessons: Lesson[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [scope, setScope] = useState<'all' | 'global' | 'custom'>('all');
  const [showLessonForm, setShowLessonForm] = useState(false);
  const [showTopicForm, setShowTopicForm] = useState(false);
  const [showResourceForm, setShowResourceForm] = useState(false);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [editingTopic, setEditingTopic] = useState<Topic | null>(null);
  const [editingResource, setEditingResource] = useState<Resource | null>(null);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [deletingItem, setDeletingItem] = useState<{
    type: 'lesson' | 'topic' | 'resource';
    id: string;
    name: string;
  } | null>(null);

  useEffect(() => {
    fetchHierarchy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope]);

  const fetchHierarchy = async () => {
    try {
      setLoading(true);
      setError(null);

      const url = `/api/teacher/resources/hierarchy?scope=${scope}`;
      const response = await fetch(url);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch resources');
      }

      setHierarchy(data.data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load resources'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCreateLesson = () => {
    setEditingLesson(null);
    setShowLessonForm(true);
  };

  const handleEditLesson = (lesson: Lesson) => {
    setEditingLesson(lesson);
    setShowLessonForm(true);
  };

  const handleCreateTopic = (lessonId: string) => {
    setSelectedLessonId(lessonId);
    setEditingTopic(null);
    setShowTopicForm(true);
  };

  const handleEditTopic = (topic: Topic) => {
    setSelectedLessonId(topic.lessonId);
    setEditingTopic(topic);
    setShowTopicForm(true);
  };

  const handleCreateResource = (topicId: string) => {
    setSelectedTopicId(topicId);
    setEditingResource(null);
    setShowResourceForm(true);
  };

  const handleEditResource = (resource: Resource) => {
    setSelectedTopicId(resource.topicId);
    setEditingResource(resource);
    setShowResourceForm(true);
  };

  // Helper to check if a lesson is global
  const isLessonGlobal = (lessonId: string): boolean => {
    if (!hierarchy?.lessons) return false;
    const lesson = hierarchy.lessons.find((l) => l.id === lessonId);
    return lesson ? (lesson.isGlobal ?? lesson.teacherId === null) : false;
  };

  // Helper to check if a topic's lesson is global
  const isTopicGlobal = (topicId: string): boolean => {
    if (!hierarchy?.lessons) return false;
    for (const lesson of hierarchy.lessons) {
      const topic = lesson.topics?.find((t) => t.id === topicId);
      if (topic) {
        return lesson.isGlobal ?? lesson.teacherId === null;
      }
    }
    return false;
  };

  const handleDelete = async () => {
    if (!deletingItem) return;

    try {
      let url = '';
      if (deletingItem.type === 'lesson') {
        url = `/api/teacher/lessons/${deletingItem.id}`;
      } else if (deletingItem.type === 'topic') {
        url = `/api/teacher/topics/${deletingItem.id}`;
      } else {
        url = `/api/teacher/resources/${deletingItem.id}`;
      }

      const response = await fetch(url, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to delete');
      }

      fetchHierarchy();
      setDeletingItem(null);
    } catch (err) {
      alert(
        err instanceof Error
          ? err.message
          : 'Failed to delete. Please try again.'
      );
    }
  };

  const handleFormSuccess = () => {
    setShowLessonForm(false);
    setShowTopicForm(false);
    setShowResourceForm(false);
    setEditingLesson(null);
    setEditingTopic(null);
    setEditingResource(null);
    setSelectedLessonId(null);
    setSelectedTopicId(null);
    fetchHierarchy();
  };

  const handleFormCancel = () => {
    setShowLessonForm(false);
    setShowTopicForm(false);
    setShowResourceForm(false);
    setEditingLesson(null);
    setEditingTopic(null);
    setEditingResource(null);
    setSelectedLessonId(null);
    setSelectedTopicId(null);
  };

  if (loading) {
    return (
      <Card>
        <CardContent>
          <div className="py-8 text-center text-slate-600 dark:text-slate-400">
            Loading resources...
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent>
          <div className="py-8 text-center">
            <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
            <Button onClick={fetchHierarchy}>Retry</Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      {showLessonForm ? (
        <LessonForm
          lesson={editingLesson}
          onSuccess={handleFormSuccess}
          onCancel={handleFormCancel}
        />
      ) : showTopicForm ? (
        <TopicForm
          topic={editingTopic}
          lessonId={selectedLessonId!}
          lessonIsGlobal={selectedLessonId ? isLessonGlobal(selectedLessonId) : false}
          onSuccess={handleFormSuccess}
          onCancel={handleFormCancel}
        />
      ) : showResourceForm ? (
        <ResourceForm
          resource={editingResource}
          topicId={selectedTopicId!}
          topicIsGlobal={selectedTopicId ? isTopicGlobal(selectedTopicId) : false}
          onSuccess={handleFormSuccess}
          onCancel={handleFormCancel}
        />
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-center mb-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <div className="flex gap-2">
                <Button
                  variant={scope === 'all' ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => setScope('all')}
                >
                  All
                </Button>
                <Button
                  variant={scope === 'global' ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => setScope('global')}
                >
                  Global
                </Button>
                <Button
                  variant={scope === 'custom' ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => setScope('custom')}
                >
                  Custom
                </Button>
              </div>
              <div className="text-sm text-slate-600 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <span className="px-2 py-0.5 text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 rounded">
                    Global
                  </span>
                  <span>= Pre-built resources</span>
                </span>
              </div>
            </div>
            <Button onClick={handleCreateLesson}>Create Lesson</Button>
          </div>
          <ResourceHierarchy
            hierarchy={hierarchy}
            onEditLesson={handleEditLesson}
            onDeleteLesson={(lesson) =>
              setDeletingItem({
                type: 'lesson',
                id: lesson.id,
                name: lesson.name,
              })
            }
            onCreateTopic={handleCreateTopic}
            onEditTopic={handleEditTopic}
            onDeleteTopic={(topic) =>
              setDeletingItem({
                type: 'topic',
                id: topic.id,
                name: topic.name,
              })
            }
            onCreateResource={handleCreateResource}
            onEditResource={handleEditResource}
            onDeleteResource={(resource) =>
              setDeletingItem({
                type: 'resource',
                id: resource.id,
                name: resource.name,
              })
            }
          />
        </>
      )}

      <ConfirmDialog
        open={!!deletingItem}
        onClose={() => setDeletingItem(null)}
        onConfirm={handleDelete}
        title={`Delete ${deletingItem?.type}`}
        message={`Are you sure you want to delete "${deletingItem?.name}"? ${
          deletingItem?.type === 'lesson'
            ? 'This will also delete all topics and resources in this lesson.'
            : deletingItem?.type === 'topic'
            ? 'This will also delete all resources in this topic.'
            : ''
        } This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        variant="danger"
      />
    </>
  );
}

