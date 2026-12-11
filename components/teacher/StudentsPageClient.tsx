'use client';

import { useState, useRef } from 'react';
import { StudentList, StudentListRef } from './StudentList';
import { StudentForm } from './StudentForm';
import { StudentImportDialog } from './StudentImportDialog';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Button } from '@/components/ui/button';

interface Student {
  id: string;
  username: string;
  createdAt: string;
}

export function StudentsPageClient() {
  const studentListRef = useRef<StudentListRef>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [deletingStudent, setDeletingStudent] = useState<Student | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleCreateClick = () => {
    setEditingStudent(null);
    setShowForm(true);
  };

  const handleEdit = (student: Student) => {
    setEditingStudent(student);
    setShowForm(true);
  };

  const handleDelete = (student: Student) => {
    setDeletingStudent(student);
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingStudent) return;

    try {
      const response = await fetch(`/api/teacher/students/${deletingStudent.id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Öğrenci silinemedi');
      }

      // Refresh the student list
      await studentListRef.current?.refresh();
      setDeletingStudent(null);
      setShowDeleteConfirm(false);
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : 'Öğrenci silinemedi. Lütfen tekrar deneyin.'
      );
    }
  };

  const handleFormSuccess = async () => {
    setShowForm(false);
    setEditingStudent(null);
    // Refresh the student list
    await studentListRef.current?.refresh();
  };

  const handleFormCancel = () => {
    setShowForm(false);
    setEditingStudent(null);
  };

  return (
    <>
      {!showForm ? (
        <>
          <div className="flex flex-wrap justify-end gap-2 mb-4">
            <StudentImportDialog onImported={() => studentListRef.current?.refresh()} />
            <Button onClick={handleCreateClick}>Öğrenci Oluştur</Button>
          </div>
          <StudentList ref={studentListRef} onEdit={handleEdit} onDelete={handleDelete} />
        </>
      ) : (
        <StudentForm
          student={editingStudent}
          onSuccess={handleFormSuccess}
          onCancel={handleFormCancel}
        />
      )}

      <ConfirmDialog
        open={showDeleteConfirm}
        onClose={() => {
          setShowDeleteConfirm(false);
          setDeletingStudent(null);
        }}
        onConfirm={handleDeleteConfirm}
        title="Öğrenciyi Sil"
        message={`"${deletingStudent?.username}" adlı öğrenciyi silmek istediğinize emin misiniz? Bu işlem geri alınamaz.`}
        confirmText="Sil"
        cancelText="İptal"
        variant="destructive"
      />
    </>
  );
}

