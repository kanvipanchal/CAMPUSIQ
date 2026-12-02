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
import type { Department } from '../../types';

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
  employeeId: string;
  department: string;
  designation: string;
  qualification: string;
  experience: number;
  specialization: string;
  dateOfJoining: string;
  salary: string;
  panNumber: string;
  aadharNumber: string;
  bankAccountNumber: string;
  ifscCode: string;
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
  employeeId: '',
  department: '',
  designation: '',
  qualification: '',
  experience: 0,
  specialization: '',
  dateOfJoining: '',
  salary: '',
  panNumber: '',
  aadharNumber: '',
  bankAccountNumber: '',
  ifscCode: '',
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
  'Mathematics',
  'Physics',
  'Chemistry',
  'Humanities',
];

const designations = [
  'Professor',
  'Associate Professor',
  'Assistant Professor',
  'Lecturer',
  'Senior Lecturer',
  'Visiting Faculty',
  'Adjunct Faculty',
  'Head of Department',
  'Dean',
];

const qualifications = [
  'Ph.D',
  'M.Tech',
  'M.E',
  'M.Sc',
  'MCA',
  'MBA',
  'B.Tech',
  'B.E',
  'B.Sc',
  'Other',
];

const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const genders: FormData['gender'][] = ['MALE', 'FEMALE', 'OTHER'];

