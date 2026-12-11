'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ResourceHierarchy } from '@/components/teacher/ResourceHierarchy';
import { LessonForm } from '@/components/teacher/LessonForm';
import { TopicForm } from '@/components/teacher/TopicForm';
import { ResourceForm } from '@/components/teacher/ResourceForm';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';

interface Lesson {
  id: string;
  name: string;
  teacherId: string | null;
  isGlobal?: boolean;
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

export function AdminResourcesPageClient() {
  const [hierarchy, setHierarchy] = useState<{ lessons: Lesson[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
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
  }, []);

  const fetchHierarchy = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/admin/resources/lessons');
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Genel kaynaklar alınamadı');
      }

      // Transform to match hierarchy structure expected by ResourceHierarchy
      interface LessonResponse {
        id: string;
        name: string;
        teacherId: string | null;
        createdAt: string;
        updatedAt: string;
        topics?: Topic[];
      }
      const lessons = Array.isArray(data.data) ? (data.data as LessonResponse[]) : [];
      setHierarchy({ lessons: lessons.map((lesson) => ({ ...lesson, isGlobal: true })) });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Genel kaynaklar yüklenemedi'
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

  const handleDelete = async () => {
    if (!deletingItem) return;

    try {
      let url = '';
      if (deletingItem.type === 'lesson') {
        // For global lessons, use admin endpoint
        url = `/api/admin/resources/lessons/${deletingItem.id}`;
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
        throw new Error(data.error || 'Silinemedi');
      }

      fetchHierarchy();
      setDeletingItem(null);
    } catch (err) {
      alert(
        err instanceof Error
          ? err.message
          : 'Silinemedi. Lütfen tekrar deneyin.'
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

  // Custom lesson form handler for global lessons
  const handleGlobalLessonSubmit = async (name: string) => {
    try {
      const url = editingLesson
        ? `/api/admin/resources/lessons/${editingLesson.id}`
        : '/api/admin/resources/lessons';
      const method = editingLesson ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Ders kaydedilemedi');
      }

      handleFormSuccess();
    } catch (err) {
      alert(
        err instanceof Error
          ? err.message
          : 'Ders kaydedilemedi. Lütfen tekrar deneyin.'
      );
    }
  };

  // Override lesson form to use admin endpoint
  const handleLessonFormSuccess = async (name: string) => {
    await handleGlobalLessonSubmit(name);
  };

  if (loading) {
    return (
      <Card>
        <CardContent>
          <div className="py-8 text-center text-muted-foreground">
            Genel kaynaklar yükleniyor...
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
            <Button onClick={fetchHierarchy}>Tekrar Dene</Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      {showLessonForm ? (
        <Card>
          <CardContent>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const name = formData.get('name') as string;
                await handleGlobalLessonSubmit(name);
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-sm font-medium text-foreground/80 mb-1">
                  Ders Adı
                </label>
                <Input
                  type="text"
                  name="name"
                  defaultValue={editingLesson?.name || ''}
                  required
                  placeholder="Ders adını girin"
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  {editingLesson
                    ? 'Bu, tüm öğretmenlerin erişebildiği genel bir derstir'
                    : 'Bu ders tüm öğretmenlerin erişebildiği genel bir ders olacak'}
                </p>
              </div>
              <div className="flex gap-2">
                <Button type="submit">
                  {editingLesson ? 'Genel Dersi Güncelle' : 'Genel Ders Oluştur'}
                </Button>
                <Button type="button" variant="outline" onClick={handleFormCancel}>
                  İptal
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : showTopicForm ? (
        <TopicForm
          topic={editingTopic}
          lessonId={selectedLessonId!}
          onSuccess={handleFormSuccess}
          onCancel={handleFormCancel}
        />
      ) : showResourceForm ? (
        <ResourceForm
          resource={editingResource}
          topicId={selectedTopicId!}
          onSuccess={handleFormSuccess}
          onCancel={handleFormCancel}
        />
      ) : (
        <>
          <div className="flex justify-end mb-4">
            <Button onClick={handleCreateLesson}>Genel Ders Oluştur</Button>
          </div>
          <ResourceHierarchy
            hierarchy={hierarchy}
            isAdmin={true}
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
        title={deletingItem?.type === 'lesson' ? 'Dersi Sil' : deletingItem?.type === 'topic' ? 'Konuyu Sil' : 'Kaynağı Sil'}
        message={`"${deletingItem?.name}" öğesini silmek istediğinize emin misiniz? ${
          deletingItem?.type === 'lesson'
            ? 'Bu genel ders, tüm konu ve kaynaklarıyla birlikte kalıcı olarak silinecek. Tüm öğretmenler bu içeriğe erişimini hemen kaybeder. Bu işlem geri alınamaz.'
            : deletingItem?.type === 'topic'
            ? 'Bu konu, tüm kaynaklarıyla birlikte genel kütüphaneden kalıcı olarak silinecek. Tüm öğretmenler bu içeriğe erişimini hemen kaybeder. Bu işlem geri alınamaz.'
            : 'Bu kaynak genel kütüphaneden kalıcı olarak silinecek. Tüm öğretmenler bu içeriğe erişimini hemen kaybeder. Bu işlem geri alınamaz.'
        }`}
        confirmText="Sil"
        cancelText="İptal"
        variant="destructive"
      />
    </>
  );
}

