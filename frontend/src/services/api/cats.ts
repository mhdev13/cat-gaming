import type { CatTemplate, UserCat } from '../../types';
import client from './client';

export interface StoreUserCatPayload {
  cat_id: number;
  cat_name: string;
  fur_color?: { primary: string; secondary?: string };
  fur_pattern?: string;
  eye_color?: string;
  customization_data?: Record<string, unknown>;
}

export const catsApi = {
  list: () =>
    client.get<UserCat[]>('/cats'),

  get: (id: number) =>
    client.get<UserCat>(`/cats/${id}`),

  create: (data: StoreUserCatPayload) =>
    client.post<UserCat>('/cats', data),

  update: (id: number, data: Partial<StoreUserCatPayload>) =>
    client.put<UserCat>(`/cats/${id}`, data),

  select: (id: number) =>
    client.post<{ message: string; active_cat: UserCat }>(`/cats/${id}/select`),

  destroy: (id: number) =>
    client.delete<{ message: string }>(`/cats/${id}`),

  /** Katalog template kucing aktif (sumber pilihan customizer) */
  templates: () =>
    client.get<CatTemplate[]>('/cat-templates'),

  /** Unggah foto referensi (Blob hasil crop) — multipart/form-data */
  uploadPhoto: (id: number, photo: Blob) => {
    const form = new FormData();
    form.append('photo', photo, 'photo.jpg');
    return client.post<{ message: string; original_photo_path: string; thumbnail_path: string }>(
      `/cats/${id}/photo`,
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
  },

  /** Ambil foto tersimpan sebagai Blob (thumbnail bila thumb=true) */
  fetchPhoto: async (id: number, thumb = false): Promise<Blob | null> => {
    try {
      const res = await client.get<Blob>(`/cats/${id}/photo`, {
        params: thumb ? { thumb: 1 } : undefined,
        responseType: 'blob',
      });
      return res.data;
    } catch {
      return null;
    }
  },
};