export const RegisterFacultyPage = () => {
  const navigate = useNavigate();
  const { success, error } = useToast();
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});
  const [isLoading, setIsLoading] = useState(false);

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
      case 'employeeId':
        if (!value.trim()) return 'Employee ID is required';
        break.
      case 'department':
        if (!value.trim()) return 'Department is required';
        break.
      case 'designation':
        if (!value.trim()) return 'Designation is required';
        break.
      case 'qualification':
        if (!value.trim()) return 'Qualification is required';
        break.
      case 'experience':
        if (!value || parseInt(value) < 0 || parseInt(value) > 50) return 'Experience must be between 0-50 years';
        break.
      case 'dateOfJoining':
        if (value) {
          const doj = new Date(value);
          const today = new Date();
          if (doj > today) return 'Date of joining cannot be in the future';
        }
        break.
      case 'phone':
        if (value && !/^[6-9]\d{9}$/.test(value)) return 'Invalid phone number (10 digits starting with 6-9)';
        break.
      case 'panNumber':
        if (value && !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(value)) return 'Invalid PAN format (e.g., ABCDE1234F)';
        break.
      case 'aadharNumber':
        if (value && !/^\d{12}$/.test(value)) return 'Aadhar must be 12 digits';
        break.
      case 'salary':
        if (value && (parseFloat(value) < 0 || parseFloat(value) > 10000000)) return 'Salary must be between 0-1,00,00,000';
        break.
      case 'dateOfBirth':
        if (value) {
          const dob = new Date(value);
          const today = new Date();
          const age = today.getFullYear() - dob.getFullYear();
          if (age < 22 || age > 70) return 'Age must be between 22-70';
        }
        break.
    }
    return undefined;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    if (errors[name as keyof FormData]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }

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
      const response = await mockApi.registerFaculty({
        email: formData.email,
        password: formData.password,
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phone || undefined,
        address: formData.address || undefined,
        dateOfBirth: formData.dateOfBirth || undefined,
        gender: formData.gender,
        employeeId: formData.employeeId,
        department: formData.department,
        designation: formData.designation,
        qualification: formData.qualification,
        experience: formData.experience,
        specialization: formData.specialization || undefined,
        dateOfJoining: formData.dateOfJoining || undefined,
        salary: formData.salary ? parseFloat(formData.salary) : undefined,
        panNumber: formData.panNumber || undefined,
        aadharNumber: formData.aadharNumber || undefined,
        bankAccountNumber: formData.bankAccountNumber || undefined,
        ifscCode: formData.ifscCode || undefined,
        bloodGroup: formData.bloodGroup || undefined,
        emergencyContact: formData.emergencyContact || undefined,
      });

      if (response.success) {
        success('Success', `Faculty ${formData.firstName} ${formData.lastName} registered successfully!`);
        setFormData(initialFormData);
        setErrors({});
        navigate('/admin/manage-faculty');
      } else {
        error('Registration Failed', response.message || 'Failed to register faculty');
      }
    } catch (err) {
      error('Error', err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Register Faculty</h1>
          <p className="text-slate-500 mt-1">Add a new faculty member to the system</p>
        </div>
        <Button variant="outline" asChild>
          <a href="/admin/manage-faculty">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Faculty
          </a>
        </Button>
      </div>

      {/* Personal Information */}
      <Card>
        <CardHeader>
          <CardTitle>Personal Information</CardTitle>
          <CardDescription>Enter the faculty member's personal details</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6" noValidate>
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Email Address *"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.email}
                placeholder="faculty@campusiq.edu"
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

        {/* Professional Information */}
        <Card>
          <CardHeader>
            <CardTitle>Professional Information</CardTitle>
            <CardDescription>Enter the faculty member's professional details</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6" noValidate>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Employee ID *"
                  name="employeeId"
                  value={formData.employeeId}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.employeeId}
                  placeholder="e.g., FAC001"
                  required
                />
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
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Select
                  label="Designation *"
                  name="designation"
                  value={formData.designation}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.designation}
                  options={designations.map(d => ({ value: d, label: d }))}
                  placeholder="Select designation"
                />
                <Select
                  label="Qualification *"
                  name="qualification"
                  value={formData.qualification}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.qualification}
                  options={qualifications.map(q => ({ value: q, label: q }))}
                  placeholder="Select qualification"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Experience (Years) *"
                  name="experience"
                  type="number"
                  value={formData.experience}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.experience}
                  placeholder="0"
                  min={0}
                  max={50}
                />
                <Input
                  label="Specialization"
                  name="specialization"
                  value={formData.specialization}
                  onChange={handleChange}
                  placeholder="e.g., Machine Learning, Data Structures"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Date of Joining"
                  name="dateOfJoining"
                  type="date"
                  value={formData.dateOfJoining}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.dateOfJoining}
                  max={new Date().toISOString().split('T')[0]}
                />
                <Input
                  label="Salary (INR)"
                  name="salary"
                  type="number"
                  value={formData.salary}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.salary}
                  placeholder="e.g., 800000"
                  min={0}
                  step={1000}
                />
              </div>
            </CardContent>
          </Card>

          {/* Documents & Banking Information */}
          <Card>
            <CardHeader>
              <CardTitle>Documents & Banking Information</CardTitle>
              <CardDescription>Enter official documents and banking details (optional)</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6" noValidate>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="PAN Number"
                    name="panNumber"
                    value={formData.panNumber}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    error={errors.panNumber}
                    placeholder="ABCDE1234F"
                    maxLength={10}
                  />
                  <Input
                    label="Aadhar Number"
                    name="aadharNumber"
                    value={formData.aadharNumber}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    error={errors.aadharNumber}
                    placeholder="123456789012"
                    maxLength={12}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Bank Account Number"
                    name="bankAccountNumber"
                    value={formData.bankAccountNumber}
                    onChange={handleChange}
                    placeholder="Bank account number"
                  />
                  <Input
                    label="IFSC Code"
                    name="ifscCode"
                    value={formData.ifscCode}
                    onChange={handleChange}
                    placeholder="IFSC code"
                    maxLength={11}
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
                  <CardDescription>Set up the faculty member's login credentials</CardDescription>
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
                        <strong>Note:</strong> The faculty member will use their email and this password to log in.
                        Please share credentials securely.
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {/* Form Actions */}
                <div className="flex justify-end gap-4">
                  <Button variant="secondary" type="button" onClick={() => navigate('/admin/manage-faculty')}>
                    Cancel
                  </Button>
                  <Button variant="primary" type="submit" isLoading={isLoading} form={undefined}>
                    <Loader2 className="w-4 h-4" />
                    Register Faculty
                  </Button>
                </div>
              </form>
            </div>
          );