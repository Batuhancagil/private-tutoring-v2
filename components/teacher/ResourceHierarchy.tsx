'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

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

interface ResourceHierarchyProps {
  hierarchy: { lessons: Lesson[] } | null;
  onEditLesson: (lesson: Lesson) => void;
  onDeleteLesson: (lesson: Lesson) => void;
  onCreateTopic: (lessonId: string) => void;
  onEditTopic: (topic: Topic) => void;
  onDeleteTopic: (topic: Topic) => void;
  onCreateResource: (topicId: string) => void;
  onEditResource: (resource: Resource) => void;
  onDeleteResource: (resource: Resource) => void;
  isAdmin?: boolean; // If true, allows editing/deleting global lessons
}

export function ResourceHierarchy({
  hierarchy,
  onEditLesson,
  onDeleteLesson,
  onCreateTopic,
  onEditTopic,
  onDeleteTopic,
  onCreateResource,
  onEditResource,
  onDeleteResource,
  isAdmin = false,
}: ResourceHierarchyProps) {
  const [expandedLessons, setExpandedLessons] = useState<Set<string>>(new Set());
  const [expandedTopics, setExpandedTopics] = useState<Set<string>>(new Set());

  const toggleLesson = (lessonId: string) => {
    const newExpanded = new Set(expandedLessons);
    if (newExpanded.has(lessonId)) {
      newExpanded.delete(lessonId);
    } else {
      newExpanded.add(lessonId);
    }
    setExpandedLessons(newExpanded);
  };

  const toggleTopic = (topicId: string) => {
    const newExpanded = new Set(expandedTopics);
    if (newExpanded.has(topicId)) {
      newExpanded.delete(topicId);
    } else {
      newExpanded.add(topicId);
    }
    setExpandedTopics(newExpanded);
  };

  if (!hierarchy || hierarchy.lessons.length === 0) {
    return (
      <Card>
        <CardContent>
          <div className="py-8 text-center text-muted-foreground">
            <p className="mb-2">Ders bulunamadı.</p>
            <p className="text-sm">Başlamak için ilk dersinizi oluşturun.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Dersler → Konular → Kaynaklar</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {hierarchy.lessons.map((lesson) => (
            <div
              key={lesson.id}
              className="border border-border rounded-xl p-4"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => toggleLesson(lesson.id)}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    {expandedLessons.has(lesson.id) ? '▼' : '▶'}
                  </button>
                  <h3 className="font-semibold text-lg text-foreground">
                    {lesson.name}
                  </h3>
                  {(lesson.isGlobal ?? lesson.teacherId === null) && (
                    <span className="px-2 py-1 text-xs font-medium bg-accent text-accent-foreground rounded border border-primary/20">
                      🌐 Genel
                    </span>
                  )}
                  {!(lesson.isGlobal ?? lesson.teacherId === null) && (
                    <span className="px-2 py-1 text-xs font-medium bg-muted text-foreground rounded border border-border">
                      Özel
                    </span>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onCreateTopic(lesson.id)}
                  >
                    Konu Ekle
                  </Button>
                  {/* Admin can edit/delete global lessons, teachers can only edit/delete custom lessons */}
                  {(isAdmin || !(lesson.isGlobal ?? lesson.teacherId === null)) && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onEditLesson(lesson)}
                      >
                        Düzenle
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => onDeleteLesson(lesson)}
                      >
                        Sil
                      </Button>
                    </>
                  )}
                </div>
              </div>

              {expandedLessons.has(lesson.id) && lesson.topics && (
                <div className="ml-6 mt-3 space-y-3">
                  {lesson.topics.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      Henüz konu yok. Eklemek için &quot;Konu Ekle&quot; düğmesine tıklayın.
                    </p>
                  ) : (
                    lesson.topics.map((topic) => (
                      <div
                        key={topic.id}
                        className="border border-border rounded-xl p-3 bg-muted/50"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => toggleTopic(topic.id)}
                              className="text-muted-foreground hover:text-foreground"
                            >
                              {expandedTopics.has(topic.id) ? '▼' : '▶'}
                            </button>
                            <h4 className="font-medium text-foreground">
                              {topic.name}
                            </h4>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => onCreateResource(topic.id)}
                            >
                              Kaynak Ekle
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => onEditTopic(topic)}
                            >
                              Düzenle
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => onDeleteTopic(topic)}
                            >
                              Sil
                            </Button>
                          </div>
                        </div>

                        {expandedTopics.has(topic.id) && topic.resources && (
                          <div className="ml-6 mt-2 space-y-2">
                            {topic.resources.length === 0 ? (
                              <p className="text-sm text-muted-foreground">
                                Henüz kaynak yok. Eklemek için &quot;Kaynak Ekle&quot; düğmesine tıklayın.
                              </p>
                            ) : (
                              topic.resources.map((resource) => (
                                <div
                                  key={resource.id}
                                  className="flex items-center justify-between p-2 border border-border rounded bg-card"
                                >
                                  <div>
                                    <p className="font-medium text-sm text-foreground">
                                      {resource.name}
                                    </p>
                                    {resource.questionCount !== null &&
                                      resource.questionCount !== undefined && (
                                        <p className="text-xs text-muted-foreground">
                                          {resource.questionCount} soru
                                        </p>
                                      )}
                                  </div>
                                  <div className="flex gap-2">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => onEditResource(resource)}
                                    >
                                      Düzenle
                                    </Button>
                                    <Button
                                      variant="destructive"
                                      size="sm"
                                      onClick={() => onDeleteResource(resource)}
                                    >
                                      Sil
                                    </Button>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

