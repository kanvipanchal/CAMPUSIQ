import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Spinner } from '../../components/ui/Spinner';
import { useToast } from '../../components/ui/Toast';
import { campusApi } from '../../services/campusApi';
import type { Department, Faculty } from '../../types';

interface FacultyForm {
  firstName: string;
  lastName: string;
  phone: string;
  employeeId: string;
  department: string;
  designation: string;
  qualification: string;
  experience: string;
}

export const EditFacultyPage = () => {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { success, error } = useToast();
  const [faculty, setFaculty] = useState<Faculty | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [form, setForm] = useState<FacultyForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const [facultyResponse, departmentResponse] = await Promise.all([
          campusApi.getFacultyMember(id),
          campusApi.getDepartments(),
        ]);
        if (!facultyResponse.success || !facultyResponse.data) throw new Error(facultyResponse.message || 'Faculty member not found');
        if (!departmentResponse.success || !departmentResponse.data) throw new Error(departmentResponse.message || 'Departments could not be loaded');
        const loadedFaculty = facultyResponse.data;
        setFaculty(loadedFaculty);
        setDepartments(departmentResponse.data);
        setForm({
          firstName: loadedFaculty.firstName,
          lastName: loadedFaculty.lastName,
          phone: loadedFaculty.phone || '',
          employeeId: loadedFaculty.employeeId,
          department: loadedFaculty.department,
          designation: loadedFaculty.designation,
          qualification: loadedFaculty.qualification || '',
          experience: String(loadedFaculty.experience || 0),
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'An unexpected error occurred';
        setLoadError(message);
        error('Unable to load faculty', message);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [id, error]);

  const change = (name: keyof FacultyForm, value: string) => {
    setForm(current => current ? { ...current, [name]: value } : current);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      const response = await campusApi.updateFaculty(id, {
        firstName: form.firstName,
        lastName: form.lastName,
        phone: form.phone || undefined,
        employeeId: form.employeeId,
        department: form.department,
        designation: form.designation,
        qualification: form.qualification || undefined,
        experience: Number(form.experience),
      });
      if (!response.success) throw new Error(response.message || 'Faculty update failed');
      success('Saved', 'Faculty details updated');
      navigate('/admin/manage-faculty');
    } catch (err) {
      error('Unable to save faculty', err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="flex justify-center p-12"><Spinner size="lg" /></div>;
  if (!form || !faculty) {
    return (
      <div className="space-y-4 p-8 text-center">
        <p className="text-red-600">{loadError || 'Faculty record is unavailable.'}</p>
        <Button type="button" variant="outline" onClick={() => navigate('/admin/manage-faculty')}>Back to Faculty</Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Edit Faculty</h1>
          <p className="mt-1 text-slate-500">{faculty.email}</p>
        </div>
        <Button type="button" variant="outline" onClick={() => navigate('/admin/manage-faculty')}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Faculty
        </Button>
      </div>
      <Card>
        <CardHeader><CardTitle>Faculty Details</CardTitle></CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <Input label="First name" value={form.firstName} onChange={event => change('firstName', event.target.value)} required />
            <Input label="Last name" value={form.lastName} onChange={event => change('lastName', event.target.value)} required />
            <Input label="Employee ID" value={form.employeeId} onChange={event => change('employeeId', event.target.value)} required />
            <Input label="Phone" value={form.phone} onChange={event => change('phone', event.target.value)} />
            <Select
              label="Department"
              value={form.department}
              onChange={event => change('department', event.target.value)}
              options={departments.map(department => ({ value: department.name, label: department.name }))}
              placeholder="Select department"
            />
            <Input label="Designation" value={form.designation} onChange={event => change('designation', event.target.value)} required />
            <Input label="Qualification" value={form.qualification} onChange={event => change('qualification', event.target.value)} />
            <Input label="Experience (years)" type="number" min={0} max={50} value={form.experience} onChange={event => change('experience', event.target.value)} />
          </div>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="secondary" onClick={() => navigate('/admin/manage-faculty')}>Cancel</Button>
            <Button type="submit" variant="primary" isLoading={saving}>Save Changes</Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
};
