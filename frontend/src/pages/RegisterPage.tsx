import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/layout/AuthLayout';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { useAuthStore } from '../stores/authStore';
import { apiErrorMessage } from '../services/api/client';

export default function RegisterPage() {
  const navigate  = useNavigate();
  const register  = useAuthStore((s) => s.register);

  const [name,     setName]     = useState('');
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [confirm,  setConfirm]  = useState('');
  const [errors,   setErrors]   = useState<Record<string, string>>({});
  const [loading,  setLoading]  = useState(false);

  const validate = () => {
    const e: Record<string, string> = {};
    if (!name.trim())          e.name     = 'Nama wajib diisi.';
    if (!email.trim())         e.email    = 'Email wajib diisi.';
    if (password.length < 8)   e.password = 'Password minimal 8 karakter.';
    if (password !== confirm)  e.confirm  = 'Konfirmasi password tidak cocok.';
    return e;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    setLoading(true);
    try {
      await register(name, email, password);
      navigate('/dashboard');
    } catch (err) {
      const data = (typeof err === 'object' && err !== null && 'response' in err)
        ? (err as { response?: { data?: { message?: string; errors?: Record<string, unknown> } } }).response?.data
        : undefined;
      if (data?.errors) {
        const mapped: Record<string, string> = {};
        for (const [k, v] of Object.entries(data.errors)) {
          mapped[k] = (v as string[])[0];
        }
        setErrors(mapped);
      } else {
        setErrors({ general: apiErrorMessage(err, 'Registrasi gagal.') });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Daftar" subtitle="Buat akun dan pilih kucingmu!">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          label="Nama"
          type="text"
          placeholder="Nama kamu"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors.name}
          required
        />
        <Input
          label="Email"
          type="email"
          placeholder="kamu@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
          required
        />
        <Input
          label="Password"
          type="password"
          placeholder="Min. 8 karakter"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          required
        />
        <Input
          label="Konfirmasi Password"
          type="password"
          placeholder="Ulangi password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={errors.confirm}
          required
        />

        {errors.general && (
          <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
            {errors.general}
          </p>
        )}

        <Button type="submit" size="lg" loading={loading} className="mt-1 w-full">
          Buat Akun
        </Button>

        <p className="text-center text-sm text-zinc-500">
          Sudah punya akun?{' '}
          <Link to="/login" className="text-orange-400 hover:text-orange-300 font-medium">
            Masuk
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
