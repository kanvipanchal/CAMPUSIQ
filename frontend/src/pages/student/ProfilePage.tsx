import React, { useState, useEffect } from 'react';
import { mockApi } from '../../services/mockApi';
import { useToast } from '../../components/ui/Toast';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { Spinner } from '../../components/ui/Spinner';
import { User, Mail, Phone, Calendar, MapPin, Building, Shield, Edit, Save, AlertCircle } from 'lucide-react';
import { formatDate } from '../../utils';
import type { Student } from '../../types';

export const ProfilePage = () => {
  const { success, error } = useToast();
  const [student, setStudent] = useState<Student | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    address: '',
    emergencyContact: '',
    emergencyPhone: '',
  });

  const fetchProfile = async () => {
    setIsLoading(true);
    try {
      const response = await mockApi.getMyProfile();
      if (response.success && response.data) {
        setStudent(response.data);
        setFormData({
          firstName: response.data.firstName,
          lastName: response.data.lastName,
          email: response.data.email,
          phone: response.data.phone || '',
          dateOfBirth: response.data.dateOfBirth ? response.data.dateOfBirth.split('T')[0] : '',
          address: response.data.address || '',
          emergencyContact: response.data.emergencyContact || '',
          emergencyPhone: response.data.emergencyPhone || '',
        });
      } else {
        error('Error', response.message || 'Failed to fetch profile');
      }
    } catch (err) {
      error('Error', err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const response = await mockApi.updateProfile(formData);
      if (response.success) {
        success('Success', 'Profile updated successfully!');
        setIsEditing(false);
        fetchProfile();
      } else {
        error('Error', response.message || 'Failed to update profile');
      }
    } catch (err) {
      error('Error', err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    if (student) {
      setFormData({
        firstName: student.firstName,
        lastName: student.lastName,
        email: student.email,
        phone: student.phone || '',
        dateOfBirth: student.dateOfBirth ? student.dateOfBirth.split('T')[0] : '',
        address: student.address || '',
        emergencyContact: student.emergencyContact || '',
        emergencyPhone: student.emergencyPhone || '',
      });
    }
    setIsEditing(false);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Profile</h1>
            <p className="text-slate-500 mt-1">View and manage your profile information</p>
          </div>
        </div>
        <Card className="animate-pulse">
          <CardContent className="p-6 h-96" />
        </Card>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Profile</h1>
            <p className="text-slate-500 mt-1">View and manage your profile information</p>
          </div>
        </div>
        <Card>
          <CardContent className="p-12 text-center">
            <AlertCircle className="w-16 h-16 mx-auto text-amber-400 mb-4" />
            <h3 className="text-lg font-medium text-slate-900 mb-1">Unable to load profile</h3>
            <p className="text-slate-500">Please log in again or contact support.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Profile</h1>
          <p className="text-slate-500 mt-1">View and manage your personal information</p>
        </div>
        <div className="flex gap-2">
          {!isEditing && (
            <Button variant="secondary" onClick={() => setIsEditing(true)} leftIcon={<Edit className="w-4 h-4" />}>
              Edit Profile
            </Button>
          )}
          {isEditing && (
            <>
              <Button variant="secondary" onClick={handleCancel} leftIcon={<AlertCircle className="w-4 h-4" />}>
                Cancel
              </Button>
              <Button variant="primary" onClick={handleSave} isLoading={isSaving} leftIcon={isSaving ? undefined : <Save className="w-4 h-4" />}>
                {isSaving ? 'Saving...' : 'Save Changes'}
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Profile Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Avatar & Basic Info */}
        <Card className="lg:col-span-1">
          <CardContent className="p-6">
            <div className="text-center space-y-6">
              <div className="relative inline-block">
                <div className="w-32 h-32 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-white font-bold text-4xl mx-auto">
                  {student.firstName.charAt(0)}{student.lastName.charAt(0)}
                </div>
                {isEditing && (
                  <label className="absolute bottom-0 right-0 w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center cursor-pointer">
                    <input type="file" accept="image/*" className="sr-only" />
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </label>
                )}
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">{student.firstName} {student.lastName}</h2>
                <p className="text-slate-500">{student.studentId}</p>
              </div>
              <div className="flex items-center justify-center gap-2 text-sm text-slate-600">
                <Badge variant="info">{student.department}</Badge>
                <Badge variant="secondary">Semester {student.semester}</Badge>
                <Badge variant="outline">Batch {student.batch}</Badge>
              </div>
              <div className="pt-4 border-t">
                <p className="text-xs text-slate-500">Registered on</p>
                <p className="font-medium text-slate-900">{formatDate(student.createdAt)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Right Column - Form Fields */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5" />
              Personal Information
            </CardTitle>
            <CardDescription>Update your personal details and contact information</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">First Name <span className="text-red-500">*</span></label>
                  <Input
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleInputChange}
                    disabled={!isEditing}
                    required
                    placeholder="Enter first name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Last Name <span className="text-red-500">*</span></label>
                  <Input
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleInputChange}
                    disabled={!isEditing}
                    required
                    placeholder="Enter last name"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Email <span className="text-red-500">*</span></label>
                  <Input
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    disabled={!isEditing}
                    required
                    placeholder="student@university.edu"
                    leftIcon={<Mail className="w-4 h-4" />}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number</label>
                  <Input
                    name="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={handleInputChange}
                    disabled={!isEditing}
                    placeholder="+91 98765 43210"
                    leftIcon={<Phone className="w-4 h-4" />}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Date of Birth</label>
                  <Input
                    name="dateOfBirth"
                    type="date"
                    value={formData.dateOfBirth}
                    onChange={handleInputChange}
                    disabled={!isEditing}
                    max={new Date().toISOString().split('T')[0]}
                    leftIcon={<Calendar className="w-4 h-4" />}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Student ID</label>
                  <Input
                    value={student.studentId}
                    disabled
                    leftIcon={<Shield className="w-4 h-4" />}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
                <Input
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  disabled={!isEditing}
                  placeholder="Enter your full address"
                  leftIcon={<MapPin className="w-4 h-4" />}
                  multiline
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Emergency Contact Name</label>
                  <Input
                    name="emergencyContact"
                    value={formData.emergencyContact}
                    onChange={handleInputChange}
                    disabled={!isEditing}
                    placeholder="Enter emergency contact name"
                    leftIcon={<User className="w-4 h-4" />}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Emergency Contact Phone</label>
                  <Input
                    name="emergencyPhone"
                    type="tel"
                    value={formData.emergencyPhone}
                    onChange={handleInputChange}
                    disabled={!isEditing}
                    placeholder="+91 98765 43210"
                    leftIcon={<Phone className="w-4 h-4" />}
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Academic Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building className="w-5 h-5" />
            Academic Information
          </CardTitle>
          <CardDescription>Your current academic details (read-only)</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="space-y-1">
              <p className="text-sm text-slate-500">Department</p>
              <p className="font-medium text-slate-900">{student.department}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-slate-500">Current Semester</p>
              <p className="font-medium text-slate-900">Semester {student.semester}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-slate-500">Batch</p>
              <p className="font-medium text-slate-900">{student.batch}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-slate-500">Roll Number</p>
              <p className="font-medium text-slate-900">{student.rollNumber || 'Not assigned'}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-slate-500">Status</p>
              <Badge variant={student.isActive ? 'success' : 'danger'} dot>
                {student.isActive ? 'Active' : 'Inactive'}
              </Badge>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-slate-500">Enrollment Date</p>
              <p className="font-medium text-slate-900">{formatDate(student.enrollmentDate)}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-slate-500">Last Login</p>
              <p className="font-medium text-slate-900">{student.lastLogin ? formatDate(student.lastLogin) : 'Never'}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-slate-500">Created At</p>
              <p className="font-medium text-slate-900">{formatDate(student.createdAt)}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};