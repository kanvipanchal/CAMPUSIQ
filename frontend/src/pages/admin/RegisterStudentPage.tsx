import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { mockApi } from '../../services/mockApi';
import { useToast } from '../../components/ui/Toast';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../../components/ui/Card';
import { Spinner } from '../../components/ui/Spinner';
import { Loader2, ArrowLeft } from 'lucide-react';
import type { Class } from '../../types';

interface FormData {
  email: string;
  password: string;
  confirmPassword: string;
  firstName: string;
  lastName: string;
  phone: string;
  address: string;
  dateOfBirth: string;
  gender: 'MALE' | 'FEMALE' | 'OTHER';
  studentId: string;
  classId: string;
  department: string;
  semester: number;
  academicYear: string;
  batch: string;
  rollNumber: string;
  parentName: string;
  parentPhone: string;
  parentEmail: string;
  bloodGroup: string;
  emergencyContact: string;
}

const initialFormData: FormData = {
  email: '',
  password: '',
  confirmPassword: '',
  firstName: '',
  lastName: '',
  phone: '',
  address: '',
  dateOfBirth: '',
  gender: 'MALE',
  studentId: '',
  classId: '',
  department: '',
  semester: 1,
  academicYear: '',
  batch: '',
  rollNumber: '',
  parentName: '',
  parentPhone: '',
  parentEmail: '',
  bloodGroup: '',
  emergencyContact: '',
};

const departments = [
  'Computer Science',
  'Information Technology',
  'Electronics & Communication',
  'Mechanical Engineering',
  'Civil Engineering',
  'Electrical Engineering',
  'Chemical Engineering',
  'Biotechnology',
];

const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const genders: FormData['gender'][] = ['MALE', 'FEMALE', 'OTHER'];

