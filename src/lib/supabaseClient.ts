import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';
const forceDemo = (import.meta.env.VITE_FORCE_DEMO_MODE as string | undefined)?.toLowerCase() === 'true';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey && !forceDemo);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;

/**
 * Uploads an image file to the protected Supabase Storage bucket (`campaign-media`)
 * when Supabase is connected, or converts it safely to a local Data URL in Demo Mode.
 */
export async function uploadCampaignImage(file: File, userId: string): Promise<{ url: string; mode: 'supabase' | 'demo' }> {
  const maxBytes = 4 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error('Image is larger than 4 MB. Please choose a smaller image file.');
  }
  if (!file.type.startsWith('image/')) {
    throw new Error('Only image files (JPG, PNG, WebP, SVG) can be uploaded.');
  }

  if (supabase) {
    const ext = file.name.split('.').pop() || 'png';
    const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage.from('campaign-media').upload(path, file, {
      cacheControl: '3600',
      upsert: false,
    });
    if (error) {
      throw new Error(`Upload failed: ${error.message}`);
    }
    const { data: signed, error: signedError } = await supabase.storage
      .from('campaign-media')
      .createSignedUrl(path, 60 * 60 * 24 * 7);
    if (signedError || !signed?.signedUrl) {
      throw new Error('Image uploaded, but could not generate secure preview URL.');
    }
    return { url: signed.signedUrl, mode: 'supabase' };
  }

  // Demo mode fallback: read image as data URL for local session preview & report export
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });
  return { url: dataUrl, mode: 'demo' };
}