export const RegisterStudentPage = () => {
  const navigate = useNavigate();
  const { success, error } = useToast();
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [classes, setClasses] = useState<Class[]>([]);
  const [isLoadingClasses, setIsLoadingClasses] = useState(true);

  useEffect(() => {
    const fetchClasses = async () => {
      try {
        const response = await mockApi.getClasses({ limit: 100 });
        if (response.success && response.data) {
          setClasses(response.data.data.filter(c => c.isActive !== false));
        }
      } catch (err) {
        console.error('Failed to fetch classes:', err);
      } finally {
        setIsLoadingClasses(false);
      }
    };

    fetchClasses();
  }, []);

  const validateField = (name: keyof FormData, value: string): string | undefined => {
    switch (name) {
      case 'email':
        if (!value.trim()) return 'Email is required';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Invalid email format';
        break;
      case 'password':
        if (!value) return 'Password is required';
        if (value.length < 8) return 'Password must be at least 8 characters';
        break;
      case 'confirmPassword':
        if (value !== formData.password) return 'Passwords do not match';
        break;
      case 'firstName':
        if (!value.trim()) return 'First name is required';
        break;
      case 'lastName':
        if (!value.trim()) return 'Last name is required';
        break;
      case 'studentId':
        if (!value.trim()) return 'Student ID is required';
        break;
      case 'classId':
        if (!value) return 'Class is required';
        break;
      case 'department':
        if (!value.trim()) return 'Department is required';
        break;
      case 'semester':
        if (!value || parseInt(value) < 1 || parseInt(value) > 8) return 'Semester must be between 1-8';
        break;
      case 'academicYear':
        if (!value.trim()) return 'Academic year is required';
        break;
      case 'batch':
        if (!value.trim()) return 'Batch is required';
        break;
      case 'rollNumber':
        if (!value.trim()) return 'Roll number is required';
        break;
      case 'phone':
        if (value && !/^[6-9]\d{9}$/.test(value)) return 'Invalid phone number (10 digits starting with 6-9)';
        break;
      case 'parentPhone':
        if (value && !/^[6-9]\d{9}$/.test(value)) return 'Invalid phone number (10 digits starting with 6-9)';
        break;
      case 'parentEmail':
        if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Invalid email format';
        break;
      case 'dateOfBirth':
        if (value) {
          const dob = new Date(value);
          const today = new Date();
          const age = today.getFullYear() - dob.getFullYear();
          if (age < 16 || age > 30) return 'Age must be between 16-30';
        }
        break;
    }
    return undefined;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    // Clear error on change
    if (errors[name as keyof FormData]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }

    // Validate on blur
    const error = validateField(name as keyof FormData, value);
    if (error) {
      setErrors(prev => ({ ...prev, [name]: error }));
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    const error = validateField(name as keyof FormData, value);
    if (error) {
      setErrors(prev => ({ ...prev, [name]: error }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof FormData, string>> = {};

    (Object.keys(formData) as Array<keyof FormData>).forEach(key => {
      const error = validateField(key, formData[key]);
      if (error) newErrors[key] = error;
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      error('Validation Error', 'Please fix the errors in the form');
      return;
    }

    setIsLoading(true);

    try {
      const response = await mockApi.registerStudent({
        email: formData.email,
        password: formData.password,
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phone || undefined,
        address: formData.address || undefined,
        dateOfBirth: formData.dateOfBirth || undefined,
        gender: formData.gender,
        studentId: formData.studentId,
        classId: formData.classId,
        department: formData.department,
        semester: formData.semester,
        academicYear: formData.academicYear,
        batch: formData.batch,
        rollNumber: formData.rollNumber,
        parentName: formData.parentName || undefined,
        parentPhone: formData.parentPhone || undefined,
        parentEmail: formData.parentEmail || undefined,
        bloodGroup: formData.bloodGroup || undefined,
        emergencyContact: formData.emergencyContact || undefined,
      });

      if (response.success) {
        success('Success', `Student ${formData.firstName} ${formData.lastName} registered successfully!`);
        setFormData(initialFormData);
        setErrors({});
        navigate('/admin/manage-students');
      } else {
        error('Registration Failed', response.message || 'Failed to register student');
      }
    } catch (err) {
      error('Error', err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const getSemesterOptions = () => {
    return Array.from({ length: 8 }, (_, i) => ({ value: String(i + 1), label: `Semester ${i + 1}` }));
  };

  const getAcademicYearOptions = () => {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let i = 0; i < 5; i++) {
      const year = currentYear - i;
      years.push({ value: `${year}-${year + 1}`, label: `${year}-${year + 1}` });
    }
    return years;
  };

  const getBatchOptions = () => {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let i = 0; i < 5; i++) {
      const year = currentYear - i;
      years.push({ value: `${year}-${year + 4}`, label: `${year}-${year + 4}` });
    }
    return years;
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Register Student</h1>
          <p className="text-slate-500 mt-1">Add a new student to the system</p>
        </div>
        <Button variant="outline" asChild>
          <a href="/admin/manage-students">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Students
          </a>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Personal Information</CardTitle>
          <CardDescription>Enter the student's personal details</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6" noValidate>
            {/* Row 1: Name */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="First Name *"
                name="firstName"
                value={formData.firstName}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.firstName}
                placeholder="Enter first name"
                required
              />
              <Input
                label="Last Name *"
                name="lastName"
                value={formData.lastName}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.lastName}
                placeholder="Enter last name"
                required
              />
            </div>

            {/* Row 2: Email & Phone */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Email Address *"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.email}
                placeholder="student@campusiq.edu"
                required
              />
              <Input
                label="Phone Number"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.phone}
                placeholder="9876543210"
              />
            </div>

            {/* Row 3: Date of Birth & Gender */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Date of Birth"
                name="dateOfBirth"
                type="date"
                value={formData.dateOfBirth}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.dateOfBirth}
                max={new Date().toISOString().split('T')[0]}
              />
              <Select
                label="Gender *"
                name="gender"
                value={formData.gender}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.gender}
                options={genders.map(g => ({ value: g, label: g.charAt(0) + g.slice(1).toLowerCase() }))}
                placeholder="Select gender"
              />
            </div>

            {/* Address */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Address"
                name="address"
                value={formData.address}
                onChange={handleChange}
                placeholder="Enter full address"
              />
            </div>
          </CardContent>
        </Card>

        {/* Academic Information */}
        <Card>
          <CardHeader>
            <CardTitle>Academic Information</CardTitle>
            <CardDescription>Enter the student's academic details</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6" noValidate>
              {/* Row 1: Student ID & Class */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Student ID *"
                  name="studentId"
                  value={formData.studentId}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.studentId}
                  placeholder="e.g., STU001"
                  required
                />
                <Select
                  label="Class *"
                  name="classId"
                  value={formData.classId}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.classId}
                  options={classes.map(c => ({ value: c.id, label: `${c.name} (${c.code})` }))}
                  placeholder={isLoadingClasses ? 'Loading classes...' : 'Select class'}
                  disabled={isLoadingClasses}
                />
              </div>

              {/* Row 2: Department & Semester */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Select
                  label="Department *"
                  name="department"
                  value={formData.department}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.department}
                  options={departments.map(d => ({ value: d, label: d }))}
                  placeholder="Select department"
                />
                <Select
                  label="Semester *"
                  name="semester"
                  value={String(formData.semester)}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.semester}
                  options={getSemesterOptions()}
                  placeholder="Select semester"
                />
              </div>

              {/* Row 3: Academic Year & Batch */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Select
                  label="Academic Year *"
                  name="academicYear"
                  value={formData.academicYear}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.academicYear}
                  options={getAcademicYearOptions()}
                  placeholder="Select academic year"
                />
                <Select
                  label="Batch *"
                  name="batch"
                  value={formData.batch}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.batch}
                  options={getBatchOptions()}
                  placeholder="Select batch"
                />
              </div>

              {/* Row 4: Roll Number */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Roll Number *"
                  name="rollNumber"
                  value={formData.rollNumber}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.rollNumber}
                  placeholder="e.g., 22CS001"
                  required
                />
              </div>
            </CardContent>
          </Card>

          {/* Parent/Guardian Information */}
          <Card>
            <CardHeader>
              <CardTitle>Parent/Guardian Information</CardTitle>
              <CardDescription>Enter parent or guardian contact details (optional)</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6" noValidate>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Parent/Guardian Name"
                    name="parentName"
                    value={formData.parentName}
                    onChange={handleChange}
                    placeholder="Enter parent name"
                  />
                  <Input
                    label="Parent Phone"
                    name="parentPhone"
                    value={formData.parentPhone}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    error={errors.parentPhone}
                    placeholder="9876543210"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Parent Email"
                    name="parentEmail"
                    type="email"
                    value={formData.parentEmail}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    error={errors.parentEmail}
                    placeholder="parent@email.com"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Medical & Emergency Information */}
            <Card>
              <CardHeader>
                <CardTitle>Medical & Emergency Information</CardTitle>
                <CardDescription>Enter medical and emergency contact details (optional)</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6" noValidate>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Select
                      label="Blood Group"
                      name="bloodGroup"
                      value={formData.bloodGroup}
                      onChange={handleChange}
                      options={bloodGroups.map(b => ({ value: b, label: b }))}
                      placeholder="Select blood group"
                    />
                    <Input
                      label="Emergency Contact"
                      name="emergencyContact"
                      value={formData.emergencyContact}
                      onChange={handleChange}
                      placeholder="Emergency contact name & phone"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Account Credentials */}
              <Card>
                <CardHeader>
                  <CardTitle>Account Credentials</CardTitle>
                  <CardDescription>Set up the student's login credentials</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-6" noValidate>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Input
                        label="Password *"
                        name="password"
                        type="password"
                        value={formData.password}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={errors.password}
                        placeholder="Enter password (min 8 chars)"
                        required
                      />
                      <Input
                        label="Confirm Password *"
                        name="confirmPassword"
                        type="password"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={errors.confirmPassword}
                        placeholder="Confirm password"
                        required
                      />
                    </div>

                    <div className="p-4 bg-slate-50 rounded-lg">
                      <p className="text-sm text-slate-600">
                        <strong>Note:</strong> The student will use their email and this password to log in.
                        Please share credentials securely.
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {/* Form Actions */}
                <div className="flex justify-end gap-4">
                  <Button variant="secondary" type="button" onClick={() => navigate('/admin/manage-students')}>
                    Cancel
                  </Button>
                  <Button variant="primary" type="submit" isLoading={isLoading} form={undefined}>
                    <Loader2 className="w-4 h-4" />
                    Register Student
                  </Button>
                </div>
              </form>
            </div>
          );